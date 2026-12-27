import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { extractFieldErrors, loginSchema } from '@/features/auth/validation';
import { Colors, Radii, Spacing, Typography } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const { signIn, continueOfflineDemo, firebaseReady, authError, clearAuthError } =
    useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    clearAuthError();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await signIn(parsed.data.email, parsed.data.password);
      router.replace('/(tabs)/home');
    } catch {
      // authError displays friendly feedback
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfflineDemo = async () => {
    clearAuthError();
    setSubmitting(true);
    try {
      await continueOfflineDemo();
      router.replace('/(tabs)/home');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color={Colors.primary} />
          </Pressable>

          <View style={styles.header}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Sign in to sync your courses, lessons, and progress across devices.
            </Text>
          </View>

          {!firebaseReady ? (
            <View style={styles.infoBox}>
              <Ionicons name="checkmark-circle-outline" size={20} color={Colors.info} />
              <Text style={styles.infoText}>
                Local account mode is active (SQLite). Add Firebase keys in{' '}
                <Text style={styles.bold}>.env</Text> anytime to enable cloud sync.
              </Text>
            </View>
          ) : null}

          {authError ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={20} color={Colors.danger} />
              <Text style={styles.errorBoxText}>{authError}</Text>
            </View>
          ) : null}

          <Card style={styles.formCard}>
            <Input
              label="Email address"
              placeholder="student@university.edu"
              leftIcon="mail-outline"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={fieldErrors.email}
            />

            <Input
              label="Password"
              placeholder="Enter your password"
              leftIcon="lock-closed-outline"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              isPassword
              autoComplete="password"
              error={fieldErrors.password}
            />

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={submitting}
              variant="primary"
              size="lg"
              fullWidth
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <Button
              title="Continue in Offline Mode"
              onPress={handleOfflineDemo}
              variant="outline"
              size="md"
              fullWidth
              icon={<Ionicons name="cloud-offline-outline" size={18} color={Colors.primary} />}
            />
          </Card>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to LearnNow? </Text>
            <Link href="/register" style={styles.footerLink}>
              Create an account
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    gap: Spacing.xs,
  },
  title: {
    ...Typography.h1,
    color: Colors.primary,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  infoBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.infoSoft,
    borderColor: '#BAE6FD',
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  infoText: {
    ...Typography.caption,
    color: '#0C4A6E',
    flex: 1,
  },
  bold: {
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerSoft,
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  errorBoxText: {
    ...Typography.caption,
    color: '#991B1B',
    flex: 1,
  },
  formCard: {
    gap: Spacing.lg,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    ...Typography.label,
    color: Colors.textMuted,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  footerText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  footerLink: {
    ...Typography.bodySemibold,
    color: Colors.secondary,
  },
});
