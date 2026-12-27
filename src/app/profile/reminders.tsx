import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { EmptyState } from '@/components/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useCreateStudyReminder,
  useDeleteStudyReminder,
  useStudyReminders,
  useToggleStudyReminder,
} from '@/features/notifications/hooks';
import {
  formatReminderTime,
  sendInstantTestNotification,
} from '@/features/notifications/notificationService';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

const PRESET_TIMES = [
  { label: 'Morning', hour: 8, minute: 30 },
  { label: 'Afternoon', hour: 14, minute: 0 },
  { label: 'Evening', hour: 19, minute: 30 },
  { label: 'Night', hour: 21, minute: 0 },
];

export default function StudyRemindersScreen() {
  const { user } = useAuth();
  const { data: reminders } = useStudyReminders(user?.uid);
  const createReminder = useCreateStudyReminder(user?.uid);
  const toggleReminder = useToggleStudyReminder(user?.uid);
  const deleteReminder = useDeleteStudyReminder(user?.uid);

  const [title, setTitle] = useState('Evening study session');
  const [hour, setHour] = useState(19);
  const [minute, setMinute] = useState(30);
  const [formError, setFormError] = useState('');

  const handleAdd = async () => {
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setFormError('Please enter a short reminder label.');
      return;
    }
    setFormError('');

    try {
      await createReminder.mutateAsync({
        title: trimmed,
        hour,
        minute,
        daysLabel: 'Every day',
      });
      setTitle('');
      if (Platform.OS === 'web') {
        Alert.alert(
          'Reminder Saved',
          'Saved locally in SQLite. Open LearnNow on iOS/Android Expo Go to receive push banners.'
        );
      }
    } catch {
      setFormError('Could not schedule this reminder. Check notification permissions.');
    }
  };

  const handleTestNotification = async () => {
    const sent = await sendInstantTestNotification();
    if (!sent) {
      Alert.alert(
        'Notifications Unavailable',
        Platform.OS === 'web'
          ? 'Local notifications require iOS or Android (Expo Go / device).'
          : 'Enable notification permissions in your device settings to receive reminders.'
      );
    } else {
      Alert.alert('Scheduled', 'A test notification will appear in ~2 seconds.');
    }
  };

  const adjustHour = (delta: number) => setHour((prev) => (prev + delta + 24) % 24);
  const adjustMinute = (delta: number) => setMinute((prev) => (prev + delta + 60) % 60);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Create Reminder Card */}
      <Card elevated style={styles.formCard}>
        <View style={styles.cardHeader}>
          <View style={styles.headerIcon}>
            <Ionicons name="alarm-outline" size={22} color={Colors.accent} />
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.cardTitle}>Schedule Study Reminder</Text>
            <Text style={styles.cardSubtitle}>
              Daily local notification powered by expo-notifications
            </Text>
          </View>
        </View>

        <Input
          label="Session label"
          placeholder="e.g., Data Structures practice"
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (formError) setFormError('');
          }}
          error={formError}
        />

        {/* Time Stepper */}
        <View style={styles.timePickerRow}>
          <View style={styles.stepperCol}>
            <Text style={styles.stepperLabel}>Hour</Text>
            <View style={styles.stepperBox}>
              <Pressable
                onPress={() => adjustHour(-1)}
                style={styles.stepBtn}
                accessibilityRole="button"
                accessibilityLabel="Decrease hour"
              >
                <Ionicons name="remove" size={18} color={Colors.primary} />
              </Pressable>
              <Text style={styles.timeValue}>{String(hour).padStart(2, '0')}</Text>
              <Pressable
                onPress={() => adjustHour(1)}
                style={styles.stepBtn}
                accessibilityRole="button"
                accessibilityLabel="Increase hour"
              >
                <Ionicons name="add" size={18} color={Colors.primary} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.colon}>:</Text>

          <View style={styles.stepperCol}>
            <Text style={styles.stepperLabel}>Minute</Text>
            <View style={styles.stepperBox}>
              <Pressable
                onPress={() => adjustMinute(-5)}
                style={styles.stepBtn}
                accessibilityRole="button"
                accessibilityLabel="Decrease minutes"
              >
                <Ionicons name="remove" size={18} color={Colors.primary} />
              </Pressable>
              <Text style={styles.timeValue}>{String(minute).padStart(2, '0')}</Text>
              <Pressable
                onPress={() => adjustMinute(5)}
                style={styles.stepBtn}
                accessibilityRole="button"
                accessibilityLabel="Increase minutes"
              >
                <Ionicons name="add" size={18} color={Colors.primary} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Presets */}
        <View style={styles.presetRow}>
          {PRESET_TIMES.map((preset) => (
            <Pressable
              key={preset.label}
              onPress={() => {
                setHour(preset.hour);
                setMinute(preset.minute);
              }}
              style={[
                styles.presetChip,
                hour === preset.hour && minute === preset.minute && styles.presetChipActive,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  hour === preset.hour &&
                    minute === preset.minute &&
                    styles.presetTextActive,
                ]}
              >
                {preset.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Button
          title={`Add Reminder (${formatReminderTime(hour, minute)})`}
          onPress={() => void handleAdd()}
          loading={createReminder.isPending}
          variant="accent"
          fullWidth
        />

        <Button
          title="Send Test Notification (2s)"
          onPress={() => void handleTestNotification()}
          variant="ghost"
          size="sm"
          fullWidth
          icon={<Ionicons name="paper-plane-outline" size={15} color={Colors.secondary} />}
        />
      </Card>

      {/* Active List */}
      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>Saved Reminders</Text>

        {!reminders || reminders.length === 0 ? (
          <EmptyState
            icon="notifications-off-outline"
            title="No study reminders yet"
            message="Add a reminder above to build a consistent daily study routine."
          />
        ) : (
          reminders.map((rem) => (
            <Card key={rem.id} style={styles.remCard}>
              <View style={styles.remRow}>
                <View style={styles.flexOne}>
                  <Text style={styles.remTime}>
                    {formatReminderTime(rem.hour, rem.minute)}
                  </Text>
                  <Text style={styles.remTitle}>{rem.title}</Text>
                  <Text style={styles.remMeta}>{rem.daysLabel}</Text>
                </View>
                <Switch
                  value={rem.enabled}
                  onValueChange={(val) =>
                    toggleReminder.mutate({ reminder: rem, enabled: val })
                  }
                  trackColor={{ false: Colors.borderStrong, true: Colors.accent }}
                  thumbColor={Colors.surface}
                />
                <Pressable
                  onPress={() => deleteReminder.mutate(rem)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${rem.title}`}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={20} color={Colors.danger} />
                </Pressable>
              </View>
            </Card>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  container: {
    padding: Spacing.lg,
    gap: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  formCard: {
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    ...Typography.h3,
    color: Colors.primary,
  },
  cardSubtitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  stepperCol: {
    flex: 1,
    gap: 6,
  },
  stepperLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.md,
    padding: 6,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValue: {
    ...Typography.h2,
    color: Colors.primary,
    minWidth: 34,
    textAlign: 'center',
  },
  colon: {
    ...Typography.h1,
    color: Colors.primary,
    paddingBottom: 10,
  },
  presetRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  presetChip: {
    flex: 1,
    minWidth: 70,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  presetChipActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  presetText: {
    ...Typography.label,
    color: Colors.textSecondary,
  },
  presetTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },
  listSection: {
    gap: Spacing.sm + 2,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.primary,
  },
  remCard: {
    padding: Spacing.md + 2,
  },
  remRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  remTime: {
    ...Typography.h2,
    color: Colors.primary,
  },
  remTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
  },
  remMeta: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
});
