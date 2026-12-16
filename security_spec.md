# Dr Nutrition Academy — Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains `email`, `phone`, and `adminNotes`. Only the document owner (`request.auth.uid == userId`) or a verified Admin (`isAdmin()`) may `get` or `list` user profiles.
2. **No Self-Assigned Roles**: On `/users/{userId}` creation, a non-admin user must create with `role == 'student'`, `status == 'active'`, and `adminNotes == ''`, and cannot alter `role`, `status`, or `adminNotes` on update.
3. **Payment Integrity**: Non-admin users can only create `/payments/{paymentId}` with `userId == request.auth.uid`, `status == 'pending'` (for paid courses where `amount > 0`) or `status == 'paid'` ONLY when `amount == 0 && method == 'Free Enrollment'` and the referenced course exists and has `price == 0`. Only Admins may transition a payment from `pending` to `paid` or `refunded`.
4. **Enrollment Integrity**: Non-admin users can only create `/enrollments/{enrollmentId}` for `userId == request.auth.uid` against an existing course (`exists(/databases/$(database)/documents/courses/$(incoming().courseId))`), with `status == 'active'` only if the course price is 0, otherwise `status == 'pending'`. Owners can only update progress fields (`progressPercent`, `completedLessonIds`, `quizScores`, `finalScore`, `certificateCode`, `updatedAt`) when `existing().status == 'active'`.
5. **Notification Integrity**: `/users/{userId}/notifications/{notificationId}` enforces the Master Gate (`exists(/databases/$(database)/documents/users/$(userId))`). Only Admins can create or delete notifications (except a verified user creating an initial welcome/order-received notification on their own profile? Better: only Admin creates admin/payment notifications, or owner can only update `['read']` on their own notifications; let's allow owner to create ONLY system self-receipt notifications or keep notification creation strictly Admin + verified owner for welcome/order receipt, and restrict owner update strictly to `['read']`). Actually, keeping notification creation strictly Admin OR verified owner with `createdBy == request.auth.token.email` and `read == false`? No—best security: only Admin creates notifications for clients, OR owner can create `order_receipt` / `welcome`? Wait: if owner can create notifications in their own subcollection, that's harmless to others, AND Admin can create notifications in any user's subcollection! Even cleaner: allow Admin to create/update/delete any notification, and allow owner to `get`, `list`, `update` (`affectedKeys().hasOnly(['read'])`), and `create` ONLY on their own `userId` with `userId == request.auth.uid`.
6. **Temporal Integrity**: All `createdAt`, `updatedAt`, `enrolledAt`, `issuedAt` fields must equal `request.time`.
7. **ID & Boundary Limits**: Every document ID path variable passes `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, `<= 128`). Every string has explicit `.size()` bounds matching `firebase-blueprint.json`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/{userId}` -> DENIED
2. Authenticated non-owner `get` on `/users/otherUserId` -> DENIED
3. Authenticated non-admin `list` on `/users` -> DENIED
4. Non-admin creating `/users/{uid}` with `role: 'admin'` -> DENIED
5. Non-admin updating `/users/{uid}` with shadow field `isVerified: true` -> DENIED
6. Non-admin updating `/users/{uid}` `adminNotes` or `status` -> DENIED
7. Unverified email user writing `/courses` or `/enrollments` -> DENIED
8. Non-admin creating `/payments/{id}` with `amount: 49, status: 'paid'` -> DENIED
9. Non-admin creating `/enrollments/{id}` with `courseId: 'nonexistent'` -> DENIED
10. Non-admin updating `/enrollments/{id}` `status: 'active'` when `existing().status == 'pending'` -> DENIED
11. Non-admin updating `/users/{uid}/notifications/{nid}` `title` or `message` -> DENIED
12. Path poisoning `/courses/../../etc/passwd` or 500-char ID -> DENIED
