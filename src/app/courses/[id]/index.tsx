import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useCourseDetails,
  useCourseLessons,
  useEducationalResources,
  useSavedBooks,
  useToggleSavedBook,
} from '@/features/courses/hooks';
import {
  useCourseEnrollment,
  useEnrollCourse,
  useLessonProgress,
} from '@/features/learning/hooks';
import { useCourseQuizHistory } from '@/features/quizzes/hooks';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function CourseDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const { data: course, isLoading, error } = useCourseDetails(id);
  const { data: lessons } = useCourseLessons(id);
  const { data: enrollment } = useCourseEnrollment(user?.uid, id);
  const { data: progressList } = useLessonProgress(user?.uid, id);
  const { data: quizHistory } = useCourseQuizHistory(user?.uid, id);
  const enrollMutation = useEnrollCourse(user?.uid);

  const { data: resources } = useEducationalResources(
    course?.subjectSlug ?? '',
    Boolean(course?.subjectSlug)
  );
  const { data: savedBooks } = useSavedBooks();
  const toggleSavedBook = useToggleSavedBook();

  const completedIds = useMemo(
    () => new Set((progressList ?? []).filter((p) => p.completed).map((p) => p.lessonId)),
    [progressList]
  );

  const savedIds = useMemo(
    () => new Set((savedBooks ?? []).map((b) => b.id)),
    [savedBooks]
  );

  if (isLoading) {
    return <LoadingState message="Loading course details..." />;
  }

  if (error || !course) {
    return (
      <ErrorState
        title="Course not found"
        message="We could not locate this course in the local database."
        onRetry={() => router.back()}
      />
    );
  }

  const bestQuiz =
    quizHistory && quizHistory.length > 0
      ? Math.max(...quizHistory.map((q) => q.percentage))
      : null;

  const handleEnrollOrStart = async () => {
    if (!enrollment) {
      await enrollMutation.mutateAsync(course.id);
    }
    router.push(`/courses/${course.id}/lessons`);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: course.category }} />

      {/* Hero Banner */}
      <View style={[styles.hero, { backgroundColor: course.thumbnailColor }]}>
        <View style={styles.heroIcon}>
          <Ionicons
            name={course.iconName as keyof typeof Ionicons.glyphMap}
            size={30}
            color={Colors.textInverse}
          />
        </View>
        <Badge
          label={course.level}
          backgroundColor="rgba(255,255,255,0.2)"
          color={Colors.textInverse}
        />
        <Text style={styles.heroTitle}>{course.title}</Text>
        <Text style={styles.heroSubtitle}>{course.subtitle}</Text>

        <View style={styles.heroMetaRow}>
          <View style={styles.heroMetaChip}>
            <Ionicons name="star" size={14} color="#FBBF24" />
            <Text style={styles.heroMetaText}>{course.rating.toFixed(1)}</Text>
          </View>
          <View style={styles.heroMetaChip}>
            <Ionicons name="book-outline" size={14} color="#E2E8F0" />
            <Text style={styles.heroMetaText}>{course.lessonCount} lessons</Text>
          </View>
          <View style={styles.heroMetaChip}>
            <Ionicons name="time-outline" size={14} color="#E2E8F0" />
            <Text style={styles.heroMetaText}>{course.durationMinutes} min</Text>
          </View>
        </View>
      </View>

      {/* Progress / CTA Card */}
      <Card style={styles.ctaCard}>
        {enrollment ? (
          <ProgressBar
            progress={enrollment.progress}
            showLabel
            label={`${completedIds.size} of ${course.lessonCount} lessons completed`}
          />
        ) : (
          <Text style={styles.instructorText}>
            Instructor: <Text style={styles.bold}>{course.instructor}</Text>
          </Text>
        )}

        <View style={styles.buttonRow}>
          <Button
            title={
              enrollment
                ? enrollment.progress > 0
                  ? 'Continue Learning'
                  : 'Start Lessons'
                : 'Enroll Now (Free)'
            }
            onPress={() => void handleEnrollOrStart()}
            loading={enrollMutation.isPending}
            variant="secondary"
            style={styles.flexOne}
            icon={<Ionicons name="play-circle-outline" size={18} color={Colors.textInverse} />}
          />
          <Button
            title="Quiz"
            onPress={() => router.push(`/courses/${course.id}/quiz`)}
            variant="outline"
            icon={<Ionicons name="help-circle-outline" size={18} color={Colors.primary} />}
          />
        </View>

        {bestQuiz !== null ? (
          <Text style={styles.quizBestText}>
            Best quiz score: <Text style={styles.bold}>{bestQuiz}%</Text> ({quizHistory?.length}{' '}
            attempt{quizHistory?.length === 1 ? '' : 's'})
          </Text>
        ) : null}
      </Card>

      {/* Description */}
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>About this course</Text>
        <Text style={styles.bodyText}>{course.description}</Text>
      </Card>

      {/* Syllabus */}
      <View style={styles.sectionBlock}>
        <Text style={styles.sectionTitle}>Course Syllabus</Text>
        {(lessons ?? []).map((lesson, index) => {
          const done = completedIds.has(lesson.id);
          return (
            <Pressable
              key={lesson.id}
              onPress={() =>
                router.push({
                  pathname: '/courses/[id]/lessons',
                  params: { id: course.id, lessonId: lesson.id },
                })
              }
              style={styles.lessonRow}
              accessibilityRole="button"
            >
              <View
                style={[
                  styles.lessonIndex,
                  done && { backgroundColor: Colors.successSoft },
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={18} color={Colors.success} />
                ) : (
                  <Text style={styles.lessonIndexText}>{index + 1}</Text>
                )}
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.lessonTitle}>{lesson.title}</Text>
                <Text style={styles.lessonMeta} numberOfLines={1}>
                  {lesson.durationMinutes} min · {lesson.summary}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>
          );
        })}
      </View>

      {/* Suggested Reading from Open Library */}
      {resources && resources.books.length > 0 ? (
        <View style={styles.sectionBlock}>
          <View style={styles.refHeader}>
            <Text style={styles.sectionTitle}>Reference Reading</Text>
            <Badge
              label="Open Library"
              backgroundColor={Colors.accentSoft}
              color={Colors.accent}
            />
          </View>
          {resources.books.slice(0, 3).map((book) => {
            const saved = savedIds.has(book.id);
            return (
              <Card key={book.id} style={styles.refCard}>
                <View style={styles.refRow}>
                  <Ionicons name="book-outline" size={20} color={Colors.accent} />
                  <View style={styles.flexOne}>
                    <Text style={styles.lessonTitle} numberOfLines={1}>
                      {book.title}
                    </Text>
                    <Text style={styles.lessonMeta} numberOfLines={1}>
                      {book.authors}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => toggleSavedBook.mutate({ book, saved })}
                    accessibilityRole="button"
                    accessibilityLabel={saved ? 'Remove bookmark' : 'Save book offline'}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={saved ? 'bookmark' : 'bookmark-outline'}
                      size={20}
                      color={saved ? Colors.secondary : Colors.textMuted}
                    />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  hero: {
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: Spacing.sm + 2,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  heroTitle: {
    ...Typography.h1,
    color: Colors.textInverse,
  },
  heroSubtitle: {
    ...Typography.body,
    color: '#E2E8F0',
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  heroMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMetaText: {
    ...Typography.caption,
    color: Colors.textInverse,
    fontWeight: '600',
  },
  ctaCard: {
    gap: Spacing.md,
  },
  instructorText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  bold: {
    fontWeight: '700',
    color: Colors.text,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quizBestText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  sectionCard: {
    gap: Spacing.sm,
  },
  sectionBlock: {
    gap: Spacing.sm + 2,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.primary,
  },
  bodyText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  lessonIndex: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonIndexText: {
    ...Typography.caption,
    color: Colors.secondary,
    fontWeight: '700',
  },
  lessonTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
    fontSize: 14,
  },
  lessonMeta: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  refHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refCard: {
    padding: Spacing.md,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
