# PROJECT.md — LearnNow

## 1. Vision & Scope

**LearnNow** is a cross-platform e-learning mobile application built with **React Native**, **Expo SDK 57**, **TypeScript (strict mode)**, and **Expo Router**. It helps university students and self-learners discover courses, enroll, study structured lessons, take interactive quizzes, save reference textbooks for offline reading, track progress, and schedule local study reminders.

## 2. Target Users

- University students supplementing coursework on mobile
- Self-learners acquiring technical, design, and business skills
- Commuters and learners studying intermittently without reliable internet

## 3. Core Architecture

LearnNow separates routing, feature business logic, repositories, infrastructure clients, and reusable UI:

```
src/
  app/              # Expo Router screens and layouts only (no raw SQL)
    (tabs)/         # Main student navigation: Home, Explore, My Learning, Profile
    courses/        # Course catalog, details, lessons, quiz
    profile/        # Profile hub, settings, study reminders
  features/         # Domain logic, hooks, validation, and feature components
    auth/           # Firebase Auth context, Zod form validation, offline demo mode
    courses/        # Catalog search/filter, course detail & enrollment hooks
    learning/       # Lesson completion, resume-last-lesson, offline sync engine
    quizzes/        # Interactive quiz engine, scoring, history hooks
    notifications/  # Local study reminder scheduling with expo-notifications
  db/               # SQLite initialization, PRAGMA user_version migrations, repositories
    database.ts
    migrations.ts
    courseRepo.ts
    learningRepo.ts
    quizRepo.ts
    reminderRepo.ts
    bookRepo.ts     # Offline-saved Open Library reference textbooks
  lib/              # External clients & cross-cutting utilities
    firebase.ts     # Firebase Auth & Cloud Firestore initialization
    api.ts          # Open Library REST API client for educational resources
    queryClient.ts  # TanStack Query client configuration
  components/       # Shared accessible UI primitives
  hooks/            # Reusable React hooks (connectivity, sync status, debounce)
  theme/            # LearnNow design tokens (palette, spacing, typography, radii)
  types/            # Strict TypeScript domain models (zero `any`)
```

## 4. Academic Requirements Mapping

| # | Requirement | Implementation |
|---|-------------|----------------|
| 1 | Firebase Authentication | Email/password registration, login, logout, profile update, route guards (`src/lib/firebase.ts`, `src/features/auth/`) |
| 2 | Cloud Firestore + Security Rules | `users`, `enrollments`, `learning_progress` collections with strict ownership rules in `firestore.rules` |
| 3 | REST API + TanStack Query | Open Library Subjects API (`https://openlibrary.org/subjects/{subject}.json`) powering Explore reading resources & course references (`src/lib/api.ts`) |
| 4 | SQLite + Versioned Migrations | `expo-sqlite` with `PRAGMA user_version` migrations (`v1` core tables, `v2` reminders & saved reference books, `v3` sync columns) |
| 5 | Offline Functionality | Home Dashboard, My Learning, Lessons, Quiz, and Saved Reference Books remain fully usable offline after cold restart; dirty rows sync to Firestore when online |
| 6 | Local Notifications | Repeating/scheduled study reminders via `expo-notifications` with persistent notification IDs in SQLite (`study_reminders`) |

## 5. Incremental Build Milestones

1. Project initialization, folder structure, and `PROJECT.md`
2. SQLite schema, versioned migrations, seed data, and repositories
3. Core UI theme, shared components, and Course Discovery / My Learning screens
4. `DATA-MODEL.md` and `firestore.rules`
5. Firebase Authentication & protected route guards
6. Cloud Firestore sync layer for `users`, `enrollments`, and `learning_progress`
7. Open Library REST API integration with TanStack Query + offline reference saving (`bookRepo.ts`)
8. Offline resilience (NetInfo banner, cold-start offline access, dirty-flag sync)
9. Local study reminders (`expo-notifications`)
10. TypeScript check (`npx tsc --noEmit`), lint, Expo Doctor, and final `README.md`

## 6. Visual Identity

- **Primary**: Deep Navy `#14213D`
- **Secondary**: Blue `#2563EB`
- **Accent**: Violet `#7C3AED`
- **Background**: Light Gray `#F8FAFC`
- **Surface / Cards**: White `#FFFFFF`
- **Primary Text**: Dark Navy `#0F172A`
- **Secondary Text**: Slate `#475569`
- **Success**: Emerald `#059669`
- **Warning**: Amber `#D97706`
- **Danger**: Red `#DC2626`
