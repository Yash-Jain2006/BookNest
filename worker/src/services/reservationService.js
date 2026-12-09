import { processBookReturnCascade } from './waitlistService.js';

export async function createReservation(db, userId, bookId, pickupHours) {
  // Load system settings defaults
  const settingsRows = await db.prepare(`SELECT key, value FROM system_settings`).all();
  const settings = {};
  for (const row of settingsRows.results || []) {
    settings[row.key] = Number(row.value) || row.value;
  }

  const maxAllowed = Number(settings.max_active_reservations) || 3;
  const effectivePickupHours = Number(pickupHours) || Number(settings.pickup_window_hours) || 48;

  // 1. Verify user's active reservation count
  const activeCountRow = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM reservations
       WHERE user_id = ? AND status = 'PENDING_PICKUP'`
    )
    .bind(userId)
    .first();

  if ((activeCountRow?.cnt || 0) >= maxAllowed) {
    throw new Error(`Active reservation limit of ${maxAllowed} reached.`);
  }

  // 2. Prevent duplicate active reservations for the same book
  const existingHold = await db
    .prepare(
      `SELECT id FROM reservations
       WHERE user_id = ? AND book_id = ? AND status = 'PENDING_PICKUP'
       LIMIT 1`
    )
    .bind(userId, bookId)
    .first();

  if (existingHold) {
    throw new Error('You already have an active reservation for this book.');
  }

  // 3. Optimistic lock loop to claim an AVAILABLE copy without race conditions
  let claimedCopy = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate = await db
      .prepare(
        `SELECT id, shelf_location, version FROM book_copies
         WHERE book_id = ? AND status = 'AVAILABLE'
         ORDER BY created_at ASC
         LIMIT 1`
      )
      .bind(bookId)
      .first();

    if (!candidate) {
      throw new Error('No physical copies currently available. You may join the waitlist.');
    }

    const now = new Date().toISOString();
    const updated = await db
      .prepare(
        `UPDATE book_copies
         SET status = 'ON_HOLD', version = version + 1, updated_at = ?
         WHERE id = ? AND status = 'AVAILABLE' AND version = ?
         RETURNING id, shelf_location`
      )
      .bind(now, candidate.id, candidate.version)
      .first();

    if (updated) {
      claimedCopy = updated;
      break;
    }
  }

  if (!claimedCopy) {
    throw new Error('Copy was just reserved by another student. Please try again.');
  }

  const book = await db
    .prepare(`SELECT title FROM books WHERE id = ?`)
    .bind(bookId)
    .first();

  const bookTitle = book ? book.title : 'Book';
  const now = new Date().toISOString();
  const pickupDeadline = new Date(Date.now() + effectivePickupHours * 60 * 60 * 1000).toISOString();
  const reservationId = crypto.randomUUID();
  const notifId = crypto.randomUUID();

  // 4. Atomic batch: update book available count, insert reservation, insert notification
  await db.batch([
    db
      .prepare(
        `UPDATE books
         SET available_copies = (
           SELECT COUNT(*) FROM book_copies WHERE book_id = ? AND status = 'AVAILABLE'
         ),
         updated_at = ?
         WHERE id = ?`
      )
      .bind(bookId, now, bookId),
    db
      .prepare(
        `INSERT INTO reservations (id, user_id, book_id, allocated_copy_id, status, pickup_deadline, created_at)
         VALUES (?, ?, ?, ?, 'PENDING_PICKUP', ?, ?)`
      )
      .bind(reservationId, userId, bookId, claimedCopy.id, pickupDeadline, now),
    db
      .prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
         VALUES (?, ?, ?, ?, 'HOLD_READY', 0, ?)`
      )
      .bind(
        notifId,
        userId,
        `Reservation Confirmed: ${bookTitle}`,
        `Your copy is reserved at shelf location: ${claimedCopy.shelf_location}. Please pick it up before ${new Date(pickupDeadline).toLocaleString()}.`,
        now
      )
  ]);

  return {
    success: true,
    reservation_id: reservationId,
    copy_id: claimedCopy.id,
    shelf_location: claimedCopy.shelf_location,
    pickup_deadline: pickupDeadline,
    book_title: bookTitle
  };
}

export async function cancelReservation(db, reservationId, userId) {
  const reservation = await db
    .prepare(
      `SELECT id, allocated_copy_id, status, book_id
       FROM reservations
       WHERE id = ? AND user_id = ?`
    )
    .bind(reservationId, userId)
    .first();

  if (!reservation || reservation.status !== 'PENDING_PICKUP') {
    throw new Error('Active reservation not found or cannot be cancelled.');
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE reservations
       SET status = 'CANCELLED', completed_at = ?
       WHERE id = ? AND status = 'PENDING_PICKUP'`
    )
    .bind(now, reservationId)
    .run();

  if (reservation.allocated_copy_id) {
    await processBookReturnCascade(db, reservation.allocated_copy_id);
  }

  return { success: true, message: 'Reservation cancelled successfully.' };
}
