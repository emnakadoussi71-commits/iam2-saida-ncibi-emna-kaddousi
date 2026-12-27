import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  enrollInCourse,
  getEnrolledCoursesWithDetails,
  getEnrollment,
  getLearningStats,
  getLessonProgressForCourse,
  setLastLesson,
  setLessonCompleted,
} from '@/db/learningRepo';
import { syncLearningData } from '@/lib/firestoreSync';

export function useEnrolledCourses(userId: string | undefined) {
  return useQuery({
    queryKey: ['enrolled-courses', userId],
    queryFn: () => (userId ? getEnrolledCoursesWithDetails(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  });
}

export function useCourseEnrollment(
  userId: string | undefined,
  courseId: string | undefined
) {
  return useQuery({
    queryKey: ['enrollment', userId, courseId],
    queryFn: () =>
      userId && courseId ? getEnrollment(userId, courseId) : Promise.resolve(null),
    enabled: Boolean(userId && courseId),
  });
}

export function useLessonProgress(
  userId: string | undefined,
  courseId: string | undefined
) {
  return useQuery({
    queryKey: ['lesson-progress', userId, courseId],
    queryFn: () =>
      userId && courseId
        ? getLessonProgressForCourse(userId, courseId)
        : Promise.resolve([]),
    enabled: Boolean(userId && courseId),
  });
}

export function useLearningStats(userId: string | undefined) {
  return useQuery({
    queryKey: ['learning-stats', userId],
    queryFn: () =>
      userId
        ? getLearningStats(userId)
        : Promise.resolve({
            enrolledCount: 0,
            completedLessonsCount: 0,
            quizzesTakenCount: 0,
            averageQuizScore: 0,
            overallProgress: 0,
            pendingSyncCount: 0,
          }),
    enabled: Boolean(userId),
  });
}

export function useEnrollCourse(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      if (!userId) throw new Error('Please sign in to enroll.');
      return enrollInCourse(userId, courseId);
    },
    onSuccess: (_data, courseId) => {
      void queryClient.invalidateQueries({ queryKey: ['enrolled-courses', userId] });
      void queryClient.invalidateQueries({ queryKey: ['enrollment', userId, courseId] });
      void queryClient.invalidateQueries({ queryKey: ['learning-stats', userId] });
    },
  });
}

export function useToggleLessonCompletion(
  userId: string | undefined,
  courseId: string | undefined
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      lessonId,
      completed,
    }: {
      lessonId: string;
      completed: boolean;
    }) => {
      if (!userId || !courseId) throw new Error('Missing user or course.');
      return setLessonCompleted(userId, courseId, lessonId, completed);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['lesson-progress', userId, courseId],
      });
      void queryClient.invalidateQueries({ queryKey: ['enrollment', userId, courseId] });
      void queryClient.invalidateQueries({ queryKey: ['enrolled-courses', userId] });
      void queryClient.invalidateQueries({ queryKey: ['learning-stats', userId] });
    },
  });
}

export function useSetLastLesson(
  userId: string | undefined,
  courseId: string | undefined
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lessonId: string) => {
      if (!userId || !courseId) return;
      await setLastLesson(userId, courseId, lessonId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['enrollment', userId, courseId] });
      void queryClient.invalidateQueries({ queryKey: ['enrolled-courses', userId] });
    },
  });
}

export function useSyncLearning(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!userId) {
        return {
          pushedEnrollments: 0,
          pushedProgress: 0,
          pulledEnrollments: 0,
          pulledProgress: 0,
        };
      }
      return syncLearningData(userId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['enrolled-courses', userId] });
      void queryClient.invalidateQueries({ queryKey: ['lesson-progress', userId] });
      void queryClient.invalidateQueries({ queryKey: ['learning-stats', userId] });
    },
  });
}
