import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();
const db = getFirestore();
const OWNER_EMAIL = 'dion.stacey03@gmail.com';
const ID = /^[a-zA-Z0-9_-]{1,128}$/;
type Status = 'booked' | 'attended' | 'cancelled';

function validId(value: unknown, label: string): string {
  if (typeof value !== 'string' || !ID.test(value)) throw new HttpsError('invalid-argument', `Invalid ${label}.`);
  return value;
}

export const manageClassBooking = onCall({ region: 'us-central1' }, async (request) => {
  const auth = request.auth;
  if (!auth || auth.token.email_verified !== true) throw new HttpsError('unauthenticated', 'A verified account is required.');
  const uid = auth.uid;
  const email = typeof auth.token.email === 'string' ? auth.token.email.toLowerCase() : '';
  const [userSnap, adminSnap] = await Promise.all([db.doc(`users/${uid}`).get(), db.doc(`admins/${uid}`).get()]);
  const user = userSnap.data() ?? {};
  const role = typeof user.role === 'string' ? user.role : 'member';
  const admin = email === OWNER_EMAIL || adminSnap.exists || role === 'owner' || role === 'admin';
  const staff = admin || ['trainer', 'receptionist'].includes(role);
  const ownsMember = async (memberId: string) => {
    const snap = await db.doc(`members/${memberId}`).get();
    const data = snap.data();
    return Boolean(data && (data.ownerUid === uid || user.memberId === memberId));
  };
  const data = request.data as Record<string, unknown> | null;
  if (!data || !['book', 'setStatus'].includes(String(data.action))) throw new HttpsError('invalid-argument', 'Unknown action.');

  if (data.action === 'book') {
    const classId = validId(data.classId, 'class ID');
    const memberId = validId(data.memberId, 'member ID');
    if (!staff && !(await ownsMember(memberId))) throw new HttpsError('permission-denied', 'You can only book for your linked member profile.');
    const classRef = db.doc(`classes/${classId}`), memberRef = db.doc(`members/${memberId}`);
    const bookingId = `cb_${classId.slice(0, 50)}_${memberId.slice(0, 50)}`, bookingRef = db.doc(`classBookings/${bookingId}`);
    await db.runTransaction(async tx => {
      const [cs, ms, bs] = await Promise.all([tx.get(classRef), tx.get(memberRef), tx.get(bookingRef)]);
      if (!cs.exists) throw new HttpsError('not-found', 'Class no longer exists.');
      if (!ms.exists) throw new HttpsError('not-found', 'Member no longer exists.');
      const c = cs.data()!, m = ms.data()!;
      if (c.status !== 'scheduled') throw new HttpsError('failed-precondition', 'Class is no longer available.');
      if (m.status !== 'active') throw new HttpsError('failed-precondition', 'Member does not have an active membership.');
      if (!staff && m.ownerUid !== uid && user.memberId !== memberId) throw new HttpsError('permission-denied', 'Member profile ownership changed.');
      if (Number(c.enrolledCount) >= Number(c.capacity)) throw new HttpsError('resource-exhausted', 'Class is at full capacity.');
      if (bs.exists && bs.data()!.status !== 'cancelled') throw new HttpsError('already-exists', 'Member is already booked for this class.');
      const now = new Date().toISOString();
      if (bs.exists) tx.update(bookingRef, { status: 'booked', bookedAt: now, updatedAt: FieldValue.serverTimestamp() });
      else tx.create(bookingRef, { id: bookingId, classId, classTitle: String(c.title || '').slice(0,120), memberId, memberName: String(m.fullName || '').slice(0,120), status: 'booked', bookedAt: now, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      tx.update(classRef, { enrolledCount: Number(c.enrolledCount || 0)+1, updatedAt: FieldValue.serverTimestamp() });
    });
    return { success: true, bookingId };
  }

  const bookingId = validId(data.bookingId, 'booking ID');
  const status = data.status as Status;
  if (!['booked','attended','cancelled'].includes(String(status))) throw new HttpsError('invalid-argument', 'Invalid booking status.');
  const bookingRef = db.doc(`classBookings/${bookingId}`);
  await db.runTransaction(async tx => {
    const bs = await tx.get(bookingRef);
    if (!bs.exists) throw new HttpsError('not-found', 'Booking not found.');
    const booking = bs.data()!, memberId = validId(booking.memberId, 'member ID');
    const memberSnap = await tx.get(db.doc(`members/${memberId}`));
    if (!memberSnap.exists) throw new HttpsError('not-found', 'Member no longer exists.');
    const member = memberSnap.data()!;
    if (!staff && member.ownerUid !== uid && user.memberId !== memberId) {
      throw new HttpsError('permission-denied', 'You can only update your own booking.');
    }
    if (status === 'attended' && !staff) throw new HttpsError('permission-denied', 'Only staff may mark attendance.');
    if (booking.status === status) return;
    if (booking.status === 'attended' || (booking.status === 'cancelled' && status === 'attended')) throw new HttpsError('failed-precondition', 'This booking status cannot be changed.');
    const classRef = db.doc(`classes/${validId(booking.classId, 'class ID')}`), cs = await tx.get(classRef);
    if (!cs.exists) throw new HttpsError('not-found', 'Class no longer exists.');
    const c = cs.data()!;
    if (status === 'booked' && booking.status === 'cancelled') {
      if (c.status !== 'scheduled') throw new HttpsError('failed-precondition', 'Class is no longer available.');
      if (Number(c.enrolledCount) >= Number(c.capacity)) throw new HttpsError('resource-exhausted', 'Class is at full capacity.');
    }
    const updates: Record<string, unknown> = { status, updatedAt: FieldValue.serverTimestamp() };
    if (status === 'booked') updates.bookedAt = new Date().toISOString();
    tx.update(bookingRef, updates);
    if (status === 'cancelled' && booking.status === 'booked') tx.update(classRef, { enrolledCount: Math.max(0, Number(c.enrolledCount||0)-1), updatedAt: FieldValue.serverTimestamp() });
    if (status === 'booked' && booking.status === 'cancelled') tx.update(classRef, { enrolledCount: Number(c.enrolledCount||0)+1, updatedAt: FieldValue.serverTimestamp() });
  });
  return { success: true, bookingId };
});
