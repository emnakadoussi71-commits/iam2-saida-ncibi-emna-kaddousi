import { Colors, Radii, Typography } from '@/theme';
import { StyleSheet, Text, View } from 'react-native';

interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: string;
  height?: number;
  showLabel?: boolean;
  label?: string;
}

export function ProgressBar({
  progress,
  color = Colors.secondary,
  height = 8,
  showLabel = false,
  label,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <View
      style={styles.wrapper}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
    >
      {showLabel ? (
        <View style={styles.labelRow}>
          <Text style={styles.labelText}>{label ?? 'Progress'}</Text>
          <Text style={[styles.percentText, { color }]}>{clamped}%</Text>
        </View>
      ) : null}
      <View style={[styles.track, { height }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${clamped}%`,
              backgroundColor: clamped === 100 ? Colors.success : color,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelText: {
    ...Typography.label,
    color: Colors.textSecondary,
  },
  percentText: {
    ...Typography.label,
    fontWeight: '700',
  },
  track: {
    width: '100%',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
});
