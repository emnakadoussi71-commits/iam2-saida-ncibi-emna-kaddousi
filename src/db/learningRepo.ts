import type {
  EnrolledCourse,
  EnrolledCourseWithDetails,
  LearningProgress,
  LearningStats,
} from '@/types/models';
import { getDatabase } from './database';
import { mapCourseRow } from './courseRepo';

interface EnrolledRow {
  id: string;
  user_id: string;
  course_id: string;
  enrolled_at: string;
  last_lesson_id: string | null;
  progress: number;
  updated_at: string;
  synced: number;
}

interface EnrolledDetailRow extends EnrolledRow {
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  instructor: string;
  duration_minutes: number;
  rating: number;
  lesson_count: number;
  thumbnail_color: string;
  icon_name: string;
  subject_slug: string;
  course_created_at: string;
  course_updated_at: string;
  completed_lessons: number;
  total_lessons: number;
  last_lesson_title: string | null;
}

interface ProgressRow {
  id: string;
  user_id: string;
  course_id: string;
  lesson_id: string;
  completed: number;
  completed_at: string | null;
  updated_at: string;
  synced: number;
}

function mapEnrolledRow(row: EnrolledRow): EnrolledCourse {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    enrolledAt: row.enrolled_at,
    lastLessonId: row.last_lesson_id,
    progress: row.progress,
    updatedAt: row.updated_at,
    synced: row.synced === 1,
  };
}

function mapProgressRow(row: ProgressRow): LearningProgress {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    lessonId: row.lesson_id,
    completed: row.completed === 1,
    completedAt: row.completed_at,
    updatedAt: row.updated_at,
    synced: row.synced === 1,
  };
}

export function makeEnrollmentId(userId: string, courseId: string): string {
  return `${userId}_${courseId}`;
}

export function makeProgressId(userId: string, lessonId: string): string {
  return `${userId}_${lessonId}`;
}

export async function enrollInCourse(
  userId: string,
  courseId: string
): Promise<EnrolledCourse> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<EnrolledRow>(
    'SELECT * FROM enrolled_courses WHERE user_id = ? AND course_id = ?',
    [userId, courseId]
  );

  if (existing) {
    return mapEnrolledRow(existing);
  }

  const firstLesson = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM lessons WHERE course_id = ? ORDER BY order_index ASC LIMIT 1',
    [courseId]
  );

  const now = new Date().toISOString();
  const id = makeEnrollmentId(userId, courseId);

  await db.runAsync(
    `INSERT INTO enrolled_courses (
      id, user_id, course_id, enrolled_at, last_lesson_id, progress, updated_at, synced
    ) VALUES (?, ?, ?, ?, ?, 0, ?, 0)`,
    [id, userId, courseId, now, firstLesson?.id ?? null, now]
  );

  return {
    id,
    userId,
    courseId,
    enrolledAt: now,
    lastLessonId: firstLesson?.id ?? null,
    progress: 0,
    updatedAt: now,
    synced: false,
  };
}

export async function getEnrollment(
  userId: string,
  courseId: string
): Promise<EnrolledCourse | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<EnrolledRow>(
    'SELECT * FROM enrolled_courses WHERE user_id = ? AND course_id = ?',
    [userId, courseId]
  );
  return row ? mapEnrolledRow(row) : null;
}

export async function getEnrolledCoursesWithDetails(
  userId: string
): Promise<EnrolledCourseWithDetails[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<EnrolledDetailRow>(
    `SELECT
      e.id, e.user_id, e.course_id, e.enrolled_at, e.last_lesson_id, e.progress,
      e.updated_at, e.synced,
      c.title, c.subtitle, c.description, c.category, c.level, c.instructor,
      c.duration_minutes, c.rating, c.lesson_count, c.thumbnail_color, c.icon_name,
      c.subject_slug, c.created_at as course_created_at, c.updated_at as course_updated_at,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as total_lessons,
      (SELECT COUNT(*) FROM learning_progress lp
        WHERE lp.user_id = e.user_id AND lp.course_id = c.id AND lp.completed = 1) as completed_lessons,
      (SELECT l2.title FROM lessons l2 WHERE l2.id = e.last_lesson_id) as last_lesson_title
    FROM enrolled_courses e
    INNER JOIN courses c ON c.id = e.course_id
    WHERE e.user_id = ?
    ORDER BY e.updated_at DESC`,
    [userId]
  );

  return rows.map((row) => ({
    ...mapEnrolledRow(row),
    course: mapCourseRow({
      id: row.course_id,
      title: row.title,
      subtitle: row.subtitle,
      description: row.description,
      category: row.category,
      level: row.level,
      instructor: row.instructor,
      duration_minutes: row.duration_minutes,
      rating: row.rating,
      lesson_count: row.lesson_count,
      thumbnail_color: row.thumbnail_color,
      icon_name: row.icon_name,
      subject_slug: row.subject_slug,
      created_at: row.course_created_at,
      updated_at: row.course_updated_at,
    }),
    completedLessons: row.completed_lessons,
    totalLessons: row.total_lessons,
    lastLessonTitle: row.last_lesson_title,
  }));
}

export async function getLessonProgressForCourse(
  userId: string,
  courseId: string
): Promise<LearningProgress[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ProgressRow>(
    'SELECT * FROM learning_progress WHERE user_id = ? AND course_id = ?',
    [userId, courseId]
  );
  return rows.map(mapProgressRow);
}

