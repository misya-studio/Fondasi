# Security Specification — HitungCeria Firestore

## 1. Data Invariants
1. **Default Deny**: No read or write is permitted outside explicitly declared paths (`/admins/{adminUid}`, `/users/{userId}`, `/users/{userId}/devices/{deviceId}`).
2. **PII Isolation**: `/users/{userId}` holds user `email`. `get` is restricted strictly to `isOwner(userId) || isAdmin()`. `list` is restricted strictly to `isAdmin()` so regular users cannot scrape other accounts.
3. **No Self-Elevation**: Non-admin users creating `/users/{userId}` MUST set `role == 'user'`, `subscriptionStatus == 'free'`, `subscriptionPlan == 'free'`, `subscriptionExpiresAt == null`, `maxDevices == 2`, and `adminNote` absent. Only a verified bootstrapped admin (`miqbalsyachjaya@gmail.com` with `email_verified == true`) or existing `/admins/{uid}` entry holds admin powers.
4. **Action-Based Updates**:
   - Standard verified owner (`isOwner(userId) && isVerified()`): may ONLY update `displayName`, `photoURL`, `progressData`, and `updatedAt`. Cannot touch `role`, `subscriptionStatus`, `subscriptionPlan`, `subscriptionExpiresAt`, `maxDevices`, `adminNote`, `uid`, `email`, or `createdAt`.
   - Admin (`isAdmin()`): may update `subscriptionStatus`, `subscriptionPlan`, `subscriptionExpiresAt`, `maxDevices`, `adminNote`, and `updatedAt` (never mutating `uid` or `createdAt`).
5. **Master Gate on Devices**: Every operation on `/users/{userId}/devices/{deviceId}` verifies the parent `/users/{userId}` exists (`exists(/databases/$(database)/documents/users/$(userId))`) and scopes access strictly to `(isOwner(userId) && isVerified()) || isAdmin()`.
6. **Temporal Integrity**: `createdAt` is strictly `== request.time` on create and immutable on update. `updatedAt` and `lastActiveAt` are strictly `== request.time` on create and update.
7. **ID & Size Hardening**: Every document ID path variable matches `^[a-zA-Z0-9_\-]+$` with `size() <= 128`. Every string field has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-assigned Admin on Create**: User creates `/users/u1` with `{ role: "admin", ... }`.
2. **Self-activated Subscription on Create**: User creates `/users/u1` with `{ subscriptionStatus: "active", subscriptionPlan: "lifetime", ... }`.
3. **Subscription Upgrade on Update**: User updates `/users/u1` with `{ subscriptionStatus: "active", updatedAt: serverTimestamp() }`.
4. **Ghost/Shadow Field Injection**: User updates `/users/u1` with `{ displayName: "A", isVerified: true, updatedAt: serverTimestamp() }`.
5. **Unverified Admin Email Spoof**: Caller with `email: "miqbalsyachjaya@gmail.com"` and `email_verified: false` attempts `list /users`.
6. **Cross-user PII Read**: User `u2` attempts `get /users/u1`.
7. **Blanket User List Scraping**: Non-admin user `u1` attempts `list /users`.
8. **Max Devices Bypass on Update**: User `u1` updates `/users/u1` with `{ maxDevices: 99, updatedAt: serverTimestamp() }`.
9. **Spoofed CreatedAt / Backdated Timestamp**: User creates `/users/u1/devices/d1` with `createdAt: "2020-01-01T00:00:00Z"`.
10. **Cross-user Device Kick-Out**: User `u2` attempts `delete /users/u1/devices/d1`.
11. **ID Poisoning**: User writes `/users/u1/devices/` with a 300-character or symbol-injected ID (`../../evil`).
12. **Type / Size Poisoning**: User updates `/users/u1` with `displayName: 12345` or a 5,000-character string.
