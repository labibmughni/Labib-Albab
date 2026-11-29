import type {Activity, RoutePoint, UserProfile, VisibilityType} from '../types/activity';

const ACTIVITIES_KEY = 'paceup_activities_v1';
const PROFILE_KEY = 'paceup_profile_v1';
const CURRENT_SCHEMA_VERSION = 1;

export type StorageWriteResult =
  | {ok: true}
  | {ok: false; error: string};

function getDefaultProfile(): UserProfile {
  return {
    id: 'local-user',
    name: 'Atlet PACEUP',
    username: 'paceup_athlete',
    weeklyGoalKm: 15,
    defaultVisibility: 'private',
    joinedAt: new Date().toISOString(),
    onboarded: false,
  };
}

function normalizeVisibility(value: unknown): VisibilityType {
  if (value === 'private' || value === 'followers' || value === 'public') {
    return value;
  }
  return 'private';
}

function normalizeRoutePoint(raw: unknown): RoutePoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const pt = raw as Record<string, unknown>;
  const latitude = Number(pt.latitude);
  const longitude = Number(pt.longitude);
  const timestamp = Number(pt.timestamp);
  const accuracy = Number(pt.accuracy);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(timestamp)
  ) {
    return null;
  }

  return {
    latitude,
    longitude,
    timestamp,
    accuracy: Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 20,
  };
}

function normalizeActivity(raw: unknown): Activity | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id) return null;

  const sportType =
    item.sportType === 'running' ||
    item.sportType === 'walking' ||
    item.sportType === 'cycling'
      ? item.sportType
      : 'running';

  const routePoints = Array.isArray(item.routePoints)
    ? item.routePoints
        .map(normalizeRoutePoint)
        .filter((pt): pt is RoutePoint => pt !== null)
    : [];

  const syncStatus =
    item.syncStatus === 'pending_sync' ||
    item.syncStatus === 'synced' ||
    item.syncStatus === 'local_only'
      ? item.syncStatus
      : 'local_only';

  return {
    id: item.id,
    userId: typeof item.userId === 'string' ? item.userId : 'local-user',
    sportType,
    title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Aktivitas PACEUP',
    distanceMeters: Number.isFinite(Number(item.distanceMeters))
      ? Math.max(0, Number(item.distanceMeters))
      : 0,
    durationSeconds: Number.isFinite(Number(item.durationSeconds))
      ? Math.max(0, Math.floor(Number(item.durationSeconds)))
      : 0,
    averagePaceSecondsPerKm:
      item.averagePaceSecondsPerKm !== null &&
      Number.isFinite(Number(item.averagePaceSecondsPerKm))
        ? Number(item.averagePaceSecondsPerKm)
        : null,
    averageSpeedKmh:
      item.averageSpeedKmh !== null &&
      Number.isFinite(Number(item.averageSpeedKmh))
        ? Number(item.averageSpeedKmh)
        : null,
    startedAt:
      typeof item.startedAt === 'string' ? item.startedAt : new Date().toISOString(),
    finishedAt:
      typeof item.finishedAt === 'string' ? item.finishedAt : new Date().toISOString(),
    createdAt:
      typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    visibility: normalizeVisibility(item.visibility),
    routePoints,
    syncStatus,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

export function loadActivities(): Activity[] {
  try {
    const raw = window.localStorage.getItem(ACTIVITIES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeActivity)
      .filter((item): item is Activity => item !== null)
      .sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
      );
  } catch {
    return [];
  }
}

export function saveActivities(activities: Activity[]): StorageWriteResult {
  try {
    window.localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(activities));
    return {ok: true};
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Penyimpanan browser penuh. Hapus beberapa aktivitas lama untuk menyimpan aktivitas baru.'
        : 'Gagal menyimpan aktivitas ke penyimpanan lokal browser.',
    };
  }
}

export function loadProfile(): UserProfile {
  const fallback = getDefaultProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      id: typeof parsed.id === 'string' && parsed.id ? parsed.id : fallback.id,
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : fallback.name,
      username:
        typeof parsed.username === 'string' && parsed.username.trim()
          ? parsed.username.trim()
          : fallback.username,
      weeklyGoalKm:
        Number.isFinite(Number(parsed.weeklyGoalKm)) &&
        Number(parsed.weeklyGoalKm) >= 1
          ? Math.min(500, Number(parsed.weeklyGoalKm))
          : fallback.weeklyGoalKm,
      defaultVisibility: normalizeVisibility(parsed.defaultVisibility),
      joinedAt:
        typeof parsed.joinedAt === 'string' && parsed.joinedAt
          ? parsed.joinedAt
          : fallback.joinedAt,
      onboarded: Boolean(parsed.onboarded),
    };
  } catch {
    return fallback;
  }
}

export function saveProfile(profile: UserProfile): StorageWriteResult {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return {ok: true};
  } catch {
    return {
      ok: false,
      error: 'Gagal menyimpan pengaturan profil ke penyimpanan lokal.',
    };
  }
}

export function clearAllLocalData(): StorageWriteResult {
  try {
    window.localStorage.removeItem(ACTIVITIES_KEY);
    window.localStorage.removeItem(PROFILE_KEY);
    return {ok: true};
  } catch {
    return {
      ok: false,
      error: 'Gagal menghapus data lokal browser.',
    };
  }
}

export function createActivityId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `act_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
