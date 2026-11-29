import type {User as FirebaseUser} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {db} from '../firebase';
import type {
  Activity,
  RoutePoint,
  SportType,
  UserProfile,
  VisibilityType,
} from '../types/activity';
import {OperationType, handleFirestoreError} from './firestoreError';

const MAX_ROUTE_POINTS_FIRESTORE = 1500;

export function sanitizeName(raw: string): string {
  const trimmed = raw.trim().slice(0, 60);
  return trimmed.length > 0 ? trimmed : 'Atlet PACEUP';
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 30);
  if (cleaned.length >= 3) return cleaned;
  return `${cleaned || 'paceup'}_user`.slice(0, 30);
}

export function sanitizePhotoUrl(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().slice(0, 500);
}

export function sanitizeActivityTitle(raw: string): string {
  const trimmed = raw.trim().slice(0, 80);
  return trimmed.length > 0 ? trimmed : 'Aktivitas PACEUP';
}

export function sanitizeWeeklyGoalKm(raw: number): number {
  if (!Number.isFinite(raw)) return 15;
  return Math.min(500, Math.max(1, Math.round(raw)));
}

export function sanitizeSafeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `act_${Date.now()}`;
}

export function downsampleRoutePoints(points: readonly RoutePoint[]): RoutePoint[] {
  const valid = points
    .filter(
      (pt) =>
        Number.isFinite(pt.latitude) &&
        pt.latitude >= -90 &&
        pt.latitude <= 90 &&
        Number.isFinite(pt.longitude) &&
        pt.longitude >= -180 &&
        pt.longitude <= 180 &&
        Number.isFinite(pt.timestamp) &&
        pt.timestamp > 0 &&
        Number.isFinite(pt.accuracy) &&
        pt.accuracy > 0,
    )
    .map((pt) => ({
      latitude: Number(pt.latitude),
      longitude: Number(pt.longitude),
      timestamp: Number(pt.timestamp),
      accuracy: Number(pt.accuracy),
    }));

  if (valid.length <= MAX_ROUTE_POINTS_FIRESTORE) {
    return valid;
  }

  const step = (valid.length - 1) / (MAX_ROUTE_POINTS_FIRESTORE - 1);
  const sampled: RoutePoint[] = [];
  for (let i = 0; i < MAX_ROUTE_POINTS_FIRESTORE; i++) {
    sampled.push(valid[Math.round(i * step)]);
  }
  return sampled;
}

function normalizeVisibility(v: unknown): VisibilityType {
  if (v === 'private' || v === 'followers' || v === 'public') return v;
  return 'private';
}

function normalizeSport(s: unknown): SportType {
  if (s === 'running' || s === 'walking' || s === 'cycling') return s;
  return 'running';
}

function toIsoString(value: unknown, fallbackIso: string): string {
  if (typeof value === 'string' && value.length >= 10) {
    return value.slice(0, 40);
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as {toDate: () => Date}).toDate === 'function'
  ) {
    return (value as {toDate: () => Date}).toDate().toISOString();
  }
  return fallbackIso;
}

