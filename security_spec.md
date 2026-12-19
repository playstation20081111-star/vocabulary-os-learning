# Security Specification — AURA ENGLISH (Vocabulary OS) Firestore Rules

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}` and carries an immutable `ownerId` matching both the path wildcard `userId` and `request.auth.uid`. No cross-user reads or writes are allowed.
2. **Email Verification Gate**: Write operations require `request.auth != null && request.auth.token.email_verified == true`. Unverified Email/Password accounts remain fully functional offline in IndexedDB until email verification completes.
3. **PII Isolation**: User email addresses and linked provider IDs are stored solely in `/users/{userId}/private/{docId}` — never inside `/users/{userId}` or any public/shared document.
4. **No Shadow Fields**: Every `create` enforces `hasAll(required)` and `hasOnly(allowed)`. Every `update` enforces `isValid[Entity](incoming())`, immutable `ownerId`/`createdAt`/record ID, `updatedAt == request.time`, and action-based `affectedKeys().hasOnly(...)`.
5. **Bounded Inputs & IDs**: Every single-document operation (`get`, `create`, `update`, `delete`) validates document IDs via `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars). Every string and array enforces a strict `.size()` upper bound.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on both create and update.
7. **Relational Safety**: Subcollection writes require the parent `/users/{userId}` profile document to exist (`exists(...)`), preventing orphaned records.
8. **Secure List Queries**: Every `allow list` checks `isOwner(userId) && resource.data.ownerId == request.auth.uid`. No blanket `isSignedIn()` reads exist.
9. **Immutable Audit Logs**: `reviewLogs`, `nmtAttempts`, and `examAttempts` are append-only/owner-deletable history entries; updates are denied (or strictly blocked) once written, preventing retroactive score tampering.

## 2. The "Dirty Dozen" Attack Payloads (all MUST return `PERMISSION_DENIED`)

1. **Cross-user profile read**: User `alice` requests `get /users/bob`.
2. **Cross-user PII leak**: User `alice` requests `get /users/bob/private/info`.
3. **Identity spoofing on create**: User `alice` writes `/users/alice/decks/d1` with `ownerId: "bob"`.
4. **Unverified email write**: Unverified Email/Password user `charlie` (`email_verified: false`) writes `/users/charlie`.
5. **Shadow field injection**: User `alice` creates `/users/alice` with an extra field `"isAdmin": true`.
6. **Client timestamp forgery**: User `alice` creates `/users/alice/decks/d1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
7. **Immutable ownerId reassignment**: User `alice` updates `/users/alice/decks/d1` changing `ownerId` to `"bob"`.
8. **ID poisoning attack**: User `alice` writes `/users/alice/entries/<1500-char-junk-id>` or `/users/alice/entries/bad$id`.
9. **Value poisoning on update**: User `alice` updates `/users/alice/entries/e1` setting `english` to a 10,000-character string or a boolean.
10. **Unbounded array DoS**: User `alice` creates `/users/alice/entries/e1` with `tags` containing 500 elements.
11. **Orphaned subcollection write**: User `alice` creates `/users/alice/decks/d1` before `/users/alice` exists.
12. **Blanket list scraping**: User `alice` executes `list /users/bob/entries` or un-scoped `collectionGroup('entries')` query.

## 3. Manual Verification Notes

- Rules are verified statically with `npx eslint firestore.rules` using `@firebase/eslint-plugin-security-rules`.
- Rules follow the exact `firebase-blueprint.json` entities and paths; no extra collections exist outside the blueprint.
- Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) sits at the top of `match /databases/{database}/documents`.
