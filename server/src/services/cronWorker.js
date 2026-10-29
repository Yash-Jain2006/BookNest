import cron from 'node-cron';
import { store } from '../store/mockStore.js';
import { processBookReturn } from './waitlistService.js';

export function startCronWorker() {
  console.log('⏰ BookNest In-Process Expiry Worker initialized (runs every 5 minutes)');

  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    await runExpirySweep();
  });
}

export async function runExpirySweep() {
  const now = new Date();
  let expiredHoldCount = 0;
  let expiredWaitlistCount = 0;

  // 1. Sweep expired reservations (student didn't pick up within 48h SLA)
  for (const res of store.reservations) {
    if (res.status === 'PENDING_PICKUP' && new Date(res.pickup_deadline) < now) {
      res.status = 'EXPIRED';
      res.completed_at = now.toISOString();
      expiredHoldCount++;

      // Free copy or pass to next waitlisted student
      if (res.allocated_copy_id) {
        await processBookReturn(res.allocated_copy_id);
      }

      store.notifications.push({
        id: 'notif-' + Math.random().toString(36).substring(2, 9),
        user_id: res.user_id,
        title: 'Reservation Expired',
        message: 'The 48-hour pickup window has elapsed. Your reservation has been released.',
        type: 'EXPIRY_WARNING',
        read: false,
        created_at: now.toISOString()
      });
    }
  }

  // 2. Sweep expired waitlist offers (student didn't claim within 24h offer window)
  for (const entry of store.waitlist_entries) {
    if (entry.status === 'OFFERED' && entry.claim_deadline && new Date(entry.claim_deadline) < now) {
      entry.status = 'EXPIRED';
      expiredWaitlistCount++;

      // Find the copy that was reserved for this book and cascade to the next person
      const copy = store.book_copies.find(
        c => c.book_id === entry.book_id && c.status === 'ON_HOLD'
      );
      if (copy) {
        await processBookReturn(copy.id);
      }
    }
  }

  if (expiredHoldCount > 0 || expiredWaitlistCount > 0) {
    console.log(`[ExpiryWorker] Swept: ${expiredHoldCount} expired reservations, ${expiredWaitlistCount} expired waitlist offers.`);
  }

  return { expiredHoldCount, expiredWaitlistCount };
}
