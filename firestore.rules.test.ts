/**
 * Security Rule Verification Specification & Dirty Dozen Payload Suite for PACEUP.
 * Run against Firebase Firestore Emulator when @firebase/rules-unit-testing is configured.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Activity Create',
    targetPath: 'activities/act_spoof_1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      userId: 'victim_uid',
      sportType: 'running',
      title: 'Lari Pagi',
      distanceMeters: 1200,
      durationSeconds: 360,
      averagePaceSecondsPerKm: 300,
      averageSpeedKmh: 12.0,
      startedAt: '2026-11-29T06:00:00.000Z',
      finishedAt: '2026-11-29T06:06:00.000Z',
      visibility: 'private',
      routePoints: [],
    },
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile Create',
    targetPath: 'users/user_a',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      uid: 'user_a',
      name: 'User A',
      username: 'user_a',
      photoURL: '',
      weeklyGoalKm: 20,
      defaultVisibility: 'private',
      joinedAt: '2026-11-29T06:00:00.000Z',
      isAdmin: true,
    },
  },
  {
    id: 3,
    name: 'Cross-User PII Read Attempt',
    targetPath: 'users/user_a/private/account',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unfiltered Blanket List Query on Activities',
    targetPath: 'activities',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery on Activity Create',
    targetPath: 'activities/act_time_forge',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      userId: 'user_a',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
  },
  {
    id: 6,
    name: 'Immutable userId Modification on Activity Update',
    targetPath: 'activities/act_owner_a',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      userId: 'user_b',
    },
  },
  {
    id: 7,
    name: 'Document ID Poisoning (>128 chars)',
    targetPath: `activities/${'a'.repeat(160)}`,
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unverified Email Write Bypass',
    targetPath: 'users/unverified_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning on Update (boolean title)',
    targetPath: 'activities/act_owner_a',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      title: true,
    },
  },
  {
    id: 10,
    name: 'Unbounded Route Array Exhaustion (>1500 points)',
    targetPath: 'activities/act_big_array',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid Sport Enum Injection',
    targetPath: 'activities/act_bad_sport',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      sportType: 'flying',
    },
  },
  {
    id: 12,
    name: 'Cross-User Activity Delete',
    targetPath: 'activities/act_owner_a',
    operation: 'delete',
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
