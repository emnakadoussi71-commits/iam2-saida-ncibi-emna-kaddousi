import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  getUnsyncedEnrollments,
  getUnsyncedProgress,
  markEnrollmentSynced,
  markProgressSynced,
  upsertRemoteEnrollment,
  upsertRemoteProgress,
} from '@/db/learningRepo';
import type { EnrolledCourse, LearningProgress, UserProfile } from '@/types/models';
import { getFirestoreDb } from './firebase';

export async function syncUserProfileToFirestore(profile: UserProfile): Promise<void> {
  const db = getFirestoreDb();
  if (!db || profile.isOfflineDemo) {
    return;
  }

  await setDoc(
    doc(db, 'users', profile.uid),
    {
      uid: profile.uid,
      email: profile.email,
      displayName: profile.displayName,
      bio: profile.bio,
      goalMinutesPerDay: profile.goalMinutesPerDay,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    },
    { merge: true }
  );
}

export interface SyncResult {
  pushedEnrollments: number;
  pushedProgress: number;
  pulledEnrollments: number;
  pulledProgress: number;
}

/**
 * Bidirectional sync between local SQLite and Cloud Firestore for a signed-in
 * Firebase user. Offline demo users remain strictly local.
 */
export async function syncLearningData(userId: string): Promise<SyncResult> {
  const db = getFirestoreDb();
  if (!db || userId.startsWith('offline-')) {
    return {
      pushedEnrollments: 0,
      pushedProgress: 0,
      pulledEnrollments: 0,
      pulledProgress: 0,
    };
  }

  let pushedEnrollments = 0;
  let pushedProgress = 0;
  let pulledEnrollments = 0;
  let pulledProgress = 0;

  // 1. Push dirty local enrollments
  const unsyncedEnrollments = await getUnsyncedEnrollments(userId);
  for (const enrollment of unsyncedEnrollments) {
    await setDoc(
      doc(db, 'enrollments', enrollment.id),
      {
        userId: enrollment.userId,
        courseId: enrollment.courseId,
        enrolledAt: enrollment.enrolledAt,
        lastLessonId: enrollment.lastLessonId,
        progress: enrollment.progress,
        updatedAt: enrollment.updatedAt,
      },
      { merge: true }
    );
    await markEnrollmentSynced(enrollment.id);
    pushedEnrollments += 1;
  }

  // 2. Push dirty local lesson progress
  const unsyncedProgress = await getUnsyncedProgress(userId);
  for (const entry of unsyncedProgress) {
    await setDoc(
      doc(db, 'learning_progress', entry.id),
      {
        userId: entry.userId,
        courseId: entry.courseId,
        lessonId: entry.lessonId,
        completed: entry.completed,
        completedAt: entry.completedAt,
        updatedAt: entry.updatedAt,
      },
      { merge: true }
    );
    await markProgressSynced(entry.id);
    pushedProgress += 1;
  }

  // 3. Pull remote enrollments owned by this user
  const enrollmentsSnap = await getDocs(
    query(collection(db, 'enrollments'), where('userId', '==', userId))
  );
  for (const snap of enrollmentsSnap.docs) {
    const data = snap.data();
    if (
      typeof data.courseId === 'string' &&
      typeof data.enrolledAt === 'string' &&
      typeof data.progress === 'number' &&
      typeof data.updatedAt === 'string'
    ) {
      const remote: EnrolledCourse = {
        id: snap.id,
        userId,
        courseId: data.courseId,
        enrolledAt: data.enrolledAt,
        lastLessonId: typeof data.lastLessonId === 'string' ? data.lastLessonId : null,
        progress: data.progress,
        updatedAt: data.updatedAt,
        synced: true,
      };
      await upsertRemoteEnrollment(remote);
      pulledEnrollments += 1;
    }
  }

  // 4. Pull remote lesson progress owned by this user
  const progressSnap = await getDocs(
    query(collection(db, 'learning_progress'), where('userId', '==', userId))
  );
  for (const snap of progressSnap.docs) {
    const data = snap.data();
    if (
      typeof data.courseId === 'string' &&
      typeof data.lessonId === 'string' &&
      typeof data.completed === 'boolean' &&
      typeof data.updatedAt === 'string'
    ) {
      const remote: LearningProgress = {
        id: snap.id,
        userId,
        courseId: data.courseId,
        lessonId: data.lessonId,
        completed: data.completed,
        completedAt: typeof data.completedAt === 'string' ? data.completedAt : null,
        updatedAt: data.updatedAt,
        synced: true,
      };
      await upsertRemoteProgress(remote);
      pulledProgress += 1;
    }
  }

  return {
    pushedEnrollments,
    pushedProgress,
    pulledEnrollments,
    pulledProgress,
  };
}
