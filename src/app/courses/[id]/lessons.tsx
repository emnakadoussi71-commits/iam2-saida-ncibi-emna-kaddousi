import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState, LoadingState } from '@/components/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import { useCourseDetails, useCourseLessons } from '@/features/courses/hooks';
import {
  useCourseEnrollment,
  useLessonProgress,
  useSetLastLesson,
  useToggleLessonCompletion,
} from '@/features/learning/hooks';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function CourseLessonsScreen() {
  const { id, lessonId: initialLessonId } = useLocalSearchParams<{
    id: string;
    lessonId?: string;
  }>();
  const { user } = useAuth();

  const { data: course } = useCourseDetails(id);
  const { data: lessons, isLoading } = useCourseLessons(id);
  const { data: enrollment } = useCourseEnrollment(user?.uid, id);
  const { data: progressList } = useLessonProgress(user?.uid, id);
  const toggleCompletion = useToggleLessonCompletion(user?.uid, id);
  const setLastLesson = useSetLastLesson(user?.uid, id);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    initialLessonId ?? null
  );

  // Resume last visited lesson automatically when opening the course
  useEffect(() => {
    if (!lessons || lessons.length === 0) return;
    if (selectedLessonId) return;
    if (initialLessonId && lessons.some((l) => l.id === initialLessonId)) {
      setSelectedLessonId(initialLessonId);
      return;
    }
    if (enrollment?.lastLessonId && lessons.some((l) => l.id === enrollment.lastLessonId)) {
      setSelectedLessonId(enrollment.lastLessonId);
      return;
    }
    setSelectedLessonId(lessons[0].id);
  }, [lessons, enrollment?.lastLessonId, initialLessonId, selectedLessonId]);

  // Persist last lesson selection whenever the user navigates between lessons
  useEffect(() => {
    if (enrollment && selectedLessonId && selectedLessonId !== enrollment.lastLessonId) {
      setLastLesson.mutate(selectedLessonId);
    }
  }, [selectedLessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  const completedIds = useMemo(
    () => new Set((progressList ?? []).filter((p) => p.completed).map((p) => p.lessonId)),
    [progressList]
  );

  if (isLoading) {
    return <LoadingState message="Loading lessons..." />;
  }

  if (!lessons || lessons.length === 0) {
    return (
      <EmptyState
        icon="document-text-outline"
        title="No lessons available"
        message="This course does not have lessons yet."
        actionLabel="Go Back"
        onAction={() => router.back()}
      />
    );
  }

  const currentIndex = Math.max(
    0,
    lessons.findIndex((l) => l.id === selectedLessonId)
  );
  const activeLesson = lessons[currentIndex];
  const isCompleted = completedIds.has(activeLesson.id);
  const progressPercent = Math.round((completedIds.size / lessons.length) * 100);
  const isLastLesson = currentIndex === lessons.length - 1;

  const handleToggleComplete = () => {
    toggleCompletion.mutate({
      lessonId: activeLesson.id,
      completed: !isCompleted,
    });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: course?.title ?? 'Lessons' }} />

      {/* Progress Summary */}
      <Card style={styles.progressCard}>
        <ProgressBar
          progress={progressPercent}
          showLabel
          label={`${completedIds.size} / ${lessons.length} lessons complete`}
        />
      </Card>

      {/* Lesson Reader Panel */}
      <Card elevated style={styles.readerCard}>
        <View style={styles.videoMock}>
          <View style={styles.playCircle}>
            <Ionicons name="play" size={26} color={Colors.textInverse} />
          </View>
          <Text style={styles.videoLabel}>{activeLesson.videoLabel}</Text>
          <Badge
            label="Offline Reading Module"
            backgroundColor="rgba(255,255,255,0.16)"
            color={Colors.textInverse}
          />
        </View>

        <View style={styles.readerHeader}>
          <Text style={styles.lessonCounter}>
            Lesson {currentIndex + 1} of {lessons.length}
          </Text>
          {isCompleted ? (
            <Badge
              label="Completed"
              backgroundColor={Colors.successSoft}
              color={Colors.success}
            />
          ) : null}
        </View>

        <Text style={styles.lessonTitle}>{activeLesson.title}</Text>
        <Text style={styles.lessonSummary}>{activeLesson.summary}</Text>

        <View style={styles.divider} />

        {activeLesson.content.split('\n\n').map((paragraph, idx) => (
          <Text key={idx} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}

        {activeLesson.keyTakeaways.length > 0 ? (
          <View style={styles.takeawayBox}>
            <Text style={styles.takeawayTitle}>Key Takeaways</Text>
            {activeLesson.keyTakeaways.map((point, idx) => (
              <View key={idx} style={styles.takeawayRow}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.secondary} />
                <Text style={styles.takeawayText}>{point}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Button
          title={isCompleted ? 'Completed · Mark Incomplete' : 'Mark Lesson Complete'}
          onPress={handleToggleComplete}
          loading={toggleCompletion.isPending}
          variant={isCompleted ? 'outline' : 'secondary'}
          fullWidth
          icon={
            <Ionicons
              name={isCompleted ? 'checkmark-done' : 'checkmark-circle-outline'}
              size={18}
              color={isCompleted ? Colors.primary : Colors.textInverse}
            />
          }
        />

        <View style={styles.navRow}>
          <Button
            title="Previous"
            onPress={() => setSelectedLessonId(lessons[currentIndex - 1].id)}
            disabled={currentIndex === 0}
            variant="outline"
            size="sm"
            style={styles.flexOne}
          />
          {isLastLesson ? (
            <Button
              title="Take Course Quiz"
              onPress={() => router.push(`/courses/${id}/quiz`)}
              variant="accent"
              size="sm"
              style={styles.flexOne}
            />
          ) : (
            <Button
              title="Next Lesson"
              onPress={() => setSelectedLessonId(lessons[currentIndex + 1].id)}
              variant="primary"
              size="sm"
              style={styles.flexOne}
            />
          )}
        </View>
      </Card>

      {/* Compact Lesson Switcher List */}
      <View style={styles.listSection}>
        <Text style={styles.listTitle}>All Lessons</Text>
        {lessons.map((lesson, idx) => {
          const active = lesson.id === activeLesson.id;
          const done = completedIds.has(lesson.id);
          return (
            <Pressable
              key={lesson.id}
              onPress={() => setSelectedLessonId(lesson.id)}
              style={[styles.listItem, active && styles.listItemActive]}
              accessibilityRole="button"
            >
              <View
                style={[
                  styles.listDot,
                  done && { backgroundColor: Colors.successSoft },
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={16} color={Colors.success} />
                ) : (
                  <Text style={styles.listDotText}>{idx + 1}</Text>
                )}
              </View>
              <View style={styles.flexOne}>
                <Text
                  style={[
                    styles.listItemTitle,
                    active && { color: Colors.secondary },
                  ]}
                  numberOfLines={1}
                >
                  {lesson.title}
                </Text>
                <Text style={styles.listItemMeta}>{lesson.durationMinutes} min</Text>
              </View>
              {active ? (
                <Badge
                  label="Current"
                  backgroundColor={Colors.secondarySoft}
                  color={Colors.secondary}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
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
  progressCard: {
    padding: Spacing.md + 2,
  },
  readerCard: {
    gap: Spacing.md,
  },
  videoMock: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  playCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoLabel: {
    ...Typography.caption,
    color: Colors.textInverse,
    fontWeight: '600',
    textAlign: 'center',
  },
  readerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lessonCounter: {
    ...Typography.label,
    color: Colors.secondary,
    fontWeight: '700',
  },
  lessonTitle: {
    ...Typography.h2,
    color: Colors.text,
  },
  lessonSummary: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  paragraph: {
    ...Typography.body,
    color: Colors.text,
    lineHeight: 24,
  },
  takeawayBox: {
    backgroundColor: Colors.secondarySoft,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  takeawayTitle: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '700',
  },
  takeawayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  takeawayText: {
    ...Typography.caption,
    color: Colors.text,
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  listSection: {
    gap: Spacing.sm,
  },
  listTitle: {
    ...Typography.h3,
    color: Colors.primary,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  listItemActive: {
    borderColor: Colors.secondary,
    backgroundColor: '#F8FBFF',
  },
  listDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listDotText: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  listItemTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
    fontSize: 14,
  },
  listItemMeta: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
});
