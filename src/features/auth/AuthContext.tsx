import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  authenticateLocalUser,
  registerLocalUser,
  updateLocalUserProfile,
} from '@/db/userRepo';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getFirebaseAuth, getFirestoreDb, isFirebaseConfigured } from '@/lib/firebase';
import { syncUserProfileToFirestore } from '@/lib/firestoreSync';
import type { UserProfile } from '@/types/models';

const CACHED_USER_KEY = 'learnnow_cached_user_v1';
const HAS_ONBOARDED_KEY = 'learnnow_has_onboarded_v1';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  hasOnboarded: boolean;
  firebaseReady: boolean;
  authError: string | null;
  completeOnboarding: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  register: (displayName: string, email: string, password: string) => Promise<void>;
  continueOfflineDemo: (displayName?: string) => Promise<void>;
  updateUserProfile: (updates: {
    displayName: string;
    bio: string;
    goalMinutesPerDay: number;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyFirebaseError(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message;
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Incorrect email or password. Please try again.';
    }
    if (msg.includes('auth/user-not-found')) {
      return 'No account found with this email address.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password is too weak. Use at least 6 characters.';
    }
    if (msg.includes('auth/network-request-failed')) {
      return 'No internet connection. Connect to sign in, or continue offline.';
    }
    return msg.replace(/^Firebase:\s*/i, '');
  }
  return 'Authentication failed. Please try again.';
}

