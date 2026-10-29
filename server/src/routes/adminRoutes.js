import { Router } from 'express';
import { store } from '../store/mockStore.js';
import { isLiveSupabase, supabase } from '../supabase.js';
import { runExpirySweep } from '../services/cronWorker.js';

const router = Router();

// GET /api/admin/stats - System health and usage statistics
router.get('/stats', async (req, res) => {
  try {
    if (isLiveSupabase) {
      const [booksRes, copiesRes, resRes, waitRes] = await Promise.all([
        supabase.from('books').select('id', { count: 'exact', head: true }),
        supabase.from('book_copies').select('status'),
        supabase.from('reservations').select('id', { count: 'exact', head: true }).eq('status', 'PENDING_PICKUP'),
        supabase.from('waitlist_entries').select('id', { count: 'exact', head: true }).in('status', ['QUEUED', 'OFFERED'])
      ]);

      const copies = copiesRes.data || [];
      const totalBooks = booksRes.count || 0;
      const totalCopies = copies.length;
      const availableCopies = copies.filter(c => c.status === 'AVAILABLE').length;
      const onHoldCopies = copies.filter(c => c.status === 'ON_HOLD').length;
      const issuedCopies = copies.filter(c => c.status === 'ISSUED').length;
      const activeHolds = resRes.count || 0;
      const queuedWaitlists = waitRes.count || 0;

      return res.json({
        success: true,
        stats: {
          totalBooks,
          totalCopies,
          availableCopies,
          onHoldCopies,
          issuedCopies,
          activeHolds,
          queuedWaitlists
        }
      });
    }

    const totalBooks = store.books.length;
    const totalCopies = store.book_copies.length;
    const availableCopies = store.book_copies.filter(c => c.status === 'AVAILABLE').length;
    const onHoldCopies = store.book_copies.filter(c => c.status === 'ON_HOLD').length;
    const issuedCopies = store.book_copies.filter(c => c.status === 'ISSUED').length;
    const activeHolds = store.reservations.filter(r => r.status === 'PENDING_PICKUP').length;
    const queuedWaitlists = store.waitlist_entries.filter(w => ['QUEUED', 'OFFERED'].includes(w.status)).length;

    res.json({
      success: true,
      stats: {
        totalBooks,
        totalCopies,
        availableCopies,
        onHoldCopies,
        issuedCopies,
        activeHolds,
        queuedWaitlists
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/settings - Get institutional policies
router.get('/settings', async (req, res) => {
  try {
    if (isLiveSupabase) {
      const { data } = await supabase.from('system_settings').select('*');
      const settings = {};
      (data || []).forEach(row => {
        settings[row.key] = Number(row.value) || row.value;
      });
      return res.json({ success: true, settings });
    }

    res.json({ success: true, settings: store.system_settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/settings - Update policies
router.post('/settings', async (req, res) => {
  const { pickup_window_hours, waitlist_claim_hours, max_active_reservations } = req.body;

  try {
    if (isLiveSupabase) {
      const updates = [];
      if (pickup_window_hours !== undefined) updates.push({ key: 'pickup_window_hours', value: String(pickup_window_hours) });
      if (waitlist_claim_hours !== undefined) updates.push({ key: 'waitlist_claim_hours', value: String(waitlist_claim_hours) });
      if (max_active_reservations !== undefined) updates.push({ key: 'max_active_reservations', value: String(max_active_reservations) });

      for (const item of updates) {
        await supabase.from('system_settings').upsert(item);
      }

      return res.json({ success: true, message: 'Settings saved in Supabase.' });
    }

    if (pickup_window_hours !== undefined) store.system_settings.pickup_window_hours = Number(pickup_window_hours);
    if (waitlist_claim_hours !== undefined) store.system_settings.waitlist_claim_hours = Number(waitlist_claim_hours);
    if (max_active_reservations !== undefined) store.system_settings.max_active_reservations = Number(max_active_reservations);

    res.json({ success: true, settings: store.system_settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/sweep - Manually trigger reservation expiry sweeper
router.post('/sweep', async (req, res) => {
  const result = await runExpirySweep();
  res.json({ success: true, message: 'Reservation and waitlist sweep completed.', result });
});

export default router;
