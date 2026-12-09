export async function joinWaitlist(db, userId, bookId) {
  const existing = await db
    .prepare(
      `SELECT id FROM waitlist_entries
       WHERE user_id = ? AND book_id = ? AND status IN ('QUEUED', 'OFFERED')
       LIMIT 1`
    )
    .bind(userId, bookId)
    .first();

  if (existing) {
    throw new Error('You are already on the waitlist for this title.');
  }

  const book = await db
    .prepare(`SELECT title FROM books WHERE id = ?`)
    .bind(bookId)
    .first();

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const notifId = crypto.randomUUID();

  await db.batch([
    db
      .prepare(
        `INSERT INTO waitlist_entries (id, user_id, book_id, status, claim_deadline, created_at)
         VALUES (?, ?, ?, 'QUEUED', NULL, ?)`
      )
      .bind(id, userId, bookId, now),
    db
      .prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
         VALUES (?, ?, ?, ?, 'GENERAL', 0, ?)`
      )
      .bind(
        notifId,
        userId,
        `Joined Waitlist: ${book ? book.title : 'Book'}`,
        'You have been added to the reservation queue. You will be alerted the moment a copy is checked in.',
        now
      )
  ]);

  return {
    id,
    user_id: userId,
    book_id: bookId,
    status: 'QUEUED',
    claim_deadline: null,
    created_at: now
  };
}

export async function processBookReturnCascade(db, copyId, claimHours = 24) {
  const copy = await db
    .prepare(`SELECT id, book_id, shelf_location FROM book_copies WHERE id = ?`)
    .bind(copyId)
    .first();

  if (!copy) {
    throw new Error('Book copy not found.');
  }

  const book = await db
    .prepare(`SELECT title FROM books WHERE id = ?`)
    .bind(copy.book_id)
    .first();

  const bookTitle = book ? book.title : 'Book';
  const now = new Date().toISOString();

  // Check for next queued waitlist candidate (FIFO)
  const nextCandidate = await db
    .prepare(
      `SELECT id, user_id FROM waitlist_entries
       WHERE book_id = ? AND status = 'QUEUED'
       ORDER BY created_at ASC
       LIMIT 1`
    )
    .bind(copy.book_id)
    .first();

  if (nextCandidate) {
    const claimDeadline = new Date(Date.now() + claimHours * 60 * 60 * 1000).toISOString();
    const notifId = crypto.randomUUID();

    await db.batch([
      db
        .prepare(
          `UPDATE book_copies
           SET status = 'ON_HOLD', current_due_date = NULL, issued_to_user_id = NULL,
               issued_at = NULL, version = version + 1, updated_at = ?
           WHERE id = ?`
        )
        .bind(now, copyId),
      db
        .prepare(
          `UPDATE waitlist_entries
           SET status = 'OFFERED', claim_deadline = ?
           WHERE id = ? AND status = 'QUEUED'`
        )
        .bind(claimDeadline, nextCandidate.id),
      db
        .prepare(
          `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
           VALUES (?, ?, ?, ?, 'WAITLIST_OFFER', 0, ?)`
        )
        .bind(
          notifId,
          nextCandidate.user_id,
          `Waitlist Alert: ${bookTitle} is Ready!`,
          `A copy was checked in. You have ${claimHours} hours to confirm your reservation before it passes to the next person.`,
          now
        )
    ]);

    return {
      success: true,
      status: 'OFFERED_TO_WAITLIST',
      waitlist_id: nextCandidate.id,
      offered_to: nextCandidate.user_id,
      claim_deadline: claimDeadline
    };
  }

  // No waitlist candidates; copy becomes AVAILABLE immediately
  await db.batch([
    db
      .prepare(
        `UPDATE book_copies
         SET status = 'AVAILABLE', current_due_date = NULL, issued_to_user_id = NULL,
             issued_at = NULL, version = version + 1, updated_at = ?
         WHERE id = ?`
      )
      .bind(now, copyId),
    db
      .prepare(
        `UPDATE books
         SET available_copies = (
           SELECT COUNT(*) FROM book_copies WHERE book_id = ? AND status = 'AVAILABLE'
         ),
         updated_at = ?
         WHERE id = ?`
      )
      .bind(copy.book_id, now, copy.book_id)
  ]);

  return {
    success: true,
    status: 'AVAILABLE',
    copy_id: copyId
  };
}

export async function claimWaitlistOffer(db, waitlistId, userId) {
  const entry = await db
    .prepare(
      `SELECT * FROM waitlist_entries
       WHERE id = ? AND user_id = ? AND status = 'OFFERED'`
    )
    .bind(waitlistId, userId)
    .first();

  if (!entry) {
    throw new Error('Valid waitlist offer not found or expired.');
  }

  // Find an ON_HOLD copy for this book that is not already allocated to a PENDING_PICKUP reservation
  const copy = await db
    .prepare(
      `SELECT bc.* FROM book_copies bc
       WHERE bc.book_id = ? AND bc.status = 'ON_HOLD'
         AND NOT EXISTS (
           SELECT 1 FROM reservations r
           WHERE r.allocated_copy_id = bc.id AND r.status = 'PENDING_PICKUP'
         )
       LIMIT 1`
    )
    .bind(entry.book_id)
    .first();

  if (!copy) {
    throw new Error('Reserved copy not found.');
  }

  const book = await db
    .prepare(`SELECT title FROM books WHERE id = ?`)
    .bind(entry.book_id)
    .first();

  const now = new Date().toISOString();
  const pickupDeadline = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const reservationId = crypto.randomUUID();
  const notifId = crypto.randomUUID();

  await db.batch([
    db
      .prepare(`UPDATE waitlist_entries SET status = 'CONVERTED' WHERE id = ? AND status = 'OFFERED'`)
      .bind(entry.id),
    db
      .prepare(
        `INSERT INTO reservations (id, user_id, book_id, allocated_copy_id, status, pickup_deadline, created_at)
         VALUES (?, ?, ?, ?, 'PENDING_PICKUP', ?, ?)`
      )
      .bind(reservationId, userId, entry.book_id, copy.id, pickupDeadline, now),
    db
      .prepare(
        `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
         VALUES (?, ?, ?, ?, 'HOLD_READY', 0, ?)`
      )
      .bind(
        notifId,
        userId,
        `Pickup Pass Generated: ${book ? book.title : 'Book'}`,
        `Your reservation is ready. Pick up at ${copy.shelf_location} within 48 hours.`,
        now
      )
  ]);

  return {
    success: true,
    reservation: {
      id: reservationId,
      user_id: userId,
      book_id: entry.book_id,
      allocated_copy_id: copy.id,
      status: 'PENDING_PICKUP',
      pickup_deadline: pickupDeadline,
      created_at: now
    }
  };
}
