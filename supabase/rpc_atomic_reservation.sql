-- BookNest Supabase Atomic Database Functions (RPC)
-- Run this in your Supabase SQL Editor after running schema.sql

-- 1. ATOMIC PLACE RESERVATION (Prevents Race Conditions and Double-Booking)
CREATE OR REPLACE FUNCTION place_reservation_atomic(
  p_user_id UUID,
  p_book_id UUID,
  p_pickup_hours INT DEFAULT 48
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_active_holds INT;
  v_existing_hold INT;
  v_copy_id UUID;
  v_copy_shelf TEXT;
  v_reservation_id UUID;
  v_deadline TIMESTAMPTZ;
  v_book_title TEXT;
BEGIN
  -- 1. Verify user's active reservation count
  SELECT COUNT(*) INTO v_active_holds
  FROM public.reservations
  WHERE user_id = p_user_id AND status = 'PENDING_PICKUP';

  IF v_active_holds >= 3 THEN
    RAISE EXCEPTION 'Active reservation limit of 3 reached.';
  END IF;

  -- 2. Prevent duplicate active reservations for the exact same book
  SELECT COUNT(*) INTO v_existing_hold
  FROM public.reservations
  WHERE user_id = p_user_id AND book_id = p_book_id AND status = 'PENDING_PICKUP';

  IF v_existing_hold > 0 THEN
    RAISE EXCEPTION 'You already have an active reservation for this book.';
  END IF;

  -- 3. Select & lock first available copy (FOR UPDATE SKIP LOCKED eliminates race conditions)
  SELECT id, shelf_location INTO v_copy_id, v_copy_shelf
  FROM public.book_copies
  WHERE book_id = p_book_id AND status = 'AVAILABLE'
  ORDER BY created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF v_copy_id IS NULL THEN
    RAISE EXCEPTION 'No physical copies currently available. You may join the waitlist.';
  END IF;

  -- 4. Mark copy as ON_HOLD
  UPDATE public.book_copies
  SET status = 'ON_HOLD', updated_at = NOW(), version = version + 1
  WHERE id = v_copy_id;

  -- Recalculate available copies on book
  UPDATE public.books
  SET available_copies = (
    SELECT COUNT(*) FROM public.book_copies WHERE book_id = p_book_id AND status = 'AVAILABLE'
  )
  WHERE id = p_book_id
  RETURNING title INTO v_book_title;

  -- 5. Calculate pickup deadline & insert reservation
  v_deadline := NOW() + (p_pickup_hours || ' hours')::INTERVAL;
  INSERT INTO public.reservations (
    user_id,
    book_id,
    allocated_copy_id,
    status,
    pickup_deadline
  )
  VALUES (
    p_user_id,
    p_book_id,
    v_copy_id,
    'PENDING_PICKUP',
    v_deadline
  )
  RETURNING id INTO v_reservation_id;

  -- 6. Trigger In-App Notification
  INSERT INTO public.notifications (
    user_id,
    title,
    message,
    type
  )
  VALUES (
    p_user_id,
    'Reservation Confirmed: ' || v_book_title,
    'Your copy is reserved at shelf location: ' || v_copy_shelf || '. Please pick it up before ' || to_char(v_deadline, 'YYYY-MM-DD HH24:MI') || '.',
    'HOLD_READY'
  );

  RETURN jsonb_build_object(
    'success', true,
    'reservation_id', v_reservation_id,
    'copy_id', v_copy_id,
    'shelf_location', v_copy_shelf,
    'pickup_deadline', v_deadline,
    'book_title', v_book_title
  );
END;
$$;


-- 2. ATOMIC PROCESS BOOK RETURN & WAITLIST CASCADE
CREATE OR REPLACE FUNCTION process_book_return_cascade(
  p_copy_id UUID,
  p_claim_hours INT DEFAULT 24
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_book_id UUID;
  v_book_title TEXT;
  v_shelf TEXT;
  v_next_waitlist_id UUID;
  v_next_user_id UUID;
  v_claim_deadline TIMESTAMPTZ;
BEGIN
  -- 1. Fetch copy details
  SELECT book_id, shelf_location INTO v_book_id, v_shelf
  FROM public.book_copies
  WHERE id = p_copy_id;

  IF v_book_id IS NULL THEN
    RAISE EXCEPTION 'Book copy not found.';
  END IF;

  SELECT title INTO v_book_title FROM public.books WHERE id = v_book_id;

  -- 2. Clear any active loan / due date on the copy
  UPDATE public.book_copies
  SET current_due_date = NULL, updated_at = NOW()
  WHERE id = p_copy_id;

  -- 3. Check for next queued waitlist candidate (FIFO order)
  SELECT id, user_id INTO v_next_waitlist_id, v_next_user_id
  FROM public.waitlist_entries
  WHERE book_id = v_book_id AND status = 'QUEUED'
  ORDER BY created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF v_next_waitlist_id IS NOT NULL THEN
    -- Student in waitlist! Place copy on reserve for them with claim window
    v_claim_deadline := NOW() + (p_claim_hours || ' hours')::INTERVAL;

    UPDATE public.book_copies
    SET status = 'ON_HOLD', updated_at = NOW(), version = version + 1
    WHERE id = p_copy_id;

    UPDATE public.waitlist_entries
    SET status = 'OFFERED', claim_deadline = v_claim_deadline
    WHERE id = v_next_waitlist_id;

    -- Notify waitlisted student
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      type
    )
    VALUES (
      v_next_user_id,
      'Waitlist Alert: ' || v_book_title || ' is Ready!',
      'A copy has been returned. You have ' || p_claim_hours || ' hours (until ' || to_char(v_claim_deadline, 'YYYY-MM-DD HH24:MI') || ') to confirm your reservation.',
      'WAITLIST_OFFER'
    );

    RETURN jsonb_build_object(
      'success', true,
      'status', 'OFFERED_TO_WAITLIST',
      'waitlist_id', v_next_waitlist_id,
      'offered_to_user_id', v_next_user_id,
      'claim_deadline', v_claim_deadline
    );
  ELSE
    -- No waitlist candidates; copy becomes AVAILABLE immediately
    UPDATE public.book_copies
    SET status = 'AVAILABLE', updated_at = NOW(), version = version + 1
    WHERE id = p_copy_id;

    -- Recalculate available copies on book
    UPDATE public.books
    SET available_copies = (
      SELECT COUNT(*) FROM public.book_copies WHERE book_id = v_book_id AND status = 'AVAILABLE'
    )
    WHERE id = v_book_id;

    RETURN jsonb_build_object(
      'success', true,
      'status', 'AVAILABLE',
      'copy_id', p_copy_id
    );
  END IF;
END;
$$;


-- 3. ATOMIC CANCEL RESERVATION
CREATE OR REPLACE FUNCTION cancel_reservation_atomic(
  p_reservation_id UUID,
  p_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_copy_id UUID;
  v_status TEXT;
  v_book_id UUID;
BEGIN
  SELECT allocated_copy_id, status, book_id INTO v_copy_id, v_status, v_book_id
  FROM public.reservations
  WHERE id = p_reservation_id AND user_id = p_user_id;

  IF v_copy_id IS NULL OR v_status != 'PENDING_PICKUP' THEN
    RAISE EXCEPTION 'Active reservation not found or cannot be cancelled.';
  END IF;

  -- Mark reservation cancelled
  UPDATE public.reservations
  SET status = 'CANCELLED', completed_at = NOW()
  WHERE id = p_reservation_id;

  -- Cascade copy to waitlist or make available
  PERFORM process_book_return_cascade(v_copy_id);

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Reservation cancelled successfully.'
  );
END;
$$;
