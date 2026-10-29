import { Router } from 'express';
import { store } from '../store/mockStore.js';
import { isLiveSupabase, supabase } from '../supabase.js';
import { joinWaitlist, claimWaitlistOffer } from '../services/waitlistService.js';

const router = Router();

// POST /api/waitlist - Student joins waitlist for an unavailable title
router.post('/', async (req, res) => {
  const { userId, bookId } = req.body;
  if (!userId || !bookId) {
    return res.status(400).json({ success: false, message: 'userId and bookId are required' });
  }

  try {
    const entry = await joinWaitlist(userId, bookId);
    res.status(201).json({ success: true, entry });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// GET /api/waitlist/user/:userId - Fetch active queue entries and position
router.get('/user/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    if (isLiveSupabase) {
      const { data: userEntries, error } = await supabase
        .from('waitlist_entries')
        .select(`
          id,
          user_id,
          book_id,
          status,
          claim_deadline,
          created_at,
          books (title, author, cover_image_url)
        `)
        .eq('user_id', userId)
        .in('status', ['QUEUED', 'OFFERED']);

      if (error) throw new Error(error.message);

      // Fetch all queued entries to calculate positions
      const { data: allQueued } = await supabase
        .from('waitlist_entries')
        .select('id, book_id, created_at')
        .eq('status', 'QUEUED')
        .order('created_at', { ascending: true });

      const formatted = (userEntries || []).map(w => {
        const bookQueue = (allQueued || []).filter(e => e.book_id === w.book_id);
        const idx = bookQueue.findIndex(e => e.id === w.id);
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
          book_title: w.books?.title || 'Book Title',
          book_author: w.books?.author || '',
          book_cover: w.books?.cover_image_url || ''
        };
      });

      return res.json({ success: true, entries: formatted });
    }

    // Mock Store fallback
    const entries = store.waitlist_entries
      .filter(w => w.user_id === userId && ['QUEUED', 'OFFERED'].includes(w.status))
      .map(w => {
        const book = store.books.find(b => b.id === w.book_id);
        const allQueuedForBook = store.waitlist_entries
          .filter(entry => entry.book_id === w.book_id && entry.status === 'QUEUED')
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

        const positionIndex = allQueuedForBook.findIndex(entry => entry.id === w.id);
        const position = positionIndex >= 0 ? positionIndex + 1 : 1;

        return {
          ...w,
          position,
          total_waiting: allQueuedForBook.length,
          book_title: book ? book.title : 'Book Title',
          book_author: book ? book.author : '',
          book_cover: book ? book.cover_image_url : ''
        };
      });

    res.json({ success: true, entries });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/waitlist/:id/claim - Claim an offered copy
router.post('/:id/claim', async (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ success: false, message: 'userId is required' });
  }

  try {
    const result = await claimWaitlistOffer(req.params.id, userId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
