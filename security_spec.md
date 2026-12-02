# GYMFLOW Security Specification (Phase 0)

## Data Invariants
1. User roles (`owner`, `admin`, `trainer`, `receptionist`, `member`) cannot be self-assigned or escalated by non-admins.
2. Member PII (`email`, `phone`, `address`) is readable only by the owning user or authorized staff (`owner`, `admin`, `receptionist`, `trainer`), never via blanket public reads.
3. Private member notes (`/members/{memberId}/privateNotes/{noteId}`) are strictly isolated to `owner`, `admin`, and `trainer` roles.
4. Trainer compensation (`/trainers/{trainerId}/compensation/{compId}`) is strictly isolated to `owner` and `admin` roles — never accessible to receptionists or members.
5. Payments cannot be deleted or tampered with by non-admins; refunds require `owner` or `admin` authorization.
6. Class bookings cannot exceed class capacity (`enrolledCount <= capacity`) and require a valid existing class and member.
7. Timestamps (`createdAt`, `updatedAt`) on writes must equal `request.time`.
8. Document IDs must match `^[a-zA-Z0-9_-]+$` with length <= 128 to prevent ID poisoning.
9. All strings and arrays have strict `.size()` bounds.
10. Every write validates both required and allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
11. Workout session logs (`/workoutLogs/{logId}`) are strictly scoped to the owning member (`memberUid == request.auth.uid`) or authorized gym staff (`isStaff()`), with bounded exercise lists and non-negative numeric totals.

## Dirty Dozen Adversarial Payloads
1. **Self-Role Escalation**: Member attempts to create `/users/{uid}` with `role: "owner"`. -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: Authenticated user creates `/members/{id}` with extra field `isVerified: true`. -> `PERMISSION_DENIED`.
3. **Email Spoofing**: Request with `request.auth.token.email == "dion.stacey03@gmail.com"` and `email_verified: false`. -> `PERMISSION_DENIED`.
4. **Compensation Snooping**: Receptionist or Member reads `/trainers/{trainerId}/compensation/{compId}`. -> `PERMISSION_DENIED`.
5. **Private Medical Note Leak**: Member reads `/members/{otherId}/privateNotes/{noteId}` or Receptionist reads private medical notes. -> `PERMISSION_DENIED`.
6. **Payment Tampering**: Member updates `/payments/{id}` to set `status: "paid"`. -> `PERMISSION_DENIED`.
7. **Unauthorized Refund**: Receptionist updates `/payments/{id}` to `status: "refunded"`. -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/members/invalid..id$$` or a 1KB document ID. -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: Creating `/members/{id}` with a 50,000-char `fullName`. -> `PERMISSION_DENIED`.
10. **Immutable Field Overwrite**: Updating `/members/{id}` to change `createdAt` or `ownerUid`. -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `/attendance/{id}` with a backdated `createdAt`. -> `PERMISSION_DENIED`.
12. **Orphaned Class Booking**: Creating `/classBookings/{id}` referencing a non-existent `classId`. -> `PERMISSION_DENIED`.
