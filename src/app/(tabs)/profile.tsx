import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { extractFieldErrors, profileSchema } from '@/features/auth/validation';
import { useLearningStats } from '@/features/learning/hooks';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileScreen() {
  const { user, updateUserProfile, signOut } = useAuth();
  const { data: stats } = useLearningStats(user?.uid);

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const initials = (user?.displayName ?? 'LN')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSave = async () => {
    const parsed = profileSchema.safeParse({
      displayName,
      bio,
      goalMinutesPerDay: user?.goalMinutesPerDay ?? 30,
    });
    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await updateUserProfile(parsed.data);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm('Sign out? Your local SQLite progress will stay saved on this device.')
          : true;
      if (confirmed) {
        void signOut().then(() => router.replace('/'));
      }
      return;
    }

    Alert.alert('Sign Out', 'Your local SQLite progress will stay saved on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          void signOut().then(() => router.replace('/'));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.screenTitle}>Profile</Text>

        {/* User Card */}
        <Card elevated style={styles.profileCard}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.name}>{user?.displayName ?? 'Learner'}</Text>
              <Text style={styles.email}>{user?.email ?? ''}</Text>
              <Badge
                label={user?.isOfflineDemo ? 'Local Account' : 'Firebase Verified'}
                backgroundColor={
                  user?.isOfflineDemo ? Colors.infoSoft : Colors.successSoft
                }
                color={user?.isOfflineDemo ? Colors.info : Colors.success}
              />
            </View>
          </View>

          {editing ? (
            <View style={styles.editForm}>
              <Input
                label="Display name"
                value={displayName}
                onChangeText={setDisplayName}
                error={errors.displayName}
              />
              <Input
                label="Bio"
                value={bio}
                onChangeText={setBio}
                multiline
                error={errors.bio}
              />
              <View style={styles.editButtons}>
                <Button
                  title="Cancel"
                  onPress={() => {
                    setDisplayName(user?.displayName ?? '');
                    setBio(user?.bio ?? '');
                    setErrors({});
                    setEditing(false);
                  }}
                  variant="outline"
                  size="sm"
                  style={styles.flexOne}
                />
                <Button
                  title="Save"
                  onPress={handleSave}
                  loading={saving}
                  variant="secondary"
                  size="sm"
                  style={styles.flexOne}
                />
              </View>
            </View>
          ) : (
            <View style={styles.bioSection}>
              <Text style={styles.bioText}>{user?.bio}</Text>
              <Button
                title="Edit Profile"
                onPress={() => {
                  setDisplayName(user?.displayName ?? '');
                  setBio(user?.bio ?? '');
                  setEditing(true);
                }}
                variant="outline"
                size="sm"
                icon={<Ionicons name="create-outline" size={16} color={Colors.primary} />}
              />
            </View>
          )}
        </Card>

        {/* Stats Strip */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats?.enrolledCount ?? 0}</Text>
            <Text style={styles.statLabel}>Courses</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats?.completedLessonsCount ?? 0}</Text>
            <Text style={styles.statLabel}>Lessons</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats?.quizzesTakenCount ?? 0}</Text>
            <Text style={styles.statLabel}>Quizzes</Text>
          </Card>
        </View>

        {/* Menu Links */}
        <Card padded={false} style={styles.menuCard}>
          <Pressable
            onPress={() => router.push('/profile/reminders')}
            style={styles.menuRow}
            accessibilityRole="button"
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.accentSoft }]}>
              <Ionicons name="notifications-outline" size={20} color={Colors.accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.menuTitle}>Study Reminders</Text>
              <Text style={styles.menuSubtitle}>Schedule local daily notifications</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>

          <View style={styles.menuDivider} />

          <Pressable
            onPress={() => router.push('/profile/settings')}
            style={styles.menuRow}
            accessibilityRole="button"
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.secondarySoft }]}>
              <Ionicons name="settings-outline" size={20} color={Colors.secondary} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.menuTitle}>Settings & Sync</Text>
              <Text style={styles.menuSubtitle}>Daily goal, SQLite version & cloud sync</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>

          <View style={styles.menuDivider} />

          <Pressable
            onPress={() => router.push('/(tabs)/learning')}
            style={styles.menuRow}
            accessibilityRole="button"
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.successSoft }]}>
              <Ionicons name="book-outline" size={20} color={Colors.success} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.menuTitle}>My Learning Library</Text>
              <Text style={styles.menuSubtitle}>Offline courses, saved books & quizzes</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>
        </Card>

        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="outline"
          fullWidth
          icon={<Ionicons name="log-out-outline" size={18} color={Colors.danger} />}
          style={styles.signOutBtn}
        />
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
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  screenTitle: {
    ...Typography.h1,
    color: Colors.primary,
  },
  profileCard: {
    gap: Spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...Typography.h2,
    color: Colors.textInverse,
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  name: {
    ...Typography.h2,
    color: Colors.text,
  },
  email: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  bioSection: {
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceMuted,
    paddingTop: Spacing.md,
  },
  bioText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  editForm: {
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceMuted,
    paddingTop: Spacing.md,
  },
  editButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.md + 2,
  },
  statValue: {
    ...Typography.h2,
    color: Colors.primary,
  },
  statLabel: {
    ...Typography.label,
    color: Colors.textMuted,
  },
  menuCard: {
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
  },
  menuSubtitle: {
    ...Typography.label,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  menuDivider: {
    height: 1,
    backgroundColor: Colors.surfaceMuted,
    marginLeft: 72,
  },
  signOutBtn: {
    borderColor: '#FECACA',
  },
});
