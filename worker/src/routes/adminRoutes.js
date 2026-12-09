import { Hono } from 'hono';
import { runExpirySweep } from '../services/cronWorker.js';

const adminRoutes = new Hono();

// GET /api/admin/stats - System health and usage statistics
adminRoutes.get('/stats', async (c) => {
  try {
    const [booksRow, copiesRes, resRow, waitRow] = await Promise.all([
      c.env.DB.prepare(`SELECT COUNT(*) AS cnt FROM books`).first(),
      c.env.DB.prepare(`SELECT status FROM book_copies`).all(),
      c.env.DB
        .prepare(`SELECT COUNT(*) AS cnt FROM reservations WHERE status = 'PENDING_PICKUP'`)
        .first(),
      c.env.DB
        .prepare(`SELECT COUNT(*) AS cnt FROM waitlist_entries WHERE status IN ('QUEUED', 'OFFERED')`)
        .first()
    ]);

    const copies = copiesRes.results || [];
    return c.json({
      success: true,
      stats: {
        totalBooks: booksRow?.cnt || 0,
        totalCopies: copies.length,
        availableCopies: copies.filter((cp) => cp.status === 'AVAILABLE').length,
        onHoldCopies: copies.filter((cp) => cp.status === 'ON_HOLD').length,
        issuedCopies: copies.filter((cp) => cp.status === 'ISSUED').length,
        activeHolds: resRow?.cnt || 0,
        queuedWaitlists: waitRow?.cnt || 0
      }
    });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// GET /api/admin/settings - Get institutional policies
adminRoutes.get('/settings', async (c) => {
  try {
    const res = await c.env.DB.prepare(`SELECT key, value FROM system_settings`).all();
    const settings = {};
    for (const row of res.results || []) {
      settings[row.key] = Number(row.value) || row.value;
    }
    return c.json({ success: true, settings });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/admin/settings - Update policies
adminRoutes.post('/settings', async (c) => {
  const { pickup_window_hours, waitlist_claim_hours, max_active_reservations } = await c.req.json();

  try {
    const now = new Date().toISOString();
    const statements = [];

    if (pickup_window_hours !== undefined) {
      statements.push(
        c.env.DB
          .prepare(
            `INSERT INTO system_settings (key, value, updated_at)
             VALUES ('pickup_window_hours', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
          )
          .bind(String(pickup_window_hours), now)
      );
    }

    if (waitlist_claim_hours !== undefined) {
      statements.push(
        c.env.DB
          .prepare(
            `INSERT INTO system_settings (key, value, updated_at)
             VALUES ('waitlist_claim_hours', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
          )
          .bind(String(waitlist_claim_hours), now)
      );
    }

    if (max_active_reservations !== undefined) {
      statements.push(
        c.env.DB
          .prepare(
            `INSERT INTO system_settings (key, value, updated_at)
             VALUES ('max_active_reservations', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
          )
          .bind(String(max_active_reservations), now)
      );
    }

    if (statements.length > 0) {
      await c.env.DB.batch(statements);
    }

    return c.json({ success: true, message: 'Settings saved in Cloudflare D1.' });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/admin/sweep - Manually trigger reservation expiry sweeper
adminRoutes.post('/sweep', async (c) => {
  try {
    const result = await runExpirySweep(c.env.DB);
    return c.json({
      success: true,
      message: 'Reservation and waitlist sweep completed.',
      result
    });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default adminRoutes;
