# SofaFlash Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Profile Isolation**: A document at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId` (with `email_verified == true`).
2. **No User Enumeration**: `list` on `/users` is strictly denied (`if false;`) so no user can scrape or list other users' profiles.
3. **Immutable Ownership & Creation Timestamps**: On `/users/{userId}`, `uid` and `createdAt` are immutable after creation, and `createdAt` / `updatedAt` must equal `request.time`.
4. **Master Gate on Favorites**: A document at `/users/{userId}/favorites/{matchId}` requires the parent `/users/{userId}` document to exist, `request.auth.uid == userId`, `userId == request.auth.uid`, and `matchId == docId`.
5. **Strict Schema & Bounds**: All strings have strict `.size()` limits, `theme` is strictly `'white'` or `'black'`, `favoriteSports` is bounded to `<= 10` items, and shadow/ghost fields are blocked via `hasAll` + `hasOnly`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Profile Read**: Unauthenticated `get(/users/alice)` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read**: Authenticated as `bob` reading `/users/alice` -> `PERMISSION_DENIED`.
3. **User Enumeration Scrape**: Authenticated as `bob` running `list(/users)` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoof**: User with `email_verified == false` writing `/users/bob` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: `bob` creating `/users/bob` with `uid: "alice"` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: `bob` creating `/users/bob` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Invalid Theme Enum**: `bob` updating `/users/bob` with `theme: "purple"` -> `PERMISSION_DENIED`.
8. **Unbounded Array Exhaustion**: `bob` updating `/users/bob` with 15 `favoriteSports` items -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `bob` creating `/users/bob` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: `bob` updating `/users/bob` to change `createdAt` or `uid` -> `PERMISSION_DENIED`.
11. **Path Variable Poisoning**: `bob` writing `/users/bob/favorites/bad$id!@#` -> `PERMISSION_DENIED`.
12. **Orphaned Favorite Without Parent Profile**: `bob` creating `/users/bob/favorites/match_1` before `/users/bob` exists -> `PERMISSION_DENIED`.
