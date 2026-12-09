import { Hono } from 'hono';
import { processBookReturnCascade } from '../services/waitlistService.js';

const deskRoutes = new Hono();

// GET /api/desk/overview-stats - High-level circulation KPIs
deskRoutes.get('/overview-stats', async (c) => {
  try {
    const [copiesRes, holdsRow] = await Promise.all([
      c.env.DB.prepare(`SELECT status FROM book_copies`).all(),
      c.env.DB
        .prepare(`SELECT COUNT(*) AS cnt FROM reservations WHERE status = 'PENDING_PICKUP'`)
        .first()
    ]);

    const all = copiesRes.results || [];
    return c.json({
      success: true,
      stats: {
        totalCopies: all.length,
        issuedCopies: all.filter((cp) => cp.status === 'ISSUED').length,
        availableCopies: all.filter((cp) => cp.status === 'AVAILABLE').length,
        onHoldCopies: all.filter((cp) => cp.status === 'ON_HOLD').length,
        maintenanceCopies: all.filter(
          (cp) => cp.status === 'MAINTENANCE' || cp.status === 'LOST'
        ).length,
        pendingHolds: holdsRow?.cnt || 0
      }
    });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// GET /api/desk/loans - Which book is issued to whom with return period
deskRoutes.get('/loans', async (c) => {
  try {
    const issuedRes = await c.env.DB
      .prepare(
        `SELECT bc.id, bc.barcode, bc.shelf_location, bc.status, bc.current_due_date,
                bc.issued_to_user_id, bc.issued_at, bc.book_id,
                b.id AS b_id, b.title AS b_title, b.author AS b_author, b.isbn AS b_isbn,
                b.cover_image_url AS b_cover,
                p.id AS p_id, p.name AS p_name, p.email AS p_email,
                p.student_id AS p_student_id, p.department AS p_department
         FROM book_copies bc
         LEFT JOIN books b ON b.id = bc.book_id
         LEFT JOIN profiles p ON p.id = bc.issued_to_user_id
         WHERE bc.status = 'ISSUED'
         ORDER BY bc.current_due_date ASC`
      )
      .all();

    const loans = await Promise.all(
      (issuedRes.results || []).map(async (copy) => {
        let borrower = copy.p_id
          ? {
              id: copy.p_id,
              name: copy.p_name,
              email: copy.p_email,
              student_id: copy.p_student_id,
              department: copy.p_department
            }
          : null;
        let issuedAt = copy.issued_at || null;

        if (!borrower) {
          const resv = await c.env.DB
            .prepare(
              `SELECT r.completed_at, p.id, p.name, p.email, p.student_id, p.department
               FROM reservations r
               LEFT JOIN profiles p ON p.id = r.user_id
               WHERE r.allocated_copy_id = ? AND r.status = 'COMPLETED'
               ORDER BY r.completed_at DESC
               LIMIT 1`
            )
            .bind(copy.id)
            .first();

          if (resv && resv.id) {
            issuedAt = issuedAt || resv.completed_at;
            borrower = {
              id: resv.id,
              name: resv.name,
              email: resv.email,
              student_id: resv.student_id,
              department: resv.department
            };
          }
        }

        const dueDate = copy.current_due_date;
        const now = Date.now();
        const dueTime = dueDate ? new Date(dueDate).getTime() : now;
        const msDiff = dueTime - now;
        const daysRemaining = Math.ceil(msDiff / (1000 * 60 * 60 * 24));

        return {
          id: copy.id,
          copy_id: copy.id,
          barcode: copy.barcode,
          shelf_location: copy.shelf_location,
          current_due_date: copy.current_due_date,
          issued_at: issuedAt,
          days_remaining: daysRemaining,
          is_overdue: msDiff < 0,
          book: copy.b_id
            ? {
                id: copy.b_id,
                title: copy.b_title,
                author: copy.b_author,
                isbn: copy.b_isbn,
                cover_image_url: copy.b_cover
              }
            : { title: 'Unknown Title', author: 'Unknown' },
          borrower: borrower || {
            id: 'unknown',
            name: 'Enrolled Student',
            email: 'student@booknest.edu',
            student_id: 'CS-2024-001',
            department: 'Computer Science'
          }
        };
      })
    );

    return c.json({ success: true, loans });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// GET /api/desk/inventory - All physical copies with availability & statuses
deskRoutes.get('/inventory', async (c) => {
  try {
    const res = await c.env.DB
      .prepare(
        `SELECT bc.id, bc.barcode, bc.shelf_location, bc.status, bc.current_due_date,
                bc.issued_at, bc.book_id,
                b.id AS b_id, b.title AS b_title, b.author AS b_author,
                b.isbn AS b_isbn, b.edition AS b_edition, b.cover_image_url AS b_cover,
                p.name AS p_name, p.email AS p_email, p.student_id AS p_student_id
         FROM book_copies bc
         LEFT JOIN books b ON b.id = bc.book_id
         LEFT JOIN profiles p ON p.id = bc.issued_to_user_id AND bc.status = 'ISSUED'
         ORDER BY bc.barcode ASC`
      )
      .all();

    const copies = (res.results || []).map((row) => ({
      id: row.id,
      barcode: row.barcode,
      shelf_location: row.shelf_location,
      status: row.status,
      current_due_date: row.current_due_date,
      issued_at: row.issued_at || null,
      book_id: row.book_id,
      book: row.b_id
        ? {
            id: row.b_id,
            title: row.b_title,
            author: row.b_author,
            isbn: row.b_isbn,
            edition: row.b_edition,
            cover_image_url: row.b_cover
          }
        : null,
      borrower: row.p_name
        ? {
            name: row.p_name,
            email: row.p_email,
            student_id: row.p_student_id
          }
        : null
    }));

    return c.json({ success: true, copies });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// GET /api/desk/students - Search students by enrollment/scholar ID, name, or email
deskRoutes.get('/students', async (c) => {
  try {
    const q = (
      c.req.query('query') ||
      c.req.query('search') ||
      c.req.query('enrollment_number') ||
      c.req.query('scholar_number') ||
      c.req.query('student_id') ||
      ''
    ).trim();

    let studentsRes;
    if (q) {
      const like = `%${q.toLowerCase()}%`;
      studentsRes = await c.env.DB
        .prepare(
          `SELECT id, name, email, student_id, department
           FROM profiles
           WHERE role = 'STUDENT'
             AND (lower(coalesce(student_id, '')) LIKE ?
                  OR lower(name) LIKE ?
                  OR lower(email) LIKE ?
                  OR lower(coalesce(department, '')) LIKE ?)
           ORDER BY name ASC
           LIMIT 25`
        )
        .bind(like, like, like, like)
        .all();
    } else {
      studentsRes = await c.env.DB
        .prepare(
          `SELECT id, name, email, student_id, department
           FROM profiles
           WHERE role = 'STUDENT'
           ORDER BY name ASC
           LIMIT 25`
        )
        .all();
    }

    return c.json({ success: true, students: studentsRes.results || [] });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/desk/direct-issue - Walk-in issuance directly to student
deskRoutes.post('/direct-issue', async (c) => {
  const { copyBarcode, copyId, studentId, loanDays = 14 } = await c.req.json();

  if ((!copyBarcode && !copyId) || !studentId) {
    return c.json(
      { success: false, message: 'Both book copy and student are required for issuance.' },
      400
    );
  }

  try {
    const days = Math.max(1, Math.min(60, Number(loanDays) || 14));
    const now = new Date().toISOString();
    const dueDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    const copy = copyId
      ? await c.env.DB
          .prepare(
            `SELECT bc.*, b.title AS book_title
             FROM book_copies bc
             LEFT JOIN books b ON b.id = bc.book_id
             WHERE bc.id = ?`
          )
          .bind(copyId)
          .first()
      : await c.env.DB
          .prepare(
            `SELECT bc.*, b.title AS book_title
             FROM book_copies bc
             LEFT JOIN books b ON b.id = bc.book_id
             WHERE upper(bc.barcode) = ?`
          )
          .bind(copyBarcode.trim().toUpperCase())
          .first();

    if (!copy) {
      return c.json({ success: false, message: 'Book copy not found.' }, 404);
    }
    if (copy.status === 'ISSUED') {
      return c.json({ success: false, message: 'This copy is currently marked as ISSUED.' }, 400);
    }

    const student = await c.env.DB
      .prepare(`SELECT * FROM profiles WHERE id = ?`)
      .bind(studentId)
      .first();

    if (!student) {
      return c.json({ success: false, message: 'Student profile not found.' }, 404);
    }

    const reservationId = crypto.randomUUID();
    const notifId = crypto.randomUUID();

    await c.env.DB.batch([
      c.env.DB
        .prepare(
          `UPDATE book_copies
           SET status = 'ISSUED', current_due_date = ?, issued_to_user_id = ?,
               issued_at = ?, version = version + 1, updated_at = ?
           WHERE id = ?`
        )
        .bind(dueDate, student.id, now, now, copy.id),
      c.env.DB
        .prepare(
          `INSERT INTO reservations (id, user_id, book_id, allocated_copy_id, status, pickup_deadline, created_at, completed_at)
           VALUES (?, ?, ?, ?, 'COMPLETED', ?, ?, ?)`
        )
        .bind(reservationId, student.id, copy.book_id, copy.id, dueDate, now, now),
      c.env.DB
        .prepare(
          `UPDATE books
           SET available_copies = (
             SELECT COUNT(*) FROM book_copies WHERE book_id = ? AND status = 'AVAILABLE'
           ),
           updated_at = ?
           WHERE id = ?`
        )
        .bind(copy.book_id, now, copy.book_id),
      c.env.DB
        .prepare(
          `INSERT INTO notifications (id, user_id, title, message, type, read, created_at)
           VALUES (?, ?, ?, ?, 'GENERAL', 0, ?)`
        )
        .bind(
          notifId,
          student.id,
          `Book Checked Out: ${copy.book_title || 'Library Book'}`,
          `You have borrowed copy (${copy.barcode}). Return due date: ${new Date(dueDate).toLocaleDateString()}.`,
          now
        )
    ]);

    return c.json({
      success: true,
      message: `Book successfully issued directly to ${student.name}.`,
      barcode: copy.barcode,
      due_date: dueDate,
      book_title: copy.book_title || 'Library Book',
      student_name: student.name,
      student_email: student.email
    });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// PATCH /api/desk/copy-status - Manage copy availability and operational status
deskRoutes.patch('/copy-status', async (c) => {
  const { copyId, status } = await c.req.json();
  const allowed = ['AVAILABLE', 'MAINTENANCE', 'LOST', 'ON_HOLD'];

  if (!copyId || !allowed.includes(status)) {
    return c.json(
      {
        success: false,
        message: `Valid copyId and status (${allowed.join(', ')}) required.`
      },
      400
    );
  }

  try {
    const existing = await c.env.DB
      .prepare(`SELECT * FROM book_copies WHERE id = ?`)
      .bind(copyId)
      .first();

    if (!existing) {
      return c.json({ success: false, message: 'Copy not found.' }, 404);
    }

    const now = new Date().toISOString();
    await c.env.DB.batch([
      c.env.DB
        .prepare(
          `UPDATE book_copies
           SET status = ?, current_due_date = NULL, issued_to_user_id = NULL,
               issued_at = NULL, version = version + 1, updated_at = ?
           WHERE id = ?`
        )
        .bind(status, now, copyId),
      c.env.DB
        .prepare(
          `UPDATE books
           SET available_copies = (
             SELECT COUNT(*) FROM book_copies WHERE book_id = ? AND status = 'AVAILABLE'
           ),
           updated_at = ?
           WHERE id = ?`
        )
        .bind(existing.book_id, now, existing.book_id)
    ]);

    const updated = await c.env.DB
      .prepare(`SELECT * FROM book_copies WHERE id = ?`)
      .bind(copyId)
      .first();

    return c.json({
      success: true,
      message: `Copy ${updated.barcode} status updated to ${status}.`,
      copy: updated
    });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// GET /api/desk/lookup - Look up reservation or copy by barcode/ID
deskRoutes.get('/lookup', async (c) => {
  const query = c.req.query('query') || '';
  const q = query.trim().toUpperCase();

  if (!q) {
    return c.json({ success: true, result: null });
  }

  try {
    const copy = await c.env.DB
      .prepare(`SELECT * FROM book_copies WHERE upper(barcode) = ? LIMIT 1`)
      .bind(q)
      .first();

    if (copy) {
      const [book, activeHold] = await Promise.all([
        c.env.DB.prepare(`SELECT * FROM books WHERE id = ?`).bind(copy.book_id).first(),
        c.env.DB
          .prepare(
            `SELECT * FROM reservations
             WHERE allocated_copy_id = ? AND status = 'PENDING_PICKUP'
             LIMIT 1`
          )
          .bind(copy.id)
          .first()
      ]);

      let holder = null;
      if (activeHold) {
        holder = await c.env.DB
          .prepare(`SELECT id, email, name, role, student_id, department FROM profiles WHERE id = ?`)
          .bind(activeHold.user_id)
          .first();
      }

      return c.json({ success: true, type: 'COPY', copy, book, activeHold, holder });
    }

    const reservation = await c.env.DB
      .prepare(`SELECT * FROM reservations WHERE lower(id) = ? LIMIT 1`)
      .bind(q.toLowerCase())
      .first();

    if (reservation) {
      const [book, copyItem, student] = await Promise.all([
        c.env.DB.prepare(`SELECT * FROM books WHERE id = ?`).bind(reservation.book_id).first(),
        c.env.DB
          .prepare(`SELECT * FROM book_copies WHERE id = ?`)
          .bind(reservation.allocated_copy_id)
          .first(),
        c.env.DB
          .prepare(`SELECT id, email, name, role, student_id, department FROM profiles WHERE id = ?`)
          .bind(reservation.user_id)
          .first()
      ]);

      return c.json({
        success: true,
        type: 'RESERVATION',
        reservation,
        book,
        copy: copyItem,
        student
      });
    }

    return c.json({ success: true, result: null, message: 'No record found matching query.' });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/desk/issue - Fulfill reservation and issue physical book to student
deskRoutes.post('/issue', async (c) => {
  const { reservationId, loanDays = 14 } = await c.req.json();
  if (!reservationId) {
    return c.json({ success: false, message: 'reservationId is required' }, 400);
  }

  try {
    const reservation = await c.env.DB
      .prepare(`SELECT * FROM reservations WHERE id = ? AND status = 'PENDING_PICKUP'`)
      .bind(reservationId)
      .first();

    if (!reservation) {
      return c.json({ success: false, message: 'Active pending reservation not found.' }, 404);
    }

    const now = new Date().toISOString();
    const dueDate = new Date(Date.now() + loanDays * 24 * 60 * 60 * 1000).toISOString();

    await c.env.DB.batch([
      c.env.DB
        .prepare(
          `UPDATE book_copies
           SET status = 'ISSUED', current_due_date = ?, issued_to_user_id = ?,
               issued_at = ?, version = version + 1, updated_at = ?
           WHERE id = ?`
        )
        .bind(dueDate, reservation.user_id, now, now, reservation.allocated_copy_id),
      c.env.DB
        .prepare(
          `UPDATE reservations
           SET status = 'COMPLETED', completed_at = ?
           WHERE id = ?`
        )
        .bind(now, reservationId),
      c.env.DB
        .prepare(
          `UPDATE books
           SET available_copies = (
             SELECT COUNT(*) FROM book_copies WHERE book_id = ? AND status = 'AVAILABLE'
           ),
           updated_at = ?
           WHERE id = ?`
        )
        .bind(reservation.book_id, now, reservation.book_id)
    ]);

    const copy = await c.env.DB
      .prepare(`SELECT barcode FROM book_copies WHERE id = ?`)
      .bind(reservation.allocated_copy_id)
      .first();

    return c.json({
      success: true,
      message: 'Book issued successfully to student.',
      due_date: dueDate,
      barcode: copy ? copy.barcode : ''
    });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/desk/return - Process return of physical book copy
deskRoutes.post('/return', async (c) => {
  const { barcode, copyId } = await c.req.json();

  try {
    let targetCopyId = copyId;

    if (!targetCopyId && barcode) {
      const found = await c.env.DB
        .prepare(`SELECT id FROM book_copies WHERE upper(barcode) = ? LIMIT 1`)
        .bind(barcode.trim().toUpperCase())
        .first();
      if (found) targetCopyId = found.id;
    }

    if (!targetCopyId) {
      return c.json({ success: false, message: 'Physical book copy not found.' }, 404);
    }

    const result = await processBookReturnCascade(c.env.DB, targetCopyId);
    return c.json({
      success: true,
      message: 'Book return processed.',
      result
    });
  } catch (error) {
    return c.json({ success: false, message: error.message }, 400);
  }
});

// GET /api/desk/active-holds - List all reservations awaiting pickup
deskRoutes.get('/active-holds', async (c) => {
  try {
    const res = await c.env.DB
      .prepare(
        `SELECT r.id, r.user_id, r.book_id, r.pickup_deadline, r.status,
                b.title AS book_title,
                bc.shelf_location AS shelf_location, bc.barcode AS barcode,
                p.name AS student_name, p.email AS student_email
         FROM reservations r
         LEFT JOIN books b ON b.id = r.book_id
         LEFT JOIN book_copies bc ON bc.id = r.allocated_copy_id
         LEFT JOIN profiles p ON p.id = r.user_id
         WHERE r.status = 'PENDING_PICKUP'
         ORDER BY r.pickup_deadline ASC`
      )
      .all();

    return c.json({ success: true, activeHolds: res.results || [] });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default deskRoutes;
