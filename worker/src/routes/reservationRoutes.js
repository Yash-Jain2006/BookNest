import { Hono } from 'hono';
import { createReservation, cancelReservation } from '../services/reservationService.js';

const reservationRoutes = new Hono();

// POST /api/reservations - Place reservation on available copy
reservationRoutes.post('/', async (c) => {
  const { userId, bookId, pickupHours } = await c.req.json();
  if (!userId || !bookId) {
    return c.json({ success: false, message: 'userId and bookId are required' }, 400);
  }

  try {
    const result = await createReservation(c.env.DB, userId, bookId, pickupHours);
    return c.json(result, 201);
  } catch (error) {
    return c.json({ success: false, message: error.message }, 400);
  }
});

// GET /api/reservations/user/:userId - Fetch all reservations for student
reservationRoutes.get('/user/:userId', async (c) => {
  const userId = c.req.param('userId');

  try {
    const res = await c.env.DB
      .prepare(
        `SELECT r.id, r.user_id, r.book_id, r.allocated_copy_id, r.status,
                r.pickup_deadline, r.created_at, r.completed_at,
                b.title AS book_title, b.author AS book_author, b.cover_image_url AS book_cover,
                bc.shelf_location AS shelf_location, bc.barcode AS barcode
         FROM reservations r
         LEFT JOIN books b ON b.id = r.book_id
         LEFT JOIN book_copies bc ON bc.id = r.allocated_copy_id
         WHERE r.user_id = ?
         ORDER BY r.created_at DESC`
      )
      .bind(userId)
      .all();

    const formatted = (res.results || []).map((r) => ({
      ...r,
      book_title: r.book_title || 'Unknown Title',
      book_author: r.book_author || '',
      book_cover: r.book_cover || '',
      shelf_location: r.shelf_location || 'Circulation Desk Reserve Shelf',
      barcode: r.barcode || ''
    }));

    return c.json({ success: true, reservations: formatted });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// POST /api/reservations/:id/cancel - Student cancels reservation
reservationRoutes.post('/:id/cancel', async (c) => {
  const id = c.req.param('id');
  const { userId } = await c.req.json();

  if (!userId) {
    return c.json({ success: false, message: 'userId is required' }, 400);
  }

  try {
    const result = await cancelReservation(c.env.DB, id, userId);
    return c.json(result);
  } catch (error) {
    return c.json({ success: false, message: error.message }, 400);
  }
});

export default reservationRoutes;
