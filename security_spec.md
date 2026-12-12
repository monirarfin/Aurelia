# Security Specification — Aurelia Live

## 1. Data Invariants
1. **Identity & Privilege Isolation**: No user can self-assign `role: "admin"` or `isVerified: true` on `/users/{userId}` or set `kycStatus: "approved"` on `/user_private/{userId}`. Only an authenticated Super Admin (`email_verified == true` and bootstrapped admin email or `/admins/{uid}`) may approve verifications or mutate platform pricing and SDK settings.
2. **PII & Wallet Isolation**: User emails, coin balances, and creator commission earnings reside in `/user_private/{userId}` and are strictly readable only by the document owner or Super Admin.
3. **Master Gate Chat Isolation**: Messages in `/chats/{chatId}/messages/{messageId}` verify parent thread membership via `get(/databases/$(database)/documents/chats/$(chatId)).data.participantIds` so non-participants cannot read or inject messages.
4. **Immutable Audit & Terminal State Locking**: Ledger transactions in `/transactions/{txId}` cannot be modified or deleted by regular users. Ended calls (`status == 'ended'`) cannot be reopened by callers or hosts.
5. **Temporal & Volumetric Bounds**: Every `createdAt`/`updatedAt` field must match `request.time`, every string enforces `.size()` bounds, and every document ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. Dirty Dozen Adversarial Payloads
1. **Self-Admin Escalation**: `POST /users/uid123` with `{ role: "admin", isVerified: true }` -> `PERMISSION_DENIED`.
2. **Verification Spoof**: `PATCH /users/uid123` adding `{ isVerified: true }` alongside `bio` -> `PERMISSION_DENIED`.
3. **Ghost Field Injection**: `PATCH /users/uid123` with extra unknown key `{ shadowCredits: 9999 }` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoof**: Request with `email == 'mdmonirahamedarfin@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
5. **PII Cross-Read**: User B attempts `GET /user_private/userA` -> `PERMISSION_DENIED`.
6. **KYC Self-Approval**: User A attempts `PATCH /verifications/ver1` with `{ status: "approved" }` -> `PERMISSION_DENIED`.
7. **Unauthorized Pricing Manipulation**: Male user attempts `PATCH /platform_config/global` with `{ translationExtraCoinsPerMin: 0 }` -> `PERMISSION_DENIED`.
8. **Chat Eavesdropping / Injection**: User C (not in `participantIds`) attempts `GET` or `CREATE` in `/chats/c1/messages/m1` -> `PERMISSION_DENIED`.
9. **Timestamp Forgery**: User A creates a call with `createdAt` backdated 30 days -> `PERMISSION_DENIED`.
10. **Terminal Call Reopen**: Caller attempts to change `/calls/call1` from `status: "ended"` back to `"active"` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Creating a document with a 500-character ID or invalid path characters -> `PERMISSION_DENIED`.
12. **Blanket List Scrape**: Non-admin attempts `LIST /verifications` without scoping to `uid == request.auth.uid` -> `PERMISSION_DENIED`.