async function persistCachedUser(profile: UserProfile | null): Promise<void> {
  if (profile) {
    await AsyncStorage.setItem(CACHED_USER_KEY, JSON.stringify(profile));
  } else {
    await AsyncStorage.removeItem(CACHED_USER_KEY);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let unsubscribeFirebase: (() => void) | undefined;

    async function bootstrap() {
      try {
        const [cachedRaw, onboardedRaw] = await Promise.all([
          AsyncStorage.getItem(CACHED_USER_KEY),
          AsyncStorage.getItem(HAS_ONBOARDED_KEY),
        ]);

        if (!mounted) return;

        if (onboardedRaw === 'true') {
          setHasOnboarded(true);
        }

        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as UserProfile;
          if (parsed?.uid) {
            setUser(parsed);
          }
        }
      } catch {
        // Ignore corrupted cache cleanly
      }

      const auth = getFirebaseAuth();
      if (!auth) {
        if (mounted) {
          setIsLoading(false);
        }
        return;
      }

      unsubscribeFirebase = onAuthStateChanged(auth, async (fbUser) => {
        if (!mounted) return;
        if (fbUser) {
          const now = new Date().toISOString();
          let profile: UserProfile = {
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            displayName: fbUser.displayName ?? 'Learner',
            bio: 'Lifelong learner on LearnNow',
            goalMinutesPerDay: 30,
            isOfflineDemo: false,
            createdAt: fbUser.metadata.creationTime ?? now,
            updatedAt: now,
          };

          const db = getFirestoreDb();
          if (db) {
            try {
              const snap = await getDoc(doc(db, 'users', fbUser.uid));
              if (snap.exists()) {
                const data = snap.data();
                profile = {
                  ...profile,
                  displayName:
                    typeof data.displayName === 'string'
                      ? data.displayName
                      : profile.displayName,
                  bio: typeof data.bio === 'string' ? data.bio : profile.bio,
                  goalMinutesPerDay:
                    typeof data.goalMinutesPerDay === 'number'
                      ? data.goalMinutesPerDay
                      : profile.goalMinutesPerDay,
                  createdAt:
                    typeof data.createdAt === 'string'
                      ? data.createdAt
                      : profile.createdAt,
                  updatedAt:
                    typeof data.updatedAt === 'string'
                      ? data.updatedAt
                      : profile.updatedAt,
                };
              }
            } catch {
              // Offline: keep cached/auth-derived profile
            }
          }

          if (mounted) {
            setUser(profile);
            await persistCachedUser(profile);
            setIsLoading(false);
          }
        } else {
          // Preserve explicit offline demo session if active
          const cachedRaw = await AsyncStorage.getItem(CACHED_USER_KEY);
          if (cachedRaw) {
            try {
              const cached = JSON.parse(cachedRaw) as UserProfile;
              if (cached.isOfflineDemo) {
                if (mounted) {
                  setUser(cached);
                  setIsLoading(false);
                }
                return;
              }
            } catch {
              // fall through
            }
          }
          if (mounted) {
            setIsLoading(false);
          }
        }
      });
    }

    void bootstrap();

    return () => {
      mounted = false;
      unsubscribeFirebase?.();
    };
  }, []);

  const completeOnboarding = useCallback(async () => {
    setHasOnboarded(true);
    await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const auth = getFirebaseAuth();

    // When Firebase keys are not configured yet, authenticate against SQLite local_users
    // so register, login, logout, and re-login all work immediately.
    if (!auth) {
      try {
        const profile = await authenticateLocalUser(email, password);
        setUser(profile);
        setHasOnboarded(true);
        await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
        await persistCachedUser(profile);
        return;
      } catch (err) {
        const friendly = friendlyFirebaseError(err);
        setAuthError(friendly);
        throw new Error(friendly);
      }
    }

    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const now = new Date().toISOString();
      const profile: UserProfile = {
        uid: credential.user.uid,
        email: credential.user.email ?? email.trim(),
        displayName: credential.user.displayName ?? email.split('@')[0] ?? 'Learner',
        bio: 'Lifelong learner on LearnNow',
        goalMinutesPerDay: 30,
        isOfflineDemo: false,
        createdAt: credential.user.metadata.creationTime ?? now,
        updatedAt: now,
      };
      setUser(profile);
      setHasOnboarded(true);
      await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
      await persistCachedUser(profile);
    } catch (err) {
      const friendly = friendlyFirebaseError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, []);

  const register = useCallback(
    async (displayName: string, email: string, password: string) => {
      setAuthError(null);
      const auth = getFirebaseAuth();

      // When Firebase keys are not configured yet, persist accounts in SQLite local_users
      // so users can register, sign out, and sign back in cleanly right away.
      if (!auth) {
        try {
          const profile = await registerLocalUser(displayName, email, password);
          setUser(profile);
          setHasOnboarded(true);
          await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
          await persistCachedUser(profile);
          return;
        } catch (err) {
          const friendly = friendlyFirebaseError(err);
          setAuthError(friendly);
          throw new Error(friendly);
        }
      }

      try {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await firebaseUpdateProfile(credential.user, { displayName: displayName.trim() });

        const now = new Date().toISOString();
        const profile: UserProfile = {
          uid: credential.user.uid,
          email: credential.user.email ?? email.trim(),
          displayName: displayName.trim(),
          bio: 'Focused learner building new skills every day.',
          goalMinutesPerDay: 30,
          isOfflineDemo: false,
          createdAt: now,
          updatedAt: now,
        };

        try {
          await syncUserProfileToFirestore(profile);
        } catch {
          // Will sync later if rules or network block temporarily
        }

        setUser(profile);
        setHasOnboarded(true);
        await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
        await persistCachedUser(profile);
      } catch (err) {
        const friendly = friendlyFirebaseError(err);
        setAuthError(friendly);
        throw new Error(friendly);
      }
    },
    []
  );

  const continueOfflineDemo = useCallback(async (displayName = 'Student Learner') => {
    setAuthError(null);
    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid: 'offline-local-student',
      email: 'offline@learnnow.local',
      displayName: displayName.trim() || 'Student Learner',
      bio: 'Studying locally with SQLite offline storage.',
      goalMinutesPerDay: 30,
      isOfflineDemo: true,
      createdAt: now,
      updatedAt: now,
    };
    setUser(profile);
    setHasOnboarded(true);
    await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
    await persistCachedUser(profile);
  }, []);

  const updateUserProfile = useCallback(
    async (updates: {
      displayName: string;
      bio: string;
      goalMinutesPerDay: number;
    }) => {
      if (!user) return;
      const updated: UserProfile = {
        ...user,
        displayName: updates.displayName.trim(),
        bio: updates.bio.trim(),
        goalMinutesPerDay: updates.goalMinutesPerDay,
        updatedAt: new Date().toISOString(),
      };

      const auth = getFirebaseAuth();
      if (auth?.currentUser && !user.isOfflineDemo) {
        try {
          await firebaseUpdateProfile(auth.currentUser, {
            displayName: updated.displayName,
          });
          await syncUserProfileToFirestore(updated);
        } catch {
          // Persist locally even if offline
        }
      } else if (user.uid.startsWith('offline-user-')) {
        try {
          await updateLocalUserProfile(user.uid, updates);
        } catch {
          // Persist in AsyncStorage cache below
        }
      }

      setUser(updated);
      await persistCachedUser(updated);
    },
    [user]
  );

  const signOut = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (auth?.currentUser) {
      try {
        await firebaseSignOut(auth);
      } catch {
        // Proceed with clearing local session
      }
    }
    setUser(null);
    await persistCachedUser(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      hasOnboarded,
      firebaseReady: isFirebaseConfigured,
      authError,
      completeOnboarding,
      signIn,
      register,
      continueOfflineDemo,
      updateUserProfile,
      signOut,
      clearAuthError,
    }),
    [
      user,
      isLoading,
      hasOnboarded,
      authError,
      completeOnboarding,
      signIn,
      register,
      continueOfflineDemo,
      updateUserProfile,
      signOut,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
