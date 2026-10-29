import { isLiveSupabase, supabase } from '../supabase.js';
import { store } from '../store/mockStore.js';

export async function joinWaitlist(userId, bookId) {
  if (isLiveSupabase) {
    const { data: existing } = await supabase
      .from('waitlist_entries')
      .select('id')
      .eq('user_id', userId)
      .eq('book_id', bookId)
      .in('status', ['QUEUED', 'OFFERED'])
      .maybeSingle();

    if (existing) throw new Error('You are already on the waitlist for this title.');

    const { data, error } = await supabase
      .from('waitlist_entries')
      .insert({ user_id: userId, book_id: bookId, status: 'QUEUED' })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  // Local Store
  const existing = store.waitlist_entries.find(
    w => w.user_id === userId && w.book_id === bookId && ['QUEUED', 'OFFERED'].includes(w.status)
  );
  if (existing) throw new Error('You are already on the waitlist for this title.');

  const entry = {
    id: 'w-' + Math.random().toString(36).substring(2, 9),
    user_id: userId,
    book_id: bookId,
    status: 'QUEUED',
    claim_deadline: null,
    created_at: new Date().toISOString()
  };

  store.waitlist_entries.push(entry);

  const book = store.books.find(b => b.id === bookId);
  store.notifications.push({
    id: 'notif-' + Math.random().toString(36).substring(2, 9),
    user_id: userId,
    title: `Joined Waitlist: ${book ? book.title : 'Book'}`,
    message: 'You have been added to the reservation queue. You will be alerted the moment a copy is checked in.',
    type: 'GENERAL',
    read: false,
    created_at: new Date().toISOString()
  });

  return entry;
}

export async function processBookReturn(copyId, claimHours = 24) {
  if (isLiveSupabase) {
    const { data, error } = await supabase.rpc('process_book_return_cascade', {
      p_copy_id: copyId,
      p_claim_hours: claimHours
    });
    if (error) throw new Error(error.message);
    return data;
  }

  const copy = store.book_copies.find(c => c.id === copyId);
  if (!copy) throw new Error('Book copy not found.');

  copy.current_due_date = null;
  copy.issued_to_user_id = null;
  copy.issued_at = null;
  const book = store.books.find(b => b.id === copy.book_id);

  // Check for next student in waitlist (FIFO)
  const nextCandidate = store.waitlist_entries
    .filter(w => w.book_id === copy.book_id && w.status === 'QUEUED')
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))[0];

  if (nextCandidate) {
    copy.status = 'ON_HOLD';
    nextCandidate.status = 'OFFERED';
    nextCandidate.claim_deadline = new Date(Date.now() + claimHours * 60 * 60 * 1000).toISOString();

    store.notifications.push({
      id: 'notif-' + Math.random().toString(36).substring(2, 9),
      user_id: nextCandidate.user_id,
      title: `Waitlist Alert: ${book ? book.title : 'Book'} is Ready!`,
      message: `A copy was checked in. You have ${claimHours} hours to confirm your reservation before it passes to the next person.`,
      type: 'WAITLIST_OFFER',
      read: false,
      created_at: new Date().toISOString()
    });

    return {
      success: true,
      status: 'OFFERED_TO_WAITLIST',
      offered_to: nextCandidate.user_id,
      claim_deadline: nextCandidate.claim_deadline
    };
  }

  // No waitlist candidates; copy becomes AVAILABLE immediately
  copy.status = 'AVAILABLE';
  if (book) {
    book.available_copies = store.book_copies.filter(
      c => c.book_id === copy.book_id && c.status === 'AVAILABLE'
    ).length;
  }

  return { success: true, status: 'AVAILABLE', copy_id: copyId };
}

export async function claimWaitlistOffer(waitlistId, userId) {
  const entry = store.waitlist_entries.find(
    w => w.id === waitlistId && w.user_id === userId && w.status === 'OFFERED'
  );

  if (!entry) throw new Error('Valid waitlist offer not found or expired.');

  // Find the copy reserved for this book
  const copy = store.book_copies.find(
    c => c.book_id === entry.book_id && c.status === 'ON_HOLD'
  );

  if (!copy) throw new Error('Reserved copy not found.');

  entry.status = 'CONVERTED';

  const pickupDeadline = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const reservation = {
    id: 'res-' + Math.random().toString(36).substring(2, 9),
    user_id: userId,
    book_id: entry.book_id,
    allocated_copy_id: copy.id,
    status: 'PENDING_PICKUP',
    pickup_deadline: pickupDeadline,
    created_at: new Date().toISOString()
  };

  store.reservations.push(reservation);

  const book = store.books.find(b => b.id === entry.book_id);
  store.notifications.push({
    id: 'notif-' + Math.random().toString(36).substring(2, 9),
    user_id: userId,
    title: `Pickup Pass Generated: ${book ? book.title : 'Book'}`,
    message: `Your reservation is ready. Pick up at ${copy.shelf_location} within 48 hours.`,
    type: 'HOLD_READY',
    read: false,
    created_at: new Date().toISOString()
  });

  return { success: true, reservation };
}
