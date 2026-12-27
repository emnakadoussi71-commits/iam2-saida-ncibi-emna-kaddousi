import { Colors, Radii, Spacing, Typography } from '@/theme';
import { StyleSheet, Text, View } from 'react-native';

interface BadgeProps {
  label: string;
  backgroundColor?: string;
  color?: string;
}

export function Badge({
  label,
  backgroundColor = Colors.secondarySoft,
  color = Colors.secondary,
}: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  text: {
    ...Typography.label,
    fontWeight: '600',
  },
});
