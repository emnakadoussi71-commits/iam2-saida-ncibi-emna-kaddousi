import { Colors, Radii, Spacing, Typography } from '@/theme';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'ghost'
  | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const variantBg =
    variant === 'primary'
      ? Colors.primary
      : variant === 'secondary'
        ? Colors.secondary
        : variant === 'accent'
          ? Colors.accent
          : variant === 'danger'
            ? Colors.danger
            : variant === 'outline'
              ? Colors.surface
              : 'transparent';

  const variantText =
    variant === 'outline'
      ? Colors.primary
      : variant === 'ghost'
        ? Colors.secondary
        : Colors.textInverse;

  const verticalPad = size === 'sm' ? Spacing.sm : size === 'lg' ? 15 : 12;
  const horizontalPad = size === 'sm' ? Spacing.md : size === 'lg' ? Spacing.xxl : Spacing.xl;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: variantBg,
          paddingVertical: verticalPad,
          paddingHorizontal: horizontalPad,
          borderColor: variant === 'outline' ? Colors.borderStrong : 'transparent',
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.86 : 1,
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantText} />
      ) : (
        <>
          {icon}
          <Text
            style={[
              size === 'sm' ? Typography.caption : Typography.bodySemibold,
              { color: variantText, fontWeight: '600' },
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
});
