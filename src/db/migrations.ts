import type { SQLiteDatabase } from 'expo-sqlite';
import { SEED_COURSES } from './seedData';

const LATEST_VERSION = 4;

async function migrateToV1(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      level TEXT NOT NULL,
      instructor TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      rating REAL NOT NULL,
      lesson_count INTEGER NOT NULL,
      thumbnail_color TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      subject_slug TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY NOT NULL,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      order_index INTEGER NOT NULL,
      video_label TEXT NOT NULL,
      key_takeaways TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enrolled_courses (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      enrolled_at TEXT NOT NULL,
      last_lesson_id TEXT,
      progress INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, course_id),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      updated_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, lesson_id),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      taken_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );
  `);
}

async function migrateToV2(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS quiz_questions (
      id TEXT PRIMARY KEY NOT NULL,
      course_id TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_reminders (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      course_id TEXT,
      hour INTEGER NOT NULL,
      minute INTEGER NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      notification_id TEXT,
      days_label TEXT NOT NULL DEFAULT 'Every day',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_books (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      authors TEXT NOT NULL,
      subject TEXT NOT NULL,
      first_publish_year INTEGER,
      cover_url TEXT,
      open_library_key TEXT NOT NULL,
      saved_at TEXT NOT NULL
    );
  `);
}

async function migrateToV3(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_lessons_course_order
      ON lessons(course_id, order_index);
    CREATE INDEX IF NOT EXISTS idx_enrolled_user
      ON enrolled_courses(user_id, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_progress_user_course
      ON learning_progress(user_id, course_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_results_user
      ON quiz_results(user_id, taken_at DESC);
    CREATE INDEX IF NOT EXISTS idx_reminders_user
      ON study_reminders(user_id, enabled);
    CREATE INDEX IF NOT EXISTS idx_enrolled_unsynced
      ON enrolled_courses(user_id, synced);
    CREATE INDEX IF NOT EXISTS idx_progress_unsynced
      ON learning_progress(user_id, synced);
  `);
}

async function migrateToV4(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS local_users (
      uid TEXT PRIMARY KEY NOT NULL,
      email TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      bio TEXT NOT NULL,
      goal_minutes_per_day INTEGER NOT NULL DEFAULT 30,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

async function seedCatalogIfNeeded(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM courses'
  );
  if (row && row.count >= SEED_COURSES.length) {
    return;
  }

  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const course of SEED_COURSES) {
      await db.runAsync(
        `INSERT OR REPLACE INTO courses (
          id, title, subtitle, description, category, level, instructor,
          duration_minutes, rating, lesson_count, thumbnail_color, icon_name,
          subject_slug, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          course.id,
          course.title,
          course.subtitle,
          course.description,
          course.category,
          course.level,
          course.instructor,
          course.durationMinutes,
          course.rating,
          course.lessons.length,
          course.thumbnailColor,
          course.iconName,
          course.subjectSlug,
          now,
          now,
        ]
      );

      for (const lesson of course.lessons) {
        await db.runAsync(
          `INSERT OR REPLACE INTO lessons (
            id, course_id, title, summary, content, duration_minutes,
            order_index, video_label, key_takeaways, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            lesson.id,
            course.id,
            lesson.title,
            lesson.summary,
            lesson.content,
            lesson.durationMinutes,
            lesson.orderIndex,
            lesson.videoLabel,
            JSON.stringify(lesson.keyTakeaways),
            now,
          ]
        );
      }

      for (const question of course.quizQuestions) {
        await db.runAsync(
          `INSERT OR REPLACE INTO quiz_questions (
            id, course_id, prompt, options_json, correct_index, explanation
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            question.id,
            course.id,
            question.prompt,
            JSON.stringify(question.options),
            question.correctIndex,
            question.explanation,
          ]
        );
      }
    }
  });
}

export async function runMigrations(db: SQLiteDatabase): Promise<number> {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  let currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < 1) {
    await migrateToV1(db);
    currentVersion = 1;
    await db.execAsync('PRAGMA user_version = 1;');
  }

  if (currentVersion < 2) {
    await migrateToV2(db);
    currentVersion = 2;
    await db.execAsync('PRAGMA user_version = 2;');
  }

  if (currentVersion < 3) {
    await migrateToV3(db);
    currentVersion = 3;
    await db.execAsync('PRAGMA user_version = 3;');
  }

  if (currentVersion < 4) {
    await migrateToV4(db);
    currentVersion = 4;
    await db.execAsync('PRAGMA user_version = 4;');
  }

  await seedCatalogIfNeeded(db);

  return LATEST_VERSION;
}
