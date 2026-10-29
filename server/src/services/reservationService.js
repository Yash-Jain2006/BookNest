import { isLiveSupabase, supabase } from '../supabase.js';
import { store } from '../store/mockStore.js';
import { processBookReturn } from './waitlistService.js';

export async function createReservation(userId, bookId, pickupHours = 48) {
  if (isLiveSupabase) {
    const { data, error } = await supabase.rpc('place_reservation_atomic', {
      p_user_id: userId,
      p_book_id: bookId,
      p_pickup_hours: pickupHours
    });

    if (error) {
      throw new Error(error.message);
    }
    return data;
  }

  // --- Zero-Setup In-Memory Mode ---
  // 1. Check user active reservation count
  const activeCount = store.reservations.filter(
    r => r.user_id === userId && r.status === 'PENDING_PICKUP'
  ).length;

  const maxAllowed = store.system_settings.max_active_reservations || 3;
  if (activeCount >= maxAllowed) {
    throw new Error(`Active reservation limit of ${maxAllowed} reached.`);
  }

  // 2. Prevent duplicate active reservations for same title
  const duplicate = store.reservations.find(
    r => r.user_id === userId && r.book_id === bookId && r.status === 'PENDING_PICKUP'
  );
  if (duplicate) {
    throw new Error('You already have an active reservation for this book.');
  }

  // 3. Atomically find and claim an available physical copy
  const copy = store.book_copies.find(
    c => c.book_id === bookId && c.status === 'AVAILABLE'
  );

  if (!copy) {
    throw new Error('No physical copies currently available. You may join the waitlist.');
  }

  // 4. Update copy to ON_HOLD
  copy.status = 'ON_HOLD';

  // Recalculate book available count
  const book = store.books.find(b => b.id === bookId);
  if (book) {
    book.available_copies = store.book_copies.filter(
      c => c.book_id === bookId && c.status === 'AVAILABLE'
    ).length;
  }

  // 5. Create reservation with 48h deadline
  const pickupDeadline = new Date(Date.now() + pickupHours * 60 * 60 * 1000).toISOString();
  const reservation = {
    id: 'res-' + Math.random().toString(36).substring(2, 9),
    user_id: userId,
    book_id: bookId,
    allocated_copy_id: copy.id,
    status: 'PENDING_PICKUP',
    pickup_deadline: pickupDeadline,
    created_at: new Date().toISOString()
  };

  store.reservations.push(reservation);

  // 6. In-App Notification
  store.notifications.push({
    id: 'notif-' + Math.random().toString(36).substring(2, 9),
    user_id: userId,
    title: `Reservation Confirmed: ${book ? book.title : 'Book'}`,
    message: `Your copy is reserved at ${copy.shelf_location}. Pickup before ${new Date(pickupDeadline).toLocaleString()}.`,
    type: 'HOLD_READY',
    read: false,
    created_at: new Date().toISOString()
  });

  return {
    success: true,
    reservation_id: reservation.id,
    copy_id: copy.id,
    shelf_location: copy.shelf_location,
    pickup_deadline: pickupDeadline,
    book_title: book ? book.title : ''
  };
}

export async function cancelReservation(reservationId, userId) {
  if (isLiveSupabase) {
    const { data, error } = await supabase.rpc('cancel_reservation_atomic', {
      p_reservation_id: reservationId,
      p_user_id: userId
    });
    if (error) throw new Error(error.message);
    return data;
  }

  const reservation = store.reservations.find(
    r => r.id === reservationId && r.user_id === userId
  );

  if (!reservation || reservation.status !== 'PENDING_PICKUP') {
    throw new Error('Active reservation not found or cannot be cancelled.');
  }

  reservation.status = 'CANCELLED';
  reservation.completed_at = new Date().toISOString();

  // Cascade the freed copy to next waitlisted student or mark available
  if (reservation.allocated_copy_id) {
    await processBookReturn(reservation.allocated_copy_id);
  }

  return { success: true, message: 'Reservation cancelled successfully.' };
}
