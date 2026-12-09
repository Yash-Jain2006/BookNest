import { Hono } from 'hono';

const bookRoutes = new Hono();

// GET /api/books - Search, filter, and fetch catalog titles
bookRoutes.get('/', async (c) => {
  const search = c.req.query('search') || '';
  const subject = c.req.query('subject') || '';
  const availableOnly = c.req.query('availableOnly') || 'false';

  try {
    const [booksRes, copiesRes, waitlistRes] = await Promise.all([
      c.env.DB.prepare(`SELECT * FROM books`).all(),
      c.env.DB.prepare(`SELECT * FROM book_copies`).all(),
      c.env.DB
        .prepare(`SELECT * FROM waitlist_entries WHERE status IN ('QUEUED', 'OFFERED')`)
        .all()
    ]);

    const rawBooks = booksRes.results || [];
    const rawCopies = copiesRes.results || [];
    const rawWaitlist = waitlistRes.results || [];

    let results = rawBooks.map((book) => {
      const copies = rawCopies.filter((cp) => cp.book_id === book.id);
      const available = copies.filter((cp) => cp.status === 'AVAILABLE').length;

      const issuedCopies = copies
        .filter((cp) => cp.status === 'ISSUED' && cp.current_due_date)
        .sort((a, b) => new Date(a.current_due_date) - new Date(b.current_due_date));

      const estimatedAvailable = issuedCopies.length > 0 ? issuedCopies[0].current_due_date : null;
      const waitlistCount = rawWaitlist.filter((w) => w.book_id === book.id).length;

      return {
        ...book,
        total_copies: copies.length,
        available_copies: available,
        estimated_available: estimatedAvailable,
        waitlist_count: waitlistCount,
        copies
      };
    });

    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q) ||
          b.subject.toLowerCase().includes(q)
      );
    }

    if (subject && subject !== 'All') {
      results = results.filter((b) => b.subject === subject);
    }

    if (availableOnly === 'true') {
      results = results.filter((b) => b.available_copies > 0);
    }

    return c.json({ success: true, count: results.length, books: results });
  } catch (err) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// GET /api/books/:id - Full details with copy inventory and shelf breakdown
bookRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');

  try {
    const [book, copiesRes, waitlistRes] = await Promise.all([
      c.env.DB.prepare(`SELECT * FROM books WHERE id = ?`).bind(id).first(),
      c.env.DB.prepare(`SELECT * FROM book_copies WHERE book_id = ?`).bind(id).all(),
      c.env.DB
        .prepare(
          `SELECT * FROM waitlist_entries WHERE book_id = ? AND status IN ('QUEUED', 'OFFERED')`
        )
        .bind(id)
        .all()
    ]);

    if (!book) {
      return c.json({ success: false, message: 'Book not found' }, 404);
    }

    const copies = copiesRes.results || [];
    const waitlist = waitlistRes.results || [];
    const available = copies.filter((cp) => cp.status === 'AVAILABLE').length;

    return c.json({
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
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default bookRoutes;
