import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState, LoadingState, OfflineBanner } from '@/components/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import { useSavedBooks, useToggleSavedBook } from '@/features/courses/hooks';
import { useEnrolledCourses, useLearningStats, useSyncLearning } from '@/features/learning/hooks';
import { useRecentQuizHistory } from '@/features/quizzes/hooks';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type LearningTab = 'courses' | 'books' | 'quizzes';

export default function MyLearningScreen() {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const [activeTab, setActiveTab] = useState<LearningTab>('courses');

  const { data: enrolled, isLoading } = useEnrolledCourses(user?.uid);
  const { data: savedBooks } = useSavedBooks();
  const { data: quizHistory } = useRecentQuizHistory(user?.uid, 15);
  const { data: stats } = useLearningStats(user?.uid);
  const toggleSavedBook = useToggleSavedBook();
  const syncMutation = useSyncLearning(user?.uid);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Learning</Text>
          <Text style={styles.subtitle}>
            Saved locally in SQLite · Works offline anytime
          </Text>
        </View>
        {!user?.isOfflineDemo && isOnline ? (
          <Button
            title={syncMutation.isPending ? 'Syncing' : 'Sync'}
            onPress={() => syncMutation.mutate()}
            variant="outline"
            size="sm"
            loading={syncMutation.isPending}
            icon={<Ionicons name="sync-outline" size={16} color={Colors.primary} />}
          />
        ) : null}
      </View>

      <View style={styles.tabBar}>
        {(
          [
            { key: 'courses', label: `Courses (${enrolled?.length ?? 0})` },
            { key: 'books', label: `Saved (${savedBooks?.length ?? 0})` },
            { key: 'quizzes', label: `Quizzes (${quizHistory?.length ?? 0})` },
          ] as { key: LearningTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.tabItem, active && styles.tabItemActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {!isOnline ? <OfflineBanner pendingCount={stats?.pendingSyncCount ?? 0} /> : null}

        {activeTab === 'courses' ? (
          isLoading ? (
            <LoadingState message="Loading your enrolled courses..." />
          ) : !enrolled || enrolled.length === 0 ? (
            <EmptyState
              icon="book-outline"
              title="No enrolled courses yet"
              message="Enroll in a course from the catalog to read lessons and track progress offline."
              actionLabel="Explore Catalog"
              onAction={() => router.push('/(tabs)/explore')}
            />
          ) : (
            <View style={styles.list}>
              {enrolled.map((item) => (
                <View key={item.id} style={styles.enrolledCardWrap}>
                  <CourseCard
                    course={item.course}
                    progress={item.progress}
                    lastLessonTitle={item.lastLessonTitle}
                    onPress={() => router.push(`/courses/${item.courseId}/lessons`)}
                  />
                  <View style={styles.quickActionRow}>
                    <Button
                      title={item.progress > 0 ? 'Resume Lesson' : 'Start Lessons'}
                      onPress={() => router.push(`/courses/${item.courseId}/lessons`)}
                      variant="primary"
                      size="sm"
                      style={styles.flexOne}
                      icon={<Ionicons name="play-outline" size={16} color={Colors.textInverse} />}
                    />
                    <Button
                      title="Take Quiz"
                      onPress={() => router.push(`/courses/${item.courseId}/quiz`)}
                      variant="outline"
                      size="sm"
                      style={styles.flexOne}
                      icon={<Ionicons name="help-circle-outline" size={16} color={Colors.primary} />}
                    />
                  </View>
                </View>
              ))}
            </View>
          )
        ) : null}

        {activeTab === 'books' ? (
          !savedBooks || savedBooks.length === 0 ? (
            <EmptyState
              icon="bookmark-outline"
              title="No saved textbooks"
              message="Bookmark Open Library books from Explore to keep your reading list offline."
              actionLabel="Discover Textbooks"
              onAction={() => router.push('/(tabs)/explore')}
            />
          ) : (
            <View style={styles.list}>
              {savedBooks.map((book) => (
                <Card key={book.id} style={styles.rowCard}>
                  <View style={styles.bookRow}>
                    <View style={styles.bookIcon}>
                      <Ionicons name="book" size={20} color={Colors.accent} />
                    </View>
                    <View style={styles.flexOne}>
                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {book.title}
                      </Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {book.authors}
                        {book.firstPublishYear ? ` · ${book.firstPublishYear}` : ''}
                      </Text>
                      <Badge
                        label={book.subject}
                        backgroundColor={Colors.accentSoft}
                        color={Colors.accent}
                      />
                    </View>
                    <Pressable
                      onPress={() => toggleSavedBook.mutate({ book, saved: true })}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${book.title}`}
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={20} color={Colors.danger} />
                    </Pressable>
                  </View>
                </Card>
              ))}
            </View>
          )
        ) : null}

        {activeTab === 'quizzes' ? (
          !quizHistory || quizHistory.length === 0 ? (
            <EmptyState
              icon="trophy-outline"
              title="No quiz attempts yet"
              message="Complete a quiz inside any course to track your score history."
              actionLabel="Go to Catalog"
              onAction={() => router.push('/(tabs)/explore')}
            />
          ) : (
            <View style={styles.list}>
              {quizHistory.map((attempt) => {
                const passed = attempt.percentage >= 70;
                return (
                  <Card key={attempt.id} style={styles.rowCard}>
                    <View style={styles.quizRow}>
                      <View
                        style={[
                          styles.scoreBadge,
                          {
                            backgroundColor: passed
                              ? Colors.successSoft
                              : Colors.warningSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.scoreText,
                            { color: passed ? Colors.success : Colors.warning },
                          ]}
                        >
                          {attempt.percentage}%
                        </Text>
                      </View>
                      <View style={styles.flexOne}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {attempt.courseTitle ?? 'Course Quiz'}
                        </Text>
                        <Text style={styles.itemMeta}>
                          {attempt.score} / {attempt.totalQuestions} correct ·{' '}
                          {new Date(attempt.takenAt).toLocaleDateString()}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => router.push(`/courses/${attempt.courseId}/quiz`)}
                        accessibilityRole="button"
                        accessibilityLabel="Retake quiz"
                      >
                        <Ionicons name="refresh-outline" size={20} color={Colors.secondary} />
                      </Pressable>
                    </View>
                  </Card>
                );
              })}
            </View>
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: {
    ...Typography.h1,
    color: Colors.primary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.sm,
    backgroundColor: Colors.surfaceMuted,
    padding: 4,
    borderRadius: Radii.md,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: Radii.sm + 2,
  },
  tabItemActive: {
    backgroundColor: Colors.surface,
  },
  tabText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  tabTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.xxxl,
    flexGrow: 1,
  },
  list: {
    gap: Spacing.md,
  },
  enrolledCardWrap: {
    gap: Spacing.sm,
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  rowCard: {
    padding: Spacing.md + 2,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bookIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  scoreBadge: {
    width: 54,
    height: 54,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    ...Typography.bodySemibold,
    fontWeight: '800',
  },
  itemTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
  },
  itemMeta: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
  },
});