export async function setLastLesson(
  userId: string,
  courseId: string,
  lessonId: string
): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE enrolled_courses
     SET last_lesson_id = ?, updated_at = ?, synced = 0
     WHERE user_id = ? AND course_id = ?`,
    [lessonId, now, userId, courseId]
  );
}

export async function setLessonCompleted(
  userId: string,
  courseId: string,
  lessonId: string,
  completed: boolean
): Promise<number> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const progressId = makeProgressId(userId, lessonId);

  await enrollInCourse(userId, courseId);

  await db.runAsync(
    `INSERT INTO learning_progress (
      id, user_id, course_id, lesson_id, completed, completed_at, updated_at, synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    ON CONFLICT(user_id, lesson_id) DO UPDATE SET
      completed = excluded.completed,
      completed_at = excluded.completed_at,
      updated_at = excluded.updated_at,
      synced = 0`,
    [progressId, userId, courseId, lessonId, completed ? 1 : 0, completed ? now : null, now]
  );

  const totalRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM lessons WHERE course_id = ?',
    [courseId]
  );
  const completedRow = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM learning_progress
     WHERE user_id = ? AND course_id = ? AND completed = 1`,
    [userId, courseId]
  );

  const total = totalRow?.count ?? 0;
  const done = completedRow?.count ?? 0;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  await db.runAsync(
    `UPDATE enrolled_courses
     SET progress = ?, last_lesson_id = ?, updated_at = ?, synced = 0
     WHERE user_id = ? AND course_id = ?`,
    [percent, lessonId, now, userId, courseId]
  );

  return percent;
}

export async function getUnsyncedEnrollments(userId: string): Promise<EnrolledCourse[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<EnrolledRow>(
    'SELECT * FROM enrolled_courses WHERE user_id = ? AND synced = 0',
    [userId]
  );
  return rows.map(mapEnrolledRow);
}

export async function getUnsyncedProgress(userId: string): Promise<LearningProgress[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ProgressRow>(
    'SELECT * FROM learning_progress WHERE user_id = ? AND synced = 0',
    [userId]
  );
  return rows.map(mapProgressRow);
}

export async function markEnrollmentSynced(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE enrolled_courses SET synced = 1 WHERE id = ?', [id]);
}

export async function markProgressSynced(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE learning_progress SET synced = 1 WHERE id = ?', [id]);
}

export async function upsertRemoteEnrollment(item: EnrolledCourse): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO enrolled_courses (
      id, user_id, course_id, enrolled_at, last_lesson_id, progress, updated_at, synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(user_id, course_id) DO UPDATE SET
      last_lesson_id = CASE WHEN excluded.updated_at >= enrolled_courses.updated_at THEN excluded.last_lesson_id ELSE enrolled_courses.last_lesson_id END,
      progress = CASE WHEN excluded.updated_at >= enrolled_courses.updated_at THEN excluded.progress ELSE enrolled_courses.progress END,
      updated_at = CASE WHEN excluded.updated_at >= enrolled_courses.updated_at THEN excluded.updated_at ELSE enrolled_courses.updated_at END,
      synced = CASE WHEN excluded.updated_at >= enrolled_courses.updated_at THEN 1 ELSE enrolled_courses.synced END`,
    [
      item.id,
      item.userId,
      item.courseId,
      item.enrolledAt,
      item.lastLessonId,
      item.progress,
      item.updatedAt,
    ]
  );
}

export async function upsertRemoteProgress(item: LearningProgress): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO learning_progress (
      id, user_id, course_id, lesson_id, completed, completed_at, updated_at, synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(user_id, lesson_id) DO UPDATE SET
      completed = CASE WHEN excluded.updated_at >= learning_progress.updated_at THEN excluded.completed ELSE learning_progress.completed END,
      completed_at = CASE WHEN excluded.updated_at >= learning_progress.updated_at THEN excluded.completed_at ELSE learning_progress.completed_at END,
      updated_at = CASE WHEN excluded.updated_at >= learning_progress.updated_at THEN excluded.updated_at ELSE learning_progress.updated_at END,
      synced = CASE WHEN excluded.updated_at >= learning_progress.updated_at THEN 1 ELSE learning_progress.synced END`,
    [
      item.id,
      item.userId,
      item.courseId,
      item.lessonId,
      item.completed ? 1 : 0,
      item.completedAt,
      item.updatedAt,
    ]
  );
}

export async function getLearningStats(userId: string): Promise<LearningStats> {
  const db = await getDatabase();

  const enrolledRow = await db.getFirstAsync<{ count: number; avg_progress: number | null }>(
    'SELECT COUNT(*) as count, AVG(progress) as avg_progress FROM enrolled_courses WHERE user_id = ?',
    [userId]
  );
  const completedRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_progress WHERE user_id = ? AND completed = 1',
    [userId]
  );
  const quizRow = await db.getFirstAsync<{ count: number; avg_score: number | null }>(
    'SELECT COUNT(*) as count, AVG(percentage) as avg_score FROM quiz_results WHERE user_id = ?',
    [userId]
  );
  const unsyncedEnrollRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM enrolled_courses WHERE user_id = ? AND synced = 0',
    [userId]
  );
  const unsyncedProgressRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM learning_progress WHERE user_id = ? AND synced = 0',
    [userId]
  );

  return {
    enrolledCount: enrolledRow?.count ?? 0,
    completedLessonsCount: completedRow?.count ?? 0,
    quizzesTakenCount: quizRow?.count ?? 0,
    averageQuizScore: Math.round(quizRow?.avg_score ?? 0),
    overallProgress: Math.round(enrolledRow?.avg_progress ?? 0),
    pendingSyncCount:
      (unsyncedEnrollRow?.count ?? 0) + (unsyncedProgressRow?.count ?? 0),
  };
}
