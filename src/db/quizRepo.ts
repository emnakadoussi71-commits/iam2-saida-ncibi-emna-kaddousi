import type { QuizQuestion, QuizResult } from '@/types/models';
import { getDatabase } from './database';

interface QuizQuestionRow {
  id: string;
  course_id: string;
  prompt: string;
  options_json: string;
  correct_index: number;
  explanation: string;
}

interface QuizResultRow {
  id: string;
  user_id: string;
  course_id: string;
  course_title?: string;
  score: number;
  total_questions: number;
  percentage: number;
  taken_at: string;
  synced: number;
}

function mapQuestionRow(row: QuizQuestionRow): QuizQuestion {
  let options: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.options_json);
    if (Array.isArray(parsed)) {
      options = parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    options = [];
  }

  return {
    id: row.id,
    courseId: row.course_id,
    prompt: row.prompt,
    options,
    correctIndex: row.correct_index,
    explanation: row.explanation,
  };
}

function mapResultRow(row: QuizResultRow): QuizResult {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    courseTitle: row.course_title,
    score: row.score,
    totalQuestions: row.total_questions,
    percentage: row.percentage,
    takenAt: row.taken_at,
    synced: row.synced === 1,
  };
}

export async function getQuizQuestionsByCourse(courseId: string): Promise<QuizQuestion[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuizQuestionRow>(
    'SELECT * FROM quiz_questions WHERE course_id = ? ORDER BY id ASC',
    [courseId]
  );
  return rows.map(mapQuestionRow);
}

export async function saveQuizResult(
  userId: string,
  courseId: string,
  score: number,
  totalQuestions: number
): Promise<QuizResult> {
  const db = await getDatabase();
  const takenAt = new Date().toISOString();
  const percentage =
    totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  const id = `quiz_${userId}_${Date.now()}`;

  await db.runAsync(
    `INSERT INTO quiz_results (
      id, user_id, course_id, score, total_questions, percentage, taken_at, synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
    [id, userId, courseId, score, totalQuestions, percentage, takenAt]
  );

  return {
    id,
    userId,
    courseId,
    score,
    totalQuestions,
    percentage,
    takenAt,
    synced: false,
  };
}

export async function getQuizHistoryForCourse(
  userId: string,
  courseId: string
): Promise<QuizResult[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuizResultRow>(
    `SELECT qr.*, c.title as course_title
     FROM quiz_results qr
     INNER JOIN courses c ON c.id = qr.course_id
     WHERE qr.user_id = ? AND qr.course_id = ?
     ORDER BY qr.taken_at DESC`,
    [userId, courseId]
  );
  return rows.map(mapResultRow);
}

export async function getRecentQuizHistory(
  userId: string,
  limit = 10
): Promise<QuizResult[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuizResultRow>(
    `SELECT qr.*, c.title as course_title
     FROM quiz_results qr
     INNER JOIN courses c ON c.id = qr.course_id
     WHERE qr.user_id = ?
     ORDER BY qr.taken_at DESC
     LIMIT ?`,
    [userId, limit]
  );
  return rows.map(mapResultRow);
}
