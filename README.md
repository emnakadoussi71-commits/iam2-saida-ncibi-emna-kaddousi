# LearnNow — E-Learning Mobile App

**LearnNow** is a modern, offline-first educational mobile application built with **React Native**, **Expo SDK 57**, **TypeScript (strict mode)**, and **Expo Router**. Students can discover university-level courses, enroll, study lessons offline, take interactive multiple-choice quizzes, save reference textbooks from Open Library, track learning progress, sync with Cloud Firestore, and schedule local study reminders.

---

## Key Features

- **Firebase Authentication & Local Accounts**: Email/password registration, login, logout, profile editing, Zod form validation, and protected tab routes. Uses **Firebase Authentication** automatically when `.env` keys are configured, and seamlessly falls back to salted SHA-256 **SQLite local accounts** (`local_users`) so register, login, and logout work immediately before cloud setup.
- **Course Catalog & Search**: Filter and search courses across Computer Science, Mathematics, Design, Business, and Science.
- **Learning System**: Structured reading modules, key takeaways, mark lesson complete/incomplete, and automatic **Resume Last Lesson**.
- **Interactive Quizzes**: Multiple-choice questions with instant explanations, percentage scoring, retry flow, and persistent SQLite quiz history.
- **REST API + TanStack Query**: Live academic reading resources fetched from the public **Open Library Subjects API** (`https://openlibrary.org/subjects/{subject}.json`), with one-tap bookmarking to save books offline in SQLite.
- **Offline-First SQLite + Sync**: Versioned `PRAGMA user_version` migrations (`v1`–`v4`) keep enrolled courses, lessons, progress, quiz results, saved textbooks, local accounts, and study reminders accessible offline after cold restarts. Dirty rows (`synced = 0`) reconcile with Cloud Firestore when online.
- **Local Notifications**: Repeating daily study reminders via `expo-notifications`, persisted in SQLite with OS notification IDs for reliable toggle and delete cancellation.

---

## Architecture Diagram

```mermaid
flowchart TD
    UI["Expo Router Screens (src/app/)"]
    Comp["Reusable UI Components (src/components/)"]
    Feat["Feature Modules & Hooks (src/features/)"]
    TQ["TanStack Query Client (src/lib/queryClient.ts)"]
    Repo["SQLite Repositories (src/db/*Repo.ts)"]
    SQLite[("expo-sqlite (learnnow.db)")]
    Sync["Firestore Sync Engine (src/lib/firestoreSync.ts)"]
    FB[("Firebase Auth & Cloud Firestore")]
    API["Open Library REST API (src/lib/api.ts)"]
    Notif["Expo Notifications"]

    UI --> Comp
    UI --> Feat
    Feat --> TQ
    Feat --> Notif
    TQ --> Repo
    TQ --> API
    Repo --> SQLite
    Feat --> Sync
    Sync --> Repo
    Sync --> FB
```

### Folder Structure

```text
src/
  app/
    _layout.tsx            # Root providers, SQLite boot, background sync
    index.tsx              # Welcome / Onboarding
    login.tsx              # Login (Firebase Auth or local SQLite accounts)
    register.tsx           # Registration (Firebase Auth or local SQLite accounts)
    (tabs)/
      _layout.tsx          # Protected bottom tabs (Home, Explore, My Learning, Profile)
      home.tsx             # Home Dashboard
      explore.tsx          # Course Catalog + Open Library textbooks
      learning.tsx         # My Learning (offline courses, saved books, quiz history)
      profile.tsx          # User Profile & stats
    courses/
      index.tsx            # Standalone Course Catalog route (?category=...)
      [id]/
        index.tsx          # Course Details & syllabus
        lessons.tsx        # Lesson Reader & completion tracker
        quiz.tsx           # Interactive Quiz & attempt history
    profile/
      index.tsx            # Redirects to Profile tab
      settings.tsx         # Daily goal, sync diagnostics & cache controls
      reminders.tsx        # Study Reminders manager
  features/
    auth/                  # AuthContext & Zod validation schemas
    courses/               # Course catalog, Open Library & saved books hooks
    learning/              # Enrollment, progress, stats & sync hooks
    quizzes/               # Quiz questions, scoring & history hooks
    notifications/         # Notification service & reminder CRUD hooks
  db/
    database.ts            # Singleton SQLite connection
    migrations.ts          # PRAGMA user_version migrations (v1 -> v4)
    seedData.ts            # Curated courses, lessons & quiz questions
    courseRepo.ts          # Courses & lessons repository
    learningRepo.ts        # Enrollments, progress & sync queries
    quizRepo.ts            # Quiz questions & results repository
    reminderRepo.ts        # Study reminders repository
    userRepo.ts            # Local accounts repository (when .env Firebase keys are unset)
    bookRepo.ts            # Saved Open Library reference books repository
  lib/
    firebase.ts            # Firebase Auth & Firestore initialization
    firestoreSync.ts       # Bidirectional offline/cloud sync
    api.ts                 # Open Library Subjects REST client
    queryClient.ts         # TanStack Query configuration
  components/              # Button, Input, Card, CourseCard, ProgressBar, Badge, StateViews
  hooks/                   # useNetworkStatus (NetInfo)
  theme/                   # Design tokens (Deep Navy, Blue, Violet, Light Gray)
  types/                   # Strict TypeScript domain models (zero `any`)
```