export async function ensureUserDocuments(
  firebaseUser: FirebaseUser,
  seedProfile: UserProfile,
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const userDocPath = `users/${uid}`;
  const privateDocPath = `users/${uid}/private/account`;

  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'account');

  let existingUserSnap;
  try {
    existingUserSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userDocPath);
  }

  const nowIso = new Date().toISOString();
  let resolvedProfile: UserProfile;

  if (!existingUserSnap.exists()) {
    const initialName = sanitizeName(
      firebaseUser.displayName || seedProfile.name || 'Atlet PACEUP',
    );
    const initialUsername = sanitizeUsername(
      firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        seedProfile.username,
    );
    const initialPhoto = sanitizePhotoUrl(firebaseUser.photoURL);
    const initialGoal = sanitizeWeeklyGoalKm(seedProfile.weeklyGoalKm);
    const initialVis = normalizeVisibility(seedProfile.defaultVisibility);
    const joinedAt = (seedProfile.joinedAt || nowIso).slice(0, 40);

    try {
      await setDoc(userRef, {
        uid,
        name: initialName,
        username: initialUsername,
        photoURL: initialPhoto,
        weeklyGoalKm: initialGoal,
        defaultVisibility: initialVis,
        joinedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userDocPath);
    }

    resolvedProfile = {
      id: uid,
      name: initialName,
      username: initialUsername,
      email: firebaseUser.email ?? undefined,
      photoURL: initialPhoto,
      weeklyGoalKm: initialGoal,
      defaultVisibility: initialVis,
      joinedAt,
      onboarded: true,
    };
  } else {
    const data = existingUserSnap.data();
    resolvedProfile = {
      id: uid,
      name: sanitizeName(String(data.name ?? firebaseUser.displayName ?? 'Atlet PACEUP')),
      username: sanitizeUsername(String(data.username ?? 'paceup_user')),
      email: firebaseUser.email ?? undefined,
      photoURL: sanitizePhotoUrl(
        typeof data.photoURL === 'string' ? data.photoURL : firebaseUser.photoURL,
      ),
      weeklyGoalKm: sanitizeWeeklyGoalKm(Number(data.weeklyGoalKm ?? 15)),
      defaultVisibility: normalizeVisibility(data.defaultVisibility),
      joinedAt: toIsoString(data.joinedAt, nowIso),
      onboarded: true,
    };
  }

  if (firebaseUser.email) {
    let existingPrivateSnap;
    try {
      existingPrivateSnap = await getDoc(privateRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, privateDocPath);
    }

    const safeEmail = firebaseUser.email.trim().slice(0, 160);
    if (!existingPrivateSnap.exists()) {
      try {
        await setDoc(privateRef, {
          uid,
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, privateDocPath);
      }
    } else if (existingPrivateSnap.data()?.email !== safeEmail) {
      try {
        await updateDoc(privateRef, {
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, privateDocPath);
      }
    }
  }

  return resolvedProfile;
}

export function subscribeToUserProfile(
  uid: string,
  email: string | undefined,
  onProfile: (profile: UserProfile) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const userDocPath = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      onProfile({
        id: uid,
        name: sanitizeName(String(data.name ?? 'Atlet PACEUP')),
        username: sanitizeUsername(String(data.username ?? 'paceup_user')),
        email,
        photoURL: sanitizePhotoUrl(
          typeof data.photoURL === 'string' ? data.photoURL : '',
        ),
        weeklyGoalKm: sanitizeWeeklyGoalKm(Number(data.weeklyGoalKm ?? 15)),
        defaultVisibility: normalizeVisibility(data.defaultVisibility),
        joinedAt: toIsoString(data.joinedAt, new Date().toISOString()),
        onboarded: true,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userDocPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToUserActivities(
  uid: string,
  onActivities: (activities: Activity[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'activities';
  const q = query(collection(db, path), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Activity[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const fallbackIso = new Date().toISOString();
        const routePoints: RoutePoint[] = Array.isArray(d.routePoints)
          ? downsampleRoutePoints(d.routePoints as RoutePoint[])
          : [];
        return {
          id: docSnap.id,
          userId: uid,
          sportType: normalizeSport(d.sportType),
          title: sanitizeActivityTitle(String(d.title ?? 'Aktivitas PACEUP')),
          distanceMeters: Number.isFinite(Number(d.distanceMeters))
            ? Math.max(0, Number(d.distanceMeters))
            : 0,
          durationSeconds: Number.isFinite(Number(d.durationSeconds))
            ? Math.max(0, Math.floor(Number(d.durationSeconds)))
            : 0,
          averagePaceSecondsPerKm:
            d.averagePaceSecondsPerKm !== null &&
            Number.isFinite(Number(d.averagePaceSecondsPerKm))
              ? Number(d.averagePaceSecondsPerKm)
              : null,
          averageSpeedKmh:
            d.averageSpeedKmh !== null &&
            Number.isFinite(Number(d.averageSpeedKmh))
              ? Number(d.averageSpeedKmh)
              : null,
          startedAt: toIsoString(d.startedAt, fallbackIso),
          finishedAt: toIsoString(d.finishedAt, fallbackIso),
          createdAt: toIsoString(d.createdAt, fallbackIso),
          visibility: normalizeVisibility(d.visibility),
          routePoints,
          syncStatus: 'synced',
          schemaVersion: 1,
        };
      });

      items.sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
      );
      onActivities(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateUserProfileInFirestore(
  uid: string,
  profile: UserProfile,
): Promise<void> {
  const userDocPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: sanitizeName(profile.name),
      username: sanitizeUsername(profile.username),
      photoURL: sanitizePhotoUrl(profile.photoURL),
      weeklyGoalKm: sanitizeWeeklyGoalKm(profile.weeklyGoalKm),
      defaultVisibility: normalizeVisibility(profile.defaultVisibility),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userDocPath);
  }
}

export async function createActivityInFirestore(
  uid: string,
  activity: Activity,
): Promise<string> {
  const safeId = sanitizeSafeDocId(activity.id);
  const path = `activities/${safeId}`;
  const clampedDistance = Math.min(
    500000,
    Math.max(0, Number(activity.distanceMeters) || 0),
  );
  const clampedDuration = Math.min(
    172800,
    Math.max(0, Math.floor(Number(activity.durationSeconds) || 0)),
  );

  const avgPace =
    activity.averagePaceSecondsPerKm !== null &&
    Number.isFinite(activity.averagePaceSecondsPerKm)
      ? Math.min(3600, Math.max(0, Math.round(activity.averagePaceSecondsPerKm)))
      : null;

  const avgSpeed =
    activity.averageSpeedKmh !== null &&
    Number.isFinite(activity.averageSpeedKmh)
      ? Math.min(150, Math.max(0, Number(activity.averageSpeedKmh.toFixed(1))))
      : null;

  try {
    await setDoc(doc(db, 'activities', safeId), {
      userId: uid,
      sportType: normalizeSport(activity.sportType),
      title: sanitizeActivityTitle(activity.title),
      distanceMeters: clampedDistance,
      durationSeconds: clampedDuration,
      averagePaceSecondsPerKm: avgPace,
      averageSpeedKmh: avgSpeed,
      startedAt: (activity.startedAt || new Date().toISOString()).slice(0, 40),
      finishedAt: (activity.finishedAt || new Date().toISOString()).slice(0, 40),
      visibility: normalizeVisibility(activity.visibility),
      routePoints: downsampleRoutePoints(activity.routePoints),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateActivityVisibilityInFirestore(
  activityId: string,
  visibility: VisibilityType,
): Promise<void> {
  const safeId = sanitizeSafeDocId(activityId);
  const path = `activities/${safeId}`;
  try {
    await updateDoc(doc(db, 'activities', safeId), {
      visibility: normalizeVisibility(visibility),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteActivityInFirestore(
  activityId: string,
): Promise<void> {
  const safeId = sanitizeSafeDocId(activityId);
  const path = `activities/${safeId}`;
  try {
    await deleteDoc(doc(db, 'activities', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserCloudData(
  uid: string,
  activityIds: string[],
): Promise<void> {
  for (const id of activityIds) {
    await deleteActivityInFirestore(id);
  }

  const privatePath = `users/${uid}/private/account`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'private', 'account'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, privatePath);
  }

  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}
