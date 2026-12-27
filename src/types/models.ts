export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseCategory =
  | 'Computer Science'
  | 'Mathematics'
  | 'Design'
  | 'Business'
  | 'Science'
  | 'Languages';

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  instructor: string;
  durationMinutes: number;
  rating: number;
  lessonCount: number;
  thumbnailColor: string;
  iconName: string;
  subjectSlug: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  summary: string;
  content: string;
  durationMinutes: number;
  orderIndex: number;
  videoLabel: string;
  keyTakeaways: string[];
  createdAt: string;
}

export interface EnrolledCourse {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  lastLessonId: string | null;
  progress: number;
  updatedAt: string;
  synced: boolean;
}

export interface EnrolledCourseWithDetails extends EnrolledCourse {
  course: Course;
  completedLessons: number;
  totalLessons: number;
  lastLessonTitle: string | null;
}

export interface LearningProgress {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  completedAt: string | null;
  updatedAt: string;
  synced: boolean;
}

export interface QuizQuestion {
  id: string;
  courseId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizResult {
  id: string;
  userId: string;
  courseId: string;
  courseTitle?: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  takenAt: string;
  synced: boolean;
}

export interface StudyReminder {
  id: string;
  userId: string;
  title: string;
  courseId: string | null;
  hour: number;
  minute: number;
  enabled: boolean;
  notificationId: string | null;
  daysLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceBook {
  id: string;
  title: string;
  authors: string;
  subject: string;
  firstPublishYear: number | null;
  coverUrl: string | null;
  openLibraryKey: string;
  savedAt: string | null;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  goalMinutesPerDay: number;
  isOfflineDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LearningStats {
  enrolledCount: number;
  completedLessonsCount: number;
  quizzesTakenCount: number;
  averageQuizScore: number;
  overallProgress: number;
  pendingSyncCount: number;
}
