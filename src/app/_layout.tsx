import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDatabase } from '@/db/database';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { syncLearningData } from '@/lib/firestoreSync';
import { queryClient } from '@/lib/queryClient';
import { Colors } from '@/theme';

function AppSyncBridge() {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    void getDatabase();
  }, []);

  useEffect(() => {
    if (!user || user.isOfflineDemo || !isOnline) {
      return;
    }

    syncLearningData(user.uid)
      .then((res) => {
        if (
          res.pushedEnrollments > 0 ||
          res.pushedProgress > 0 ||
          res.pulledEnrollments > 0 ||
          res.pulledProgress > 0
        ) {
          void queryClient.invalidateQueries({ queryKey: ['enrolled-courses', user.uid] });
          void queryClient.invalidateQueries({ queryKey: ['learning-stats', user.uid] });
        }
      })
      .catch(() => {
        // Offline / Firestore rule mismatch handled gracefully without crashing
      });
  }, [user, isOnline]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppSyncBridge />
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="courses/index"
              options={{ headerShown: true, title: 'Course Catalog' }}
            />
            <Stack.Screen
              name="courses/[id]/index"
              options={{ headerShown: true, title: 'Course Details' }}
            />
            <Stack.Screen
              name="courses/[id]/lessons"
              options={{ headerShown: true, title: 'Course Lessons' }}
            />
            <Stack.Screen
              name="courses/[id]/quiz"
              options={{ headerShown: true, title: 'Course Quiz' }}
            />
            <Stack.Screen
              name="profile/index"
              options={{ headerShown: true, title: 'Profile' }}
            />
            <Stack.Screen
              name="profile/settings"
              options={{ headerShown: true, title: 'Settings' }}
            />
            <Stack.Screen
              name="profile/reminders"
              options={{ headerShown: true, title: 'Study Reminders' }}
            />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
