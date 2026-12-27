import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getQuizHistoryForCourse,
  getQuizQuestionsByCourse,
  getRecentQuizHistory,
  saveQuizResult,
} from '@/db/quizRepo';

export function useQuizQuestions(courseId: string | undefined) {
  return useQuery({
    queryKey: ['quiz-questions', courseId],
    queryFn: () =>
      courseId ? getQuizQuestionsByCourse(courseId) : Promise.resolve([]),
    enabled: Boolean(courseId),
  });
}

export function useCourseQuizHistory(
  userId: string | undefined,
  courseId: string | undefined
) {
  return useQuery({
    queryKey: ['quiz-history', userId, courseId],
    queryFn: () =>
      userId && courseId
        ? getQuizHistoryForCourse(userId, courseId)
        : Promise.resolve([]),
    enabled: Boolean(userId && courseId),
  });
}

export function useRecentQuizHistory(userId: string | undefined, limit = 10) {
  return useQuery({
    queryKey: ['quiz-history-recent', userId, limit],
    queryFn: () =>
      userId ? getRecentQuizHistory(userId, limit) : Promise.resolve([]),
    enabled: Boolean(userId),
  });
}

export function useSubmitQuizResult(
  userId: string | undefined,
  courseId: string | undefined
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      score,
      totalQuestions,
    }: {
      score: number;
      totalQuestions: number;
    }) => {
      if (!userId || !courseId) throw new Error('Missing user or course.');
      return saveQuizResult(userId, courseId, score, totalQuestions);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['quiz-history', userId, courseId] });
      void queryClient.invalidateQueries({ queryKey: ['quiz-history-recent', userId] });
      void queryClient.invalidateQueries({ queryKey: ['learning-stats', userId] });
    },
  });
}
