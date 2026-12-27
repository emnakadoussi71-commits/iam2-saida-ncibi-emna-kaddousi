import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSavedBooks, removeSavedBook, saveBook } from '@/db/bookRepo';
import {
  getAllCourses,
  getCourseById,
  getLessonsByCourse,
  getRecommendedCourses,
} from '@/db/courseRepo';
import { fetchEducationalResources } from '@/lib/api';
import type { ReferenceBook } from '@/types/models';

export function useCourses(options?: { search?: string; category?: string | null }) {
  return useQuery({
    queryKey: ['courses', options?.category ?? 'All', options?.search ?? ''],
    queryFn: () => getAllCourses(options),
  });
}

export function useRecommendedCourses(limit = 4) {
  return useQuery({
    queryKey: ['courses', 'recommended', limit],
    queryFn: () => getRecommendedCourses(limit),
  });
}

export function useCourseDetails(courseId: string | undefined) {
  return useQuery({
    queryKey: ['course', courseId],
    queryFn: () => (courseId ? getCourseById(courseId) : Promise.resolve(null)),
    enabled: Boolean(courseId),
  });
}

export function useCourseLessons(courseId: string | undefined) {
  return useQuery({
    queryKey: ['lessons', courseId],
    queryFn: () => (courseId ? getLessonsByCourse(courseId) : Promise.resolve([])),
    enabled: Boolean(courseId),
  });
}

/**
 * Fetches live academic reading resources from Open Library REST API
 * using TanStack Query caching.
 */
export function useEducationalResources(subjectSlug: string, enabled = true) {
  return useQuery({
    queryKey: ['open-library-resources', subjectSlug],
    queryFn: () => fetchEducationalResources(subjectSlug, 6),
    enabled: Boolean(subjectSlug) && enabled,
    staleTime: 1000 * 60 * 15,
  });
}

export function useSavedBooks() {
  return useQuery({
    queryKey: ['saved-books'],
    queryFn: () => getSavedBooks(),
  });
}

export function useToggleSavedBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ book, saved }: { book: ReferenceBook; saved: boolean }) => {
      if (saved) {
        await removeSavedBook(book.id);
        return false;
      }
      await saveBook(book);
      return true;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-books'] });
    },
  });
}
