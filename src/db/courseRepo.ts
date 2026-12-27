import type { Course, CourseCategory, CourseLevel, Lesson } from '@/types/models';
import { getDatabase } from './database';

interface CourseRow {
  id: string;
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
  created_at: string;
  updated_at: string;
}

interface LessonRow {
  id: string;
  course_id: string;
  title: string;
  summary: string;
  content: string;
  duration_minutes: number;
  order_index: number;
  video_label: string;
  key_takeaways: string;
  created_at: string;
}

export function mapCourseRow(row: CourseRow): Course {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    category: row.category as CourseCategory,
    level: row.level as CourseLevel,
    instructor: row.instructor,
    durationMinutes: row.duration_minutes,
    rating: row.rating,
    lessonCount: row.lesson_count,
    thumbnailColor: row.thumbnail_color,
    iconName: row.icon_name,
    subjectSlug: row.subject_slug,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLessonRow(row: LessonRow): Lesson {
  let takeaways: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.key_takeaways);
    if (Array.isArray(parsed)) {
      takeaways = parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    takeaways = [];
  }

  return {
    id: row.id,
    courseId: row.course_id,
    title: row.title,
    summary: row.summary,
    content: row.content,
    durationMinutes: row.duration_minutes,
    orderIndex: row.order_index,
    videoLabel: row.video_label,
    keyTakeaways: takeaways,
    createdAt: row.created_at,
  };
}

export async function getAllCourses(options?: {
  search?: string;
  category?: string | null;
}): Promise<Course[]> {
  const db = await getDatabase();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (options?.category && options.category !== 'All') {
    conditions.push('category = ?');
    params.push(options.category);
  }

  if (options?.search && options.search.trim().length > 0) {
    const pattern = `%${options.search.trim()}%`;
    conditions.push('(title LIKE ? OR subtitle LIKE ? OR instructor LIKE ? OR category LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await db.getAllAsync<CourseRow>(
    `SELECT * FROM courses ${whereClause} ORDER BY rating DESC, title ASC`,
    params
  );

  return rows.map(mapCourseRow);
}

export async function getCourseById(courseId: string): Promise<Course | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CourseRow>(
    'SELECT * FROM courses WHERE id = ?',
    [courseId]
  );
  return row ? mapCourseRow(row) : null;
}

export async function getLessonsByCourse(courseId: string): Promise<Lesson[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LessonRow>(
    'SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index ASC',
    [courseId]
  );
  return rows.map(mapLessonRow);
}

export async function getRecommendedCourses(limit = 4): Promise<Course[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<CourseRow>(
    'SELECT * FROM courses ORDER BY rating DESC, duration_minutes ASC LIMIT ?',
    [limit]
  );
  return rows.map(mapCourseRow);
}
