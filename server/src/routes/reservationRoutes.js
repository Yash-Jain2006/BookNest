import { Router } from 'express';
import { store } from '../store/mockStore.js';
import { isLiveSupabase, supabase } from '../supabase.js';
import { createReservation, cancelReservation } from '../services/reservationService.js';

const router = Router();

// POST /api/reservations - Place reservation on available copy
router.post('/', async (req, res) => {
  const { userId, bookId, pickupHours } = req.body;
  if (!userId || !bookId) {
    return res.status(400).json({ success: false, message: 'userId and bookId are required' });
  }

  try {
    const result = await createReservation(userId, bookId, pickupHours);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// GET /api/reservations/user/:userId - Fetch all reservations for student
router.get('/user/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    if (isLiveSupabase) {
      const { data: resList, error } = await supabase
        .from('reservations')
        .select(`
          id,
          user_id,
          book_id,
          allocated_copy_id,
          status,
          pickup_deadline,
          created_at,
          completed_at,
          books (title, author, cover_image_url),
          book_copies (shelf_location, barcode)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);

      const formatted = (resList || []).map(r => ({
        id: r.id,
        user_id: r.user_id,
        book_id: r.book_id,
        allocated_copy_id: r.allocated_copy_id,
        status: r.status,
        pickup_deadline: r.pickup_deadline,
        created_at: r.created_at,
        completed_at: r.completed_at,
        book_title: r.books?.title || 'Unknown Title',
        book_author: r.books?.author || '',
        book_cover: r.books?.cover_image_url || '',
        shelf_location: r.book_copies?.shelf_location || 'Circulation Desk Reserve Shelf',
        barcode: r.book_copies?.barcode || ''
      }));

      return res.json({ success: true, reservations: formatted });
    }

    // Mock store fallback
    const userReservations = store.reservations
      .filter(r => r.user_id === userId)
      .map(r => {
        const book = store.books.find(b => b.id === r.book_id);
        const copy = store.book_copies.find(c => c.id === r.allocated_copy_id);
        return {
          ...r,
          book_title: book ? book.title : 'Unknown Title',
          book_author: book ? book.author : '',
          book_cover: book ? book.cover_image_url : '',
          shelf_location: copy ? copy.shelf_location : 'Circulation Desk Reserve Shelf',
          barcode: copy ? copy.barcode : ''
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json({ success: true, reservations: userReservations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/reservations/:id/cancel - Student cancels reservation
router.post('/:id/cancel', async (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ success: false, message: 'userId is required' });
  }

  try {
    const result = await cancelReservation(req.params.id, userId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
