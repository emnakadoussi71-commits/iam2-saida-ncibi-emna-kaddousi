import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { getSchemaVersion } from '@/db/database';
import { useAuth } from '@/features/auth/AuthContext';
import { useLearningStats, useSyncLearning } from '@/features/learning/hooks';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { queryClient } from '@/lib/queryClient';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const GOAL_OPTIONS = [15, 30, 45, 60];

export default function SettingsScreen() {
  const { user, firebaseReady, updateUserProfile } = useAuth();
  const { isOnline } = useNetworkStatus();
  const { data: stats } = useLearningStats(user?.uid);
  const syncMutation = useSyncLearning(user?.uid);
  const [selectedGoal, setSelectedGoal] = useState(user?.goalMinutesPerDay ?? 30);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const handleGoalChange = async (minutes: number) => {
    setSelectedGoal(minutes);
    if (!user) return;
    await updateUserProfile({
      displayName: user.displayName,
      bio: user.bio,
      goalMinutesPerDay: minutes,
    });
  };

  const handleManualSync = async () => {
    setSyncMessage(null);
    if (!isOnline) {
      setSyncMessage('Cannot sync while offline. Changes stay queued in SQLite.');
      return;
    }
    if (!firebaseReady || user?.isOfflineDemo) {
      setSyncMessage('Sign in with a Firebase account to sync with Cloud Firestore.');
      return;
    }
    try {
      const result = await syncMutation.mutateAsync();
      setSyncMessage(
        `Synced: pushed ${result.pushedEnrollments + result.pushedProgress}, pulled ${result.pulledEnrollments + result.pulledProgress} records.`
      );
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Sync failed.');
    }
  };

  const handleClearCache = () => {
    queryClient.clear();
    Alert.alert('Cache Cleared', 'Cached API responses were cleared. SQLite data is intact.');
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Study Goal */}
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Daily Study Goal</Text>
        <Text style={styles.subtitle}>
          Choose how many minutes per day you aim to study on LearnNow.
        </Text>
        <View style={styles.goalRow}>
          {GOAL_OPTIONS.map((minutes) => {
            const active = selectedGoal === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => void handleGoalChange(minutes)}
                style={[styles.goalChip, active && styles.goalChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.goalText, active && styles.goalTextActive]}>
                  {minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Cloud Sync & Diagnostics */}
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Offline & Cloud Sync</Text>

        <View style={styles.diagRow}>
          <Text style={styles.diagLabel}>Network status</Text>
          <Badge
            label={isOnline ? 'Online' : 'Offline'}
            backgroundColor={isOnline ? Colors.successSoft : Colors.warningSoft}
            color={isOnline ? Colors.success : Colors.warning}
          />
        </View>

        <View style={styles.diagRow}>
          <Text style={styles.diagLabel}>Firebase config</Text>
          <Badge
            label={firebaseReady ? 'Configured' : 'Missing .env'}
            backgroundColor={firebaseReady ? Colors.successSoft : Colors.infoSoft}
            color={firebaseReady ? Colors.success : Colors.info}
          />
        </View>

        <View style={styles.diagRow}>
          <Text style={styles.diagLabel}>SQLite schema version</Text>
          <Text style={styles.diagValue}>v{getSchemaVersion() || 4}</Text>
        </View>

        <View style={styles.diagRow}>
          <Text style={styles.diagLabel}>Pending offline changes</Text>
          <Text style={styles.diagValue}>{stats?.pendingSyncCount ?? 0}</Text>
        </View>

        <Button
          title="Sync with Firestore Now"
          onPress={() => void handleManualSync()}
          loading={syncMutation.isPending}
          variant="secondary"
          fullWidth
          icon={<Ionicons name="cloud-upload-outline" size={18} color={Colors.textInverse} />}
        />

        {syncMessage ? <Text style={styles.syncNote}>{syncMessage}</Text> : null}
      </Card>

      {/* Maintenance */}
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Data & Cache</Text>
        <Text style={styles.subtitle}>
          Clearing the TanStack Query cache refreshes remote Open Library responses without
          deleting your enrolled courses or quiz history.
        </Text>
        <Button
          title="Clear API Cache"
          onPress={handleClearCache}
          variant="outline"
          fullWidth
          icon={<Ionicons name="refresh-outline" size={18} color={Colors.primary} />}
        />
      </Card>

      <View style={styles.versionBox}>
        <Text style={styles.versionText}>LearnNow v1.0.0 · Expo SDK 57</Text>
        <Text style={styles.versionSub}>
          Built with TypeScript strict mode, expo-sqlite, Firebase & TanStack Query
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  sectionCard: {
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.primary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  goalRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  goalChip: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  goalChipActive: {
    borderColor: Colors.secondary,
    backgroundColor: Colors.secondarySoft,
  },
  goalText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  goalTextActive: {
    color: Colors.secondary,
  },
  diagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceMuted,
  },
  diagLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  diagValue: {
    ...Typography.bodySemibold,
    color: Colors.primary,
  },
  syncNote: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  versionBox: {
    alignItems: 'center',
    gap: 4,
    paddingTop: Spacing.sm,
  },
  versionText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  versionSub: {
    ...Typography.label,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
