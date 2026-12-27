import { Button } from '@/components/Button';
import { LoadingState } from '@/components/StateViews';
import { useAuth } from '@/features/auth/AuthContext';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const HIGHLIGHTS = [
  {
    icon: 'library-outline' as const,
    color: Colors.secondary,
    bg: Colors.secondarySoft,
    title: 'Curated University Courses',
    desc: 'Structured modules across CS, Math, Design, Business, and Science.',
  },
  {
    icon: 'cloud-offline-outline' as const,
    color: Colors.accent,
    bg: Colors.accentSoft,
    title: 'Study Anytime Offline',
    desc: 'Lessons, quizzes, and saved textbooks live locally in SQLite.',
  },
  {
    icon: 'notifications-outline' as const,
    color: Colors.success,
    bg: Colors.successSoft,
    title: 'Smart Study Reminders',
    desc: 'Build daily momentum with customizable local notifications.',
  },
];

export default function WelcomeScreen() {
  const { user, isLoading, continueOfflineDemo } = useAuth();
  const [startingOffline, setStartingOffline] = useState(false);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingState message="Preparing LearnNow..." />
      </SafeAreaView>
    );
  }

  if (user) {
    return <Redirect href="/(tabs)/home" />;
  }

  const handleContinueOffline = async () => {
    setStartingOffline(true);
    try {
      await continueOfflineDemo();
      router.replace('/(tabs)/home');
    } finally {
      setStartingOffline(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Ionicons name="school" size={28} color={Colors.textInverse} />
            </View>
            <Text style={styles.brandName}>LearnNow</Text>
          </View>

          <Text style={styles.heroTitle}>
            Master new skills,{'\n'}even offline.
          </Text>
          <Text style={styles.heroSubtitle}>
            Discover structured courses, practice with instant quizzes, save reference
            textbooks, and track your academic progress in one focused workspace.
          </Text>
        </View>

        <View style={styles.highlightList}>
          {HIGHLIGHTS.map((item) => (
            <View key={item.title} style={styles.highlightRow}>
              <View style={[styles.highlightIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={styles.highlightText}>
                <Text style={styles.highlightTitle}>{item.title}</Text>
                <Text style={styles.highlightDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.ctaGroup}>
          <Button
            title="Create Student Account"
            onPress={() => router.push('/register')}
            variant="secondary"
            size="lg"
            fullWidth
            icon={<Ionicons name="person-add-outline" size={18} color={Colors.textInverse} />}
          />
          <Button
            title="Sign In"
            onPress={() => router.push('/login')}
            variant="outline"
            size="lg"
            fullWidth
          />
          <Button
            title="Continue in Offline Mode"
            onPress={handleContinueOffline}
            variant="ghost"
            size="md"
            loading={startingOffline}
            fullWidth
            icon={<Ionicons name="flash-outline" size={16} color={Colors.secondary} />}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: Spacing.xl,
    justifyContent: 'space-between',
    gap: Spacing.xxl,
  },
  heroCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.xxl,
    padding: Spacing.xxl,
    gap: Spacing.lg,
    ...Shadows.elevated,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    ...Typography.h2,
    color: Colors.textInverse,
    letterSpacing: -0.2,
  },
  heroTitle: {
    ...Typography.hero,
    color: Colors.textInverse,
  },
  heroSubtitle: {
    ...Typography.body,
    color: '#CBD5E1',
  },
  highlightList: {
    gap: Spacing.md,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  highlightIcon: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    ...Typography.bodySemibold,
    color: Colors.text,
  },
  highlightDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  ctaGroup: {
    gap: Spacing.sm + 2,
    paddingBottom: Spacing.sm,
  },
});
