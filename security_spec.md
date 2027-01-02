# IRON CLASH Security Specification (`users/{userId}`)

## 1. Data Invariants
- Every document in `/users/{userId}` MUST belong strictly to the authenticated, email-verified Google user whose `request.auth.uid == userId` and `request.resource.data.ownerId == request.auth.uid`.
- `email` is PII and MUST match `request.auth.token.email` and be verified (`request.auth.token.email_verified == true`).
- No user can `list` `/users` or `get`/`create`/`update`/`delete` another user's `/users/{userId}` document.
- `ownerId` and `createdAt` are immutable after creation.
- `createdAt` (on create) and `updatedAt` (on create and update) MUST equal `request.time`.
- Strict key allowlisting (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update) rejects any ghost/shadow field (e.g., `role`, `isAdmin`, `isVerified`).
- All numeric stats and upgrade levels are bounded (`savedCareerStrike/Vitality/Agility` in `0..5`, `savedCareerBoutIndex` in `0..10`, `savedCareerOpponents.size() <= 10`).
- All strings enforce explicit `.size()` bounds and IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. **Unauthenticated read/write**: No `request.auth` reading or writing `/users/uid_1`.
2. **Unverified email spoofing**: `request.auth.token.email_verified == false` with valid `uid` and matching `email`.
3. **Cross-user PII read (`get`)**: `uid_2` attempting `get('/users/uid_1')`.
4. **Collection scraping (`list`)**: Any authenticated user attempting `list('/users')`.
5. **Identity spoofing (`create`)**: `uid_1` creating `/users/uid_1` with `ownerId: 'uid_2'`.
6. **Email spoofing (`create`)**: `uid_1` creating `/users/uid_1` with `email: 'victim@gmail.com'`.
7. **Shadow/Ghost field injection (`create` / `update`)**: Including `isAdmin: true` or `role: 'admin'`.
8. **Immutable `ownerId` or `createdAt` tamper (`update`)**: Changing `ownerId` or `createdAt` after creation.
9. **Client-forged timestamp (`create` / `update`)**: Passing a hardcoded past/future `updatedAt` instead of `request.time`.
10. **Career upgrade / array poisoning (`update`)**: Setting `savedCareerStrike: 99` or `savedCareerOpponents` with 11 items.
11. **Oversized string / ID poisoning**: Setting `displayName` to 500 chars or `userId` to a 200-char string with invalid chars.
12. **Type poisoning (`update`)**: Setting `highScore: "999999"` (string) or `muted: 1` (number).

## 3. Red Team Audit Checklist
- Master Gate / Default Deny catch-all present at top of `match /databases/{database}/documents`.
- `isValidUserAccount(incoming())` called on both `create` and `update`.
- `isValidId(userId)` applied on `get`, `create`, `update`, `delete`.
- `allow list: if false;` (no client-side query delegation).
- `incoming()` and `request.resource` never referenced in `read` or `delete`.
- Evaluation order: Auth -> Static Validation -> (No extra DB reads needed).
