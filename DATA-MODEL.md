# DATA-MODEL.md — LearnNow

This document describes LearnNow's hybrid **local-first SQLite + Cloud Firestore** data model, versioned migrations, REST API schema, and security rules.

---

## 1. SQLite Schema (`learnnow.db`)

Managed via `expo-sqlite` with `PRAGMA foreign_keys = ON` and versioned migrations tracked through `PRAGMA user_version` (`src/db/migrations.ts`).

### Migration History

| Version | Changes |
|---------|---------|
| `v1` | Creates core tables: `courses`, `lessons`, `enrolled_courses`, `learning_progress`, `quiz_results`. |
| `v2` | Adds `quiz_questions`, `study_reminders`, and `saved_books` (offline Open Library references). |
| `v3` | Adds composite indexes for fast filtering by `course_id`, `user_id`, `order_index`, and unsynced rows (`synced = 0`). |
| `v4` | Adds `local_users` for offline account registration and login when Firebase `.env` keys are not configured. |

### Table Definitions

#### `courses`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` | e.g., `course-react-native` |
| `title` | `TEXT` | `NOT NULL` | Display title |
| `subtitle` | `TEXT` | `NOT NULL` | Short marketing summary |
| `description` | `TEXT` | `NOT NULL` | Full syllabus overview |
| `category` | `TEXT` | `NOT NULL` | CS, Mathematics, Design, Business, Science, Languages |
| `level` | `TEXT` | `NOT NULL` | `Beginner`, `Intermediate`, `Advanced` |
| `instructor` | `TEXT` | `NOT NULL` | Instructor name |
| `duration_minutes` | `INTEGER` | `NOT NULL` | Estimated total duration |
| `rating` | `REAL` | `NOT NULL` | Course rating (0–5) |
| `lesson_count` | `INTEGER` | `NOT NULL` | Number of lessons |
| `thumbnail_color` | `TEXT` | `NOT NULL` | Hex brand backdrop color |
| `icon_name` | `TEXT` | `NOT NULL` | Ionicons glyph name |
| `subject_slug` | `TEXT` | `NOT NULL` | Open Library subject slug |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

#### `lessons`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` | Unique lesson ID |
| `course_id` | `TEXT` | `FK -> courses(id) ON DELETE CASCADE` | Parent course |
| `title` | `TEXT` | `NOT NULL` | Lesson title |
| `summary` | `TEXT` | `NOT NULL` | One-line overview |
| `content` | `TEXT` | `NOT NULL` | Offline study text |
| `duration_minutes` | `INTEGER` | `NOT NULL` | Reading/module duration |
| `order_index` | `INTEGER` | `NOT NULL` | Display sequence |
| `video_label` | `TEXT` | `NOT NULL` | Module header label |
| `key_takeaways` | `TEXT` | `NOT NULL` | JSON string array |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

#### `enrolled_courses`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` | `{user_id}_{course_id}` |
| `user_id` | `TEXT` | `NOT NULL` | Firebase UID or offline demo ID |
| `course_id` | `TEXT` | `FK -> courses(id) ON DELETE CASCADE` | Enrolled course |
| `enrolled_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |
| `last_lesson_id` | `TEXT` | `NULLABLE` | Supports Resume Last Lesson |
| `progress` | `INTEGER` | `NOT NULL DEFAULT 0` | 0–100 percent |
| `updated_at` | `TEXT` | `NOT NULL` | Conflict resolution timestamp |
| `synced` | `INTEGER` | `NOT NULL DEFAULT 0` | `0` = dirty/local, `1` = synced to Firestore |

`UNIQUE(user_id, course_id)`

#### `learning_progress`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` | `{user_id}_{lesson_id}` |
| `user_id` | `TEXT` | `NOT NULL` | Firebase UID or offline demo ID |
| `course_id` | `TEXT` | `FK -> courses(id) ON DELETE CASCADE` | Course reference |
| `lesson_id` | `TEXT` | `FK -> lessons(id) ON DELETE CASCADE` | Lesson reference |
| `completed` | `INTEGER` | `NOT NULL DEFAULT 0` | `0` or `1` |
| `completed_at` | `TEXT` | `NULLABLE` | Completion timestamp |
| `updated_at` | `TEXT` | `NOT NULL` | Conflict resolution timestamp |
| `synced` | `INTEGER` | `NOT NULL DEFAULT 0` | Firestore sync state |

`UNIQUE(user_id, lesson_id)`

#### `quiz_results`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` | `quiz_{user_id}_{timestamp}` |
| `user_id` | `TEXT` | `NOT NULL` | Student identifier |
| `course_id` | `TEXT` | `FK -> courses(id) ON DELETE CASCADE` | Course reference |
| `score` | `INTEGER` | `NOT NULL` | Correct answers count |
| `total_questions` | `INTEGER` | `NOT NULL` | Total questions count |
| `percentage` | `INTEGER` | `NOT NULL` | Rounded percentage |
| `taken_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |
| `synced` | `INTEGER` | `NOT NULL DEFAULT 0` | Future remote sync flag |

#### Supporting Tables (`v2`)
- **`quiz_questions`**: `id`, `course_id`, `prompt`, `options_json`, `correct_index`, `explanation`
- **`study_reminders`**: `id`, `user_id`, `title`, `course_id`, `hour`, `minute`, `enabled`, `notification_id`, `days_label`, `created_at`, `updated_at`
- **`saved_books`**: `id`, `title`, `authors`, `subject`, `first_publish_year`, `cover_url`, `open_library_key`, `saved_at`

---

## 2. Cloud Firestore Collections

See `firestore.rules` for the exact enforced security rules.

### `users/{userId}`
- Owned strictly by `request.auth.uid == userId`
- Fields: `uid`, `email`, `displayName`, `bio`, `goalMinutesPerDay`, `createdAt`, `updatedAt`

### `enrollments/{userId_courseId}`
- Readable/writable only when `resource.data.userId == request.auth.uid`
- Fields: `userId`, `courseId`, `enrolledAt`, `lastLessonId`, `progress` (`0..100`), `updatedAt`

### `learning_progress/{userId_lessonId}`
- Readable/writable only when `resource.data.userId == request.auth.uid`
- Fields: `userId`, `courseId`, `lessonId`, `completed` (`boolean`), `completedAt`, `updatedAt`

---

## 3. Offline Synchronization Strategy

1. Every write (`enrollInCourse`, `setLessonCompleted`, `setLastLesson`) updates SQLite immediately with `synced = 0` and a fresh ISO-8601 `updated_at`.
2. When connectivity is available and the user has a real Firebase session (`!user.isOfflineDemo`), `syncLearningData(userId)` pushes dirty rows (`synced = 0`) to Firestore and pulls remote updates.
3. Merge conflicts resolve using **last-write-wins** on `updated_at`.
4. Offline Demo users remain 100% local in SQLite with zero Firestore writes.

---

## 4. External REST API

- **Provider**: [Open Library Subjects API](https://openlibrary.org/developers/api)
- **Endpoint**: `GET https://openlibrary.org/subjects/{subjectSlug}.json?limit=6`
- **Authentication**: None required (public educational data)
- **Caching**: Managed by TanStack Query (`staleTime: 15 min`, `gcTime: 30 min`)
- **Offline Saving**: Bookmarked textbooks persist to SQLite `saved_books` via `src/db/bookRepo.ts`.
