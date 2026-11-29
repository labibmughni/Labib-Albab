export type SportType = 'running' | 'walking' | 'cycling';

export type VisibilityType = 'private' | 'followers' | 'public';

export type NavTab = 'home' | 'map' | 'record' | 'groups' | 'you';

export type SyncStatus = 'local_only' | 'pending_sync' | 'synced';

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  accuracy: number;
}

export interface Activity {
  id: string;
  userId: string;
  sportType: SportType;
  title: string;
  distanceMeters: number;
  durationSeconds: number;
  averagePaceSecondsPerKm: number | null;
  averageSpeedKmh: number | null;
  startedAt: string;
  finishedAt: string;
  createdAt: string;
  visibility: VisibilityType;
  routePoints: RoutePoint[];
  syncStatus: SyncStatus;
  schemaVersion: number;
}

export interface ActivityDraft {
  sportType: SportType;
  title: string;
  distanceMeters: number;
  durationSeconds: number;
  averagePaceSecondsPerKm: number | null;
  averageSpeedKmh: number | null;
  startedAt: string;
  finishedAt: string;
  routePoints: RoutePoint[];
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email?: string;
  photoURL?: string;
  weeklyGoalKm: number;
  defaultVisibility: VisibilityType;
  joinedAt: string;
  onboarded: boolean;
}

export type TrackerStatus = 'idle' | 'recording' | 'paused';

export type GpsSignalStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'weak'
  | 'signal_lost'
  | 'denied'
  | 'unsupported';
