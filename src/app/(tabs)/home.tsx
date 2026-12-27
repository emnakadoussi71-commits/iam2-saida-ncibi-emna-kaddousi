import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CourseCard } from '@/components/CourseCard';
import { ProgressBar } from '@/components/ProgressBar';
import { OfflineBanner } from '@/components/StateViews';
import { COURSE_CATEGORIES } from '@/db/seedData';
import { useAuth } from '@/features/auth/AuthContext';
import { useRecommendedCourses } from '@/features/courses/hooks';
import { useEnrolledCourses, useLearningStats } from '@/features/learning/hooks';
import { useStudyReminders } from '@/features/notifications/hooks';
import { formatReminderTime } from '@/features/notifications/notificationService';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { CategoryColors, Colors, Radii, Shadows, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeDashboardScreen() {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const { data: enrolled, refetch: refetchEnrolled, isRefetching } =
    useEnrolledCourses(user?.uid);
  const { data: stats, refetch: refetchStats } = useLearningStats(user?.uid);
  const { data: recommended, refetch: refetchRecommended } = useRecommendedCourses(4);
  const { data: reminders, refetch: refetchReminders } = useStudyReminders(user?.uid);

  const firstName = user?.displayName?.split(' ')[0] ?? 'Learner';
  const continueCourse = enrolled && enrolled.length > 0 ? enrolled[0] : null;
  const activeReminders = (reminders ?? []).filter((r) => r.enabled).slice(0, 2);

  const handleRefresh = () => {
    void Promise.all([
      refetchEnrolled(),
      refetchStats(),
      refetchRecommended(),
      refetchReminders(),
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />
        }
      >
        {/* Personalized Greeting Header */}
        <View style={styles.headerRow}>
          <View style={styles.greetingCol}>
            <Text style={styles.greetingLabel}>Welcome back</Text>
            <Text style={styles.greetingName}>{firstName}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/profile/reminders')}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Open study reminders"
          >
            <Ionicons name="notifications-outline" size={22} color={Colors.primary} />
          </Pressable>
        </View>

        {!isOnline ? <OfflineBanner pendingCount={stats?.pendingSyncCount ?? 0} /> : null}

        {/* Learning Progress Hero Card */}
        <Card elevated style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroTitleCol}>
              <Badge
                label={user?.isOfflineDemo ? 'Offline Mode' : 'Cloud Sync Ready'}
                backgroundColor="rgba(255,255,255,0.14)"
                color={Colors.textInverse}
              />
              <Text style={styles.heroTitle}>Your Learning Progress</Text>
              <Text style={styles.heroSubtitle}>
                Daily goal: {user?.goalMinutesPerDay ?? 30} min study session
              </Text>
            </View>
            <View style={styles.scoreRing}>
              <Text style={styles.scoreValue}>{stats?.overallProgress ?? 0}%</Text>
            </View>
          </View>

          <ProgressBar
            progress={stats?.overallProgress ?? 0}
            color="#60A5FA"
            height={8}
          />

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats?.enrolledCount ?? 0}</Text>
              <Text style={styles.statLabel}>Enrolled</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats?.completedLessonsCount ?? 0}</Text>
              <Text style={styles.statLabel}>Lessons Done</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {stats?.quizzesTakenCount ? `${stats.averageQuizScore}%` : '—'}
              </Text>
              <Text style={styles.statLabel}>Quiz Avg</Text>
            </View>
          </View>
        </Card>

        {/* Continue Learning Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Continue Learning</Text>
            <Pressable onPress={() => router.push('/(tabs)/learning')}>
              <Text style={styles.sectionAction}>See all</Text>
            </Pressable>
          </View>

          {continueCourse ? (
            <CourseCard
              course={continueCourse.course}
              progress={continueCourse.progress}
              lastLessonTitle={continueCourse.lastLessonTitle}
              onPress={() =>
                router.push(`/courses/${continueCourse.courseId}/lessons`)
              }
            />
          ) : (
            <Card style={styles.emptyContinueCard}>
              <View style={styles.emptyContinueRow}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="rocket-outline" size={24} color={Colors.secondary} />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.emptyTitle}>Start your first course</Text>
                  <Text style={styles.emptySubtitle}>
                    Explore curated modules in Computer Science, Math, Design, and more.
                  </Text>
                </View>
              </View>
              <Button
                title="Browse Course Catalog"
                onPress={() => router.push('/(tabs)/explore')}
                variant="secondary"
                size="sm"
              />
            </Card>
          )}
        </View>

        {/* Popular Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popular Categories</Text>
          <View style={styles.categoryGrid}>
            {COURSE_CATEGORIES.map((category) => {
              const palette = CategoryColors[category.name] ?? {
                bg: Colors.secondarySoft,
                fg: Colors.secondary,
                accent: Colors.secondary,
              };
              return (
                <Pressable
                  key={category.name}
                  onPress={() =>
                    router.push({
                      pathname: '/courses',
                      params: { category: category.name },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Browse ${category.name} courses`}
                  style={({ pressed }) => [
                    styles.categoryTile,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <View style={[styles.catIconBox, { backgroundColor: palette.bg }]}>
                    <Ionicons
                      name={category.icon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={palette.fg}
                    />
                  </View>
                  <Text style={styles.catName} numberOfLines={1}>
                    {category.name}
                  </Text>
                  <Text style={styles.catDesc} numberOfLines={1}>
                    {category.description}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Recommended Courses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recommended for You</Text>
            <Pressable onPress={() => router.push('/(tabs)/explore')}>
              <Text style={styles.sectionAction}>Explore</Text>
            </Pressable>
          </View>
          <FlatList
            data={recommended ?? []}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <CourseCard
                course={item}
                compact
                onPress={() => router.push(`/courses/${item.id}`)}
              />
            )}
          />
        </View>

        {/* Upcoming Study Reminders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Study Reminders</Text>
            <Pressable onPress={() => router.push('/profile/reminders')}>
              <Text style={styles.sectionAction}>Manage</Text>
            </Pressable>
          </View>

          {activeReminders.length > 0 ? (
            <View style={styles.reminderList}>
              {activeReminders.map((rem) => (
                <Card key={rem.id} style={styles.reminderCard}>
                  <View style={styles.reminderRow}>
                    <View style={styles.reminderIcon}>
                      <Ionicons name="alarm-outline" size={20} color={Colors.accent} />
                    </View>
                    <View style={styles.flexOne}>
                      <Text style={styles.reminderTitle}>{rem.title}</Text>
                      <Text style={styles.reminderMeta}>
                        {formatReminderTime(rem.hour, rem.minute)} · {rem.daysLabel}
                      </Text>
                    </View>
                    <Badge
                      label="Active"
                      backgroundColor={Colors.successSoft}
                      color={Colors.success}
                    />
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card style={styles.reminderEmptyCard}>
              <View style={styles.reminderRow}>
                <View style={styles.reminderIcon}>
                  <Ionicons name="notifications-outline" size={20} color={Colors.accent} />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.reminderTitle}>No reminders scheduled yet</Text>
                  <Text style={styles.reminderMeta}>
                    Set a daily local notification to stay consistent.
                  </Text>
                </View>
                <Button
                  title="Add"
                  onPress={() => router.push('/profile/reminders')}
                  variant="accent"
                  size="sm"
                />
              </View>
            </Card>
          )}
        </View>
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
  container: {
    padding: Spacing.lg,
    gap: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingCol: {
    gap: 2,
  },
  greetingLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  greetingName: {
    ...Typography.h1,
    color: Colors.primary,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  heroCard: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryLight,
    gap: Spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  heroTitleCol: {
    flex: 1,
    gap: 6,
  },
  heroTitle: {
    ...Typography.h2,
    color: Colors.textInverse,
  },
  heroSubtitle: {
    ...Typography.caption,
    color: '#CBD5E1',
  },
  scoreRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 4,
    borderColor: '#60A5FA',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  scoreValue: {
    ...Typography.h3,
    color: Colors.textInverse,
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    ...Typography.h3,
    color: Colors.textInverse,
  },
  statLabel: {
    ...Typography.label,
    color: '#CBD5E1',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...Typography.h2,
    color: Colors.primary,
  },
  sectionAction: {
    ...Typography.caption,
    color: Colors.secondary,
    fontWeight: '700',
  },
  emptyContinueCard: {
    gap: Spacing.md,
  },
  emptyContinueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
  },
  emptySubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  categoryTile: {
    width: '48.2%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 6,
    ...Shadows.card,
  },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    ...Typography.bodySemibold,
    color: Colors.text,
    fontSize: 14,
  },
  catDesc: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  carousel: {
    gap: Spacing.md,
    paddingRight: Spacing.sm,
  },
  reminderList: {
    gap: Spacing.sm,
  },
  reminderCard: {
    padding: Spacing.md + 2,
  },
  reminderEmptyCard: {
    padding: Spacing.md + 2,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  reminderIcon: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
    fontSize: 14,
  },
  reminderMeta: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
});
