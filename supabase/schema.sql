-- BookNest Supabase Database Schema (PostgreSQL)
-- Run this in your Supabase SQL Editor (https://app.supabase.com)

-- 1. PROFILES (Extends Supabase auth.users or standalone accounts)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password TEXT, -- Test/development password
  password_hash TEXT, -- Bcrypt hashed password
  role TEXT NOT NULL DEFAULT 'STUDENT', -- 'STUDENT', 'LIBRARIAN', 'ADMIN', 'GUEST'
  student_id TEXT UNIQUE,
  department TEXT,
  max_reservations INT DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. BOOKS (Catalog Titles)
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  subject TEXT NOT NULL,
  edition TEXT,
  publisher TEXT,
  cover_image_url TEXT,
  description TEXT,
  total_copies INT DEFAULT 1,
  available_copies INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BOOK COPIES (Physical Inventory Items)
CREATE TABLE IF NOT EXISTS public.book_copies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  barcode TEXT UNIQUE NOT NULL,
  shelf_location TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'ON_HOLD', 'ISSUED', 'MAINTENANCE', 'LOST'
  current_due_date TIMESTAMPTZ,
  version INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. RESERVATIONS (Holds & Pickups)
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  allocated_copy_id UUID REFERENCES public.book_copies(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_PICKUP', -- 'PENDING_PICKUP', 'COMPLETED', 'CANCELLED', 'EXPIRED'
  pickup_deadline TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 5. WAITLIST ENTRIES (FIFO Queue)
CREATE TABLE IF NOT EXISTS public.waitlist_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'QUEUED', -- 'QUEUED', 'OFFERED', 'CONVERTED', 'EXPIRED', 'CANCELLED'
  claim_deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  type TEXT NOT NULL DEFAULT 'GENERAL', -- 'HOLD_READY', 'WAITLIST_OFFER', 'EXPIRY_WARNING', 'RETURNED'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. SYSTEM SETTINGS
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default Settings
INSERT INTO public.system_settings (key, value, description)
VALUES 
  ('pickup_window_hours', '48', 'Default hours a student has to pick up a reserved book'),
  ('waitlist_claim_hours', '24', 'Hours a waitlisted student has to claim an offered book copy'),
  ('max_active_reservations', '3', 'Maximum active reservations per student')
ON CONFLICT (key) DO NOTHING;

-- Enable Realtime Replication for instant client updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.book_copies;
ALTER PUBLICATION supabase_realtime ADD TABLE public.books;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reservations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Enable Row Level Security (RLS) with safe default policies
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_copies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Permissive policies for catalog read & app access
CREATE POLICY "Allow public read on books" ON public.books FOR SELECT USING (true);
CREATE POLICY "Allow public read on book copies" ON public.book_copies FOR SELECT USING (true);
CREATE POLICY "Allow public read on system settings" ON public.system_settings FOR SELECT USING (true);
CREATE POLICY "Allow access on profiles" ON public.profiles FOR ALL USING (true);
CREATE POLICY "Allow access on reservations" ON public.reservations FOR ALL USING (true);
CREATE POLICY "Allow access on waitlists" ON public.waitlist_entries FOR ALL USING (true);
CREATE POLICY "Allow access on notifications" ON public.notifications FOR ALL USING (true);
CREATE POLICY "Allow access on audit logs" ON public.audit_logs FOR ALL USING (true);

