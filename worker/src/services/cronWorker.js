import { processBookReturnCascade } from './waitlistService.js';

export async function runExpirySweep(db) {
  const now = new Date().toISOString();
  let expiredHoldCount = 0;
  let expiredWaitlistCount = 0;

  // 1. Sweep expired PENDING_PICKUP reservations
  const expiredRes = await db
    .prepare(
      `SELECT id, user_id, allocated_copy_id
       FROM reservations
       WHERE status = 'PENDING_PICKUP' AND pickup_deadline < ?`
    )
    .bind(now)
    .all();

  for (const res of expiredRes.results || []) {
    await db.batch([
      db
        .prepare(
          `UPDATE reservations
           SET status = 'EXPIRED', completed_at = ?
           WHERE id = ? AND status = 'PENDING_PICKUP'`
        )
        .bind(now, res.id),
      db
        .prepare(
          `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
           VALUES (?, ?, 'Reservation Expired', 'The 48-hour pickup window has elapsed. Your reservation has been released.', 'EXPIRY_WARNING', 0, ?)`
        )
        .bind(crypto.randomUUID(), res.user_id, now)
    ]);

    expiredHoldCount++;

    if (res.allocated_copy_id) {
      await processBookReturnCascade(db, res.allocated_copy_id);
    }
  }

  // 2. Sweep expired OFFERED waitlist entries
  const expiredWaitlists = await db
    .prepare(
      `SELECT id, book_id
       FROM waitlist_entries
       WHERE status = 'OFFERED' AND claim_deadline IS NOT NULL AND claim_deadline < ?`
    )
    .bind(now)
    .all();

  for (const entry of expiredWaitlists.results || []) {
    await db
      .prepare(
        `UPDATE waitlist_entries
         SET status = 'EXPIRED'
         WHERE id = ? AND status = 'OFFERED'`
      )
      .bind(entry.id)
      .run();

    expiredWaitlistCount++;

    const heldCopy = await db
      .prepare(
        `SELECT bc.id FROM book_copies bc
         WHERE bc.book_id = ? AND bc.status = 'ON_HOLD'
           AND NOT EXISTS (
             SELECT 1 FROM reservations r
             WHERE r.allocated_copy_id = bc.id AND r.status = 'PENDING_PICKUP'
           )
         LIMIT 1`
      )
      .bind(entry.book_id)
      .first();

    if (heldCopy) {
      await processBookReturnCascade(db, heldCopy.id);
    }
  }

  if (expiredHoldCount > 0 || expiredWaitlistCount > 0) {
    console.log(
      `[ExpiryWorker] Swept: ${expiredHoldCount} expired reservations, ${expiredWaitlistCount} expired waitlist offers.`
    );
  }

  return { expiredHoldCount, expiredWaitlistCount };
}
