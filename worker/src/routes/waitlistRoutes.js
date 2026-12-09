import { Hono } from 'hono';
import { joinWaitlist, claimWaitlistOffer } from '../services/waitlistService.js';

const waitlistRoutes = new Hono();

// POST /api/waitlist - Student joins waitlist for an unavailable title
waitlistRoutes.post('/', async (c) => {
  const { userId, bookId } = await c.req.json();
  if (!userId || !bookId) {
    return c.json({ success: false, message: 'userId and bookId are required' }, 400);
  }

  try {
    const entry = await joinWaitlist(c.env.DB, userId, bookId);
    return c.json({ success: true, entry }, 201);
  } catch (error) {
    return c.json({ success: false, message: error.message }, 400);
  }
});

// GET /api/waitlist/user/:userId - Fetch active queue entries and position
waitlistRoutes.get('/user/:userId', async (c) => {
  const userId = c.req.param('userId');

  try {
    const [userEntriesRes, allQueuedRes] = await Promise.all([
      c.env.DB
        .prepare(
          `SELECT w.id, w.user_id, w.book_id, w.status, w.claim_deadline, w.created_at,
                  b.title AS book_title, b.author AS book_author, b.cover_image_url AS book_cover
           FROM waitlist_entries w
           LEFT JOIN books b ON b.id = w.book_id
           WHERE w.user_id = ? AND w.status IN ('QUEUED', 'OFFERED')`
        )
        .bind(userId)
        .all(),
      c.env.DB
        .prepare(
          `SELECT id, book_id, created_at
           FROM waitlist_entries
           WHERE status = 'QUEUED'
           ORDER BY created_at ASC`
        )
        .all()
    ]);

    const userEntries = userEntriesRes.results || [];
    const allQueued = allQueuedRes.results || [];

    const formatted = userEntries.map((w) => {
      const bookQueue = allQueued.filter((e) => e.book_id === w.book_id);
      const idx = bookQueue.findIndex((e) => e.id === w.id);
      const position = idx >= 0 ? idx + 1 : 1;

      return {
        id: w.id,
        user_id: w.user_id,
        book_id: w.book_id,
        status: w.status,
        claim_deadline: w.claim_deadline,
        created_at: w.created_at,
        position,
        total_waiting: bookQueue.length,
        book_title: w.book_title || 'Book Title',
        book_author: w.book_author || '',
        book_cover: w.book_cover || ''
      };
    });

    return c.json({ success: true, entries: formatted });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/waitlist/:id/claim - Claim an offered copy
waitlistRoutes.post('/:id/claim', async (c) => {
  const id = c.req.param('id');
  const { userId } = await c.req.json();

  if (!userId) {
    return c.json({ success: false, message: 'userId is required' }, 400);
  }

  try {
    const result = await claimWaitlistOffer(c.env.DB, id, userId);
    return c.json(result);
  } catch (error) {
    return c.json({ success: false, message: error.message }, 400);
  }
});

export default waitlistRoutes;
