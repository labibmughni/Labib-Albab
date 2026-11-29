# PACEUP Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Identity Gate**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: User email is isolated in `/users/{userId}/private/account` and readable/writable strictly by `userId == request.auth.uid`. Public/general profile fields in `/users/{userId}` exclude `email` and are strictly owner-scoped.
4. **Activity Ownership & Coordinate Privacy**: Every `/activities/{activityId}` document must have `userId == request.auth.uid`. Reading (`get` and `list`), creating, updating, and deleting activities are strictly restricted to the owner so raw GPS coordinates (`routePoints`) are never exposed to other users.
5. **Immutable Relational & Temporal Fields**: `uid`, `userId`, and `createdAt` cannot be modified after creation. `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
6. **Strict Schema & Bounds**: Unknown/shadow keys are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update; all strings, numbers, and arrays (`routePoints.size() <= 1500`) have strict bounds; document IDs must match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Activity Create**: Authenticated User A attempts to create `/activities/act_1` with `userId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile Create**: User A sends `{ ..., isAdmin: true }` when creating `/users/{uidA}`. Expected: `PERMISSION_DENIED`.
3. **PII Read Attempt by Non-Owner**: Authenticated User B attempts `get` on `/users/{uidA}/private/account`. Expected: `PERMISSION_DENIED`.
4. **Blanket List Query on Activities**: Authenticated User B attempts `collection('activities')` without `where('userId', '==', uidB)`. Expected: `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: User A attempts to create an activity with `createdAt` set to a past client timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **Immutability Violation on Update**: User A attempts to update `userId` or `createdAt` on an existing `/activities/{id}` document. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning**: User A attempts to write `/activities/` with a 500-char or slash-containing document ID. Expected: `PERMISSION_DENIED`.
8. **Unverified Email Bypass**: User with `email_verified: false` attempts to create a profile or activity. Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: User A updates `title` with a boolean `true` or a 500-char string while only `title` and `updatedAt` are in `affectedKeys()`. Expected: `PERMISSION_DENIED`.
10. **Unbounded Route Array Exhaustion**: User A attempts to write `routePoints` with > 1500 elements or invalid non-map elements. Expected: `PERMISSION_DENIED`.
11. **Invalid Sport Enum Injection**: User A attempts to write `sportType: "flying"` in `/activities/{id}`. Expected: `PERMISSION_DENIED`.
12. **Cross-User Delete**: Authenticated User B attempts to delete User A's activity `/activities/{actA}`. Expected: `PERMISSION_DENIED`.
