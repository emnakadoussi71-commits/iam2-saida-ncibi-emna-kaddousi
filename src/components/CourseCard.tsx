import { CategoryColors, Colors, Radii, Shadows, Spacing, Typography } from '@/theme';
import type { Course } from '@/types/models';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from './Badge';
import { ProgressBar } from './ProgressBar';

interface CourseCardProps {
  course: Course;
  onPress: () => void;
  progress?: number;
  lastLessonTitle?: string | null;
  compact?: boolean;
}

export function CourseCard({
  course,
  onPress,
  progress,
  lastLessonTitle,
  compact = false,
}: CourseCardProps) {
  const palette = CategoryColors[course.category] ?? {
    bg: Colors.secondarySoft,
    fg: Colors.secondary,
    accent: Colors.secondary,
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open course ${course.title}`}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: course.thumbnailColor }]}>
          <Ionicons
            name={course.iconName as keyof typeof Ionicons.glyphMap}
            size={compact ? 22 : 26}
            color={Colors.textInverse}
          />
        </View>
        <View style={styles.metaCol}>
          <View style={styles.badgeRow}>
            <Badge
              label={course.category}
              backgroundColor={palette.bg}
              color={palette.fg}
            />
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={13} color="#F59E0B" />
              <Text style={styles.ratingText}>{course.rating.toFixed(1)}</Text>
            </View>
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {course.title}
          </Text>
          {!compact ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {course.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.infoChip}>
          <Ionicons name="person-outline" size={13} color={Colors.textMuted} />
          <Text style={styles.infoText} numberOfLines={1}>
            {course.instructor}
          </Text>
        </View>
        <View style={styles.infoChip}>
          <Ionicons name="book-outline" size={13} color={Colors.textMuted} />
          <Text style={styles.infoText}>{course.lessonCount} lessons</Text>
        </View>
        <View style={styles.infoChip}>
          <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
          <Text style={styles.infoText}>{course.durationMinutes} min</Text>
        </View>
      </View>

      {typeof progress === 'number' ? (
        <View style={styles.progressSection}>
          <ProgressBar
            progress={progress}
            showLabel
            label={lastLessonTitle ? `Resume: ${lastLessonTitle}` : 'Course progress'}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.card,
  },
  compactCard: {
    width: 270,
    padding: Spacing.md + 2,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  topRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  metaCol: {
    flex: 1,
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    ...Typography.label,
    color: Colors.text,
    fontWeight: '700',
  },
  title: {
    ...Typography.h3,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceMuted,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '48%',
  },
  infoText: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  progressSection: {
    paddingTop: 2,
  },
});
