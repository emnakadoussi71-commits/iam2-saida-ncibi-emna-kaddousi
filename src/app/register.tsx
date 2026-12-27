import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { extractFieldErrors, registerSchema } from '@/features/auth/validation';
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

export default function RegisterScreen() {
  const { register, continueOfflineDemo, firebaseReady, authError, clearAuthError } =
    useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    clearAuthError();
    const parsed = registerSchema.safeParse({
      displayName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await register(parsed.data.displayName, parsed.data.email, parsed.data.password);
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
      await continueOfflineDemo(displayName.trim() || 'Student Learner');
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
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Start tracking courses, quizzes, and study streaks with LearnNow.
            </Text>
          </View>

          {!firebaseReady ? (
            <View style={styles.infoBox}>
              <Ionicons name="checkmark-circle-outline" size={20} color={Colors.info} />
              <Text style={styles.infoText}>
                Accounts are stored locally in SQLite right now so you can register and
                sign in immediately. Add <Text style={styles.bold}>.env</Text> Firebase
                keys anytime to switch to cloud auth.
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
              label="Full name"
              placeholder="Amira Ben Salem"
              leftIcon="person-outline"
              value={displayName}
              onChangeText={(text) => {
                setDisplayName(text);
                if (fieldErrors.displayName) {
                  setFieldErrors((prev) => ({ ...prev, displayName: '' }));
                }
              }}
              error={fieldErrors.displayName}
            />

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
              placeholder="Minimum 6 characters"
              leftIcon="lock-closed-outline"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              isPassword
              error={fieldErrors.password}
            />

            <Input
              label="Confirm password"
              placeholder="Re-enter your password"
              leftIcon="shield-checkmark-outline"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              isPassword
              error={fieldErrors.confirmPassword}
            />

            <Button
              title="Create Account"
              onPress={handleRegister}
              loading={submitting}
              variant="secondary"
              size="lg"
              fullWidth
            />

            <Button
              title="Start with Offline Profile"
              onPress={handleOfflineDemo}
              variant="ghost"
              size="sm"
              fullWidth
            />
          </Card>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/login" style={styles.footerLink}>
              Sign in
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
  bold: { fontWeight: '700' },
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
    gap: Spacing.md + 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.xs,
    paddingBottom: Spacing.lg,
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
