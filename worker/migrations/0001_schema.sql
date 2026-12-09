-- BookNest Cloudflare D1 (SQLite) Schema
-- Converted from supabase/schema.sql

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password TEXT, -- Seed/development fallback
  password_hash TEXT, -- WebCrypto PBKDF2-SHA256 hash
  role TEXT NOT NULL DEFAULT 'STUDENT', -- 'STUDENT', 'LIBRARIAN', 'ADMIN', 'GUEST'
  student_id TEXT UNIQUE,
  department TEXT,
  max_reservations INTEGER DEFAULT 3,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 2. BOOKS (Catalog Titles)
CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  isbn TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  subject TEXT NOT NULL,
  edition TEXT,
  publisher TEXT,
  cover_image_url TEXT,
  description TEXT,
  total_copies INTEGER DEFAULT 1,
  available_copies INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 3. BOOK COPIES (Physical Inventory Items)
CREATE TABLE IF NOT EXISTS book_copies (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  barcode TEXT UNIQUE NOT NULL,
  shelf_location TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'ON_HOLD', 'ISSUED', 'MAINTENANCE', 'LOST'
  current_due_date TEXT,
  issued_to_user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  issued_at TEXT,
  version INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 4. RESERVATIONS (Holds & Pickups)
CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  allocated_copy_id TEXT REFERENCES book_copies(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_PICKUP', -- 'PENDING_PICKUP', 'COMPLETED', 'CANCELLED', 'EXPIRED'
  pickup_deadline TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT
);

-- 5. WAITLIST ENTRIES (FIFO Queue)
CREATE TABLE IF NOT EXISTS waitlist_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'QUEUED', -- 'QUEUED', 'OFFERED', 'CONVERTED', 'EXPIRED', 'CANCELLED'
  claim_deadline TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 6. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'GENERAL', -- 'HOLD_READY', 'WAITLIST_OFFER', 'EXPIRY_WARNING', 'RETURNED', 'GENERAL'
  created_at TEXT DEFAULT (datetime('now'))
);

-- 7. AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 8. SYSTEM SETTINGS
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_book_copies_book_status ON book_copies(book_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_user_status ON reservations(user_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_status_deadline ON reservations(status, pickup_deadline);
CREATE INDEX IF NOT EXISTS idx_waitlist_book_status_created ON waitlist_entries(book_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_waitlist_user_status ON waitlist_entries(user_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at);
