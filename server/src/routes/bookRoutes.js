import { Router } from 'express';
import { store } from '../store/mockStore.js';
import { isLiveSupabase, supabase } from '../supabase.js';

const router = Router();

// GET /api/books - Search, filter, and fetch catalog titles
router.get('/', async (req, res) => {
  const { search = '', subject = '', availableOnly = 'false' } = req.query;

  try {
    let rawBooks = [];
    let rawCopies = [];
    let rawWaitlist = [];

    if (isLiveSupabase) {
      const [bRes, cRes, wRes] = await Promise.all([
        supabase.from('books').select('*'),
        supabase.from('book_copies').select('*'),
        supabase.from('waitlist_entries').select('*').in('status', ['QUEUED', 'OFFERED'])
      ]);
      rawBooks = bRes.data || [];
      rawCopies = cRes.data || [];
      rawWaitlist = wRes.data || [];
    } else {
      rawBooks = store.books;
      rawCopies = store.book_copies;
      rawWaitlist = store.waitlist_entries.filter(w => ['QUEUED', 'OFFERED'].includes(w.status));
    }

    let results = rawBooks.map(book => {
      const copies = rawCopies.filter(c => c.book_id === book.id);
      const available = copies.filter(c => c.status === 'AVAILABLE').length;

      // Earliest estimated return date
      const issuedCopies = copies
        .filter(c => c.status === 'ISSUED' && c.current_due_date)
        .sort((a, b) => new Date(a.current_due_date) - new Date(b.current_due_date));

      const estimatedAvailable = issuedCopies.length > 0 ? issuedCopies[0].current_due_date : null;
      const waitlistCount = rawWaitlist.filter(w => w.book_id === book.id).length;

      return {
        ...book,
        total_copies: copies.length,
        available_copies: available,
        estimated_available: estimatedAvailable,
        waitlist_count: waitlistCount,
        copies
      };
    });

    // Query filter
    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(b => 
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.subject.toLowerCase().includes(q)
      );
    }

    // Subject filter
    if (subject && subject !== 'All') {
      results = results.filter(b => b.subject === subject);
    }

    // Available only
    if (availableOnly === 'true') {
      results = results.filter(b => b.available_copies > 0);
    }

    res.json({ success: true, count: results.length, books: results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/books/:id - Full details with copy inventory and shelf breakdown
router.get('/:id', async (req, res) => {
  try {
    let book = null;
    let copies = [];
    let waitlist = [];

    if (isLiveSupabase) {
      const [bRes, cRes, wRes] = await Promise.all([
        supabase.from('books').select('*').eq('id', req.params.id).maybeSingle(),
        supabase.from('book_copies').select('*').eq('book_id', req.params.id),
        supabase.from('waitlist_entries').select('*').eq('book_id', req.params.id).in('status', ['QUEUED', 'OFFERED'])
      ]);
      book = bRes.data;
      copies = cRes.data || [];
      waitlist = wRes.data || [];
    } else {
      book = store.books.find(b => b.id === req.params.id);
      copies = store.book_copies.filter(c => c.book_id === req.params.id);
      waitlist = store.waitlist_entries.filter(w => w.book_id === req.params.id && ['QUEUED', 'OFFERED'].includes(w.status));
    }

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const available = copies.filter(c => c.status === 'AVAILABLE').length;

    res.json({
      success: true,
      book: {
        ...book,
        total_copies: copies.length,
        available_copies: available,
        waitlist_count: waitlist.length,
        copies
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