---

## Database Structure

Full column definitions and migration notes are documented in [DATA-MODEL.md](./DATA-MODEL.md).

### SQLite (`learnnow.db`, `PRAGMA user_version = 4`)
- `courses` — catalog courses and Open Library subject slugs
- `lessons` — ordered study modules with key takeaways
- `enrolled_courses` — student enrollments, `last_lesson_id`, `progress`, `synced`
- `learning_progress` — per-lesson completion state, `completed_at`, `synced`
- `quiz_results` — quiz attempt scores, percentages, timestamps
- `quiz_questions` — offline multiple-choice question bank (`v2`)
- `study_reminders` — daily local reminder definitions + OS notification ID (`v2`)
- `saved_books` — bookmarked Open Library textbooks for offline access (`v2`)
- `local_users` — salted SHA-256 local accounts fallback for immediate register/login (`v4`)

### Cloud Firestore
- `users/{userId}` — student profile (`uid`, `email`, `displayName`, `bio`, `goalMinutesPerDay`)
- `enrollments/{userId_courseId}` — enrollment records (`progress` bounded `0..100`)
- `learning_progress/{userId_lessonId}` — lesson completion records

---

## Firebase Security Rules

The deployable rules file lives at [firestore.rules](./firestore.rules). Every collection enforces authenticated ownership and default-denies all other paths:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function isOwner(userId) { return isSignedIn() && request.auth.uid == userId; }

    match /users/{userId} {
      allow read, delete: if isOwner(userId);
      allow create, update: if isOwner(userId)
        && request.resource.data.uid == userId;
    }

    match /enrollments/{enrollmentId} {
      allow read, delete: if isSignedIn() && resource.data.userId == request.auth.uid;
      allow create, update: if isSignedIn()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.progress is number
        && request.resource.data.progress >= 0
        && request.resource.data.progress <= 100;
    }

    match /learning_progress/{progressId} {
      allow read, delete: if isSignedIn() && resource.data.userId == request.auth.uid;
      allow create, update: if isSignedIn()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.completed is bool;
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## Screenshots

> Add Expo Go device screenshots here before final submission:

| Welcome | Home Dashboard | Explore Catalog | Course Lessons | Quiz | Study Reminders |
|---------|----------------|-----------------|----------------|------|-----------------|
| _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |

---

## Verification Results

### Web Support (`metro.config.js` & `app.json`)
- `metro.config.js` registers `.wasm` in `resolver.assetExts` and sets `Cross-Origin-Embedder-Policy: credentialless` and `Cross-Origin-Opener-Policy: same-origin` headers for `expo-sqlite` on web.
- `app.json` uses `"web": { "output": "single" }` (SPA mode) so Expo's dev server cleanly serves `expo-sqlite`'s web worker without triggering the SDK 57 `serializeChunks` `"Worker chunk not found"` bug.
- Note: Use `npx expo start -c` after config changes.

### TypeScript Strict Mode
```bash
npx tsc --noEmit
# Exit code: 0 (0 errors, 0 explicit `any` types in src/)
```

### Expo Doctor
```text
Running 21 checks on your project...
21/21 checks passed. No issues detected!
```

---

## Installation & Setup

1. **Install dependencies**
   ```bash
   cd project
   npm install
   ```

2. **Configure Firebase (optional for local Offline Mode, required for Cloud Auth/Firestore)**
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase Web App credentials in `.env`:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`

   Enable **Email/Password** in Firebase Authentication, create a **Cloud Firestore** database, and deploy `firestore.rules`.

3. **Run in Expo Go**
   ```bash
   npx expo start
   ```
   Scan the QR code with **Expo Go** on iOS or Android (or press `w` for web preview).

---

## Related Documentation

- [PROJECT.md](./PROJECT.md) — Vision, architecture, and academic requirements mapping
- [DATA-MODEL.md](./DATA-MODEL.md) — SQLite migrations, Firestore schema, and offline sync strategy
- [firestore.rules](./firestore.rules) — Production Cloud Firestore ownership rules
#   i a m 2 - s a i d a - n c i b i - e m n a - k a d d o u s i  
 