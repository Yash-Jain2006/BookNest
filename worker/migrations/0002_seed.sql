-- BookNest D1 Seed Data
-- Converted from supabase/seed.sql + schema.sql default settings

-- Default System Settings
INSERT OR IGNORE INTO system_settings (key, value, description)
VALUES
  ('pickup_window_hours', '48', 'Default hours a student has to pick up a reserved book'),
  ('waitlist_claim_hours', '24', 'Hours a waitlisted student has to claim an offered book copy'),
  ('max_active_reservations', '3', 'Maximum active reservations per student');

-- Test Profiles
INSERT OR IGNORE INTO profiles (id, email, password, name, role, student_id, department)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'student@booknest.edu', 'student123', 'Alex Rivera', 'STUDENT', 'CS-2024-001', 'Computer Science'),
  ('22222222-2222-2222-2222-222222222222', 'maria@booknest.edu', 'student123', 'Maria Chen', 'STUDENT', 'EC-2024-042', 'Electronics'),
  ('55555555-5555-5555-5555-555555555555', 'rohan.verma@booknest.edu', 'student123', 'Rohan Verma', 'STUDENT', 'EN2024CS105', 'Computer Science'),
  ('66666666-6666-6666-6666-666666666666', 'priya.sharma@booknest.edu', 'student123', 'Priya Sharma', 'STUDENT', 'SCH-2023-8841', 'Information Technology'),
  ('77777777-7777-7777-7777-777777777777', 'aryan.gupta@booknest.edu', 'student123', 'Aryan Gupta', 'STUDENT', 'EN2024EC012', 'Electronics & Communication'),
  ('88888888-8888-8888-8888-888888888888', 'sneha.patel@booknest.edu', 'student123', 'Sneha Patel', 'STUDENT', 'SCH-2024-9102', 'Mechanical Engineering'),
  ('33333333-3333-3333-3333-333333333333', 'librarian@booknest.edu', 'lib123', 'Dr. Eleanor Vance', 'LIBRARIAN', NULL, 'Central Library Desk'),
  ('44444444-4444-4444-4444-444444444444', 'admin@booknest.edu', 'admin123', 'Chief Systems Admin', 'ADMIN', NULL, 'Library IT');

-- Books
INSERT OR IGNORE INTO books (id, isbn, title, author, subject, edition, publisher, cover_image_url, description, total_copies, available_copies)
VALUES
  (
    'a0000000-0000-0000-0000-000000000001',
    '978-0132350884',
    'Clean Code: A Handbook of Agile Software Craftsmanship',
    'Robert C. Martin',
    'Computer Science',
    '1st Edition',
    'Prentice Hall',
    'https://images.unsplash.com/photo-1532012164546-f432f2e37b73?auto=format&fit=crop&w=600&q=80',
    'Even bad code can function. But if code is not clean, it can bring a development organization to its knees. A timeless guide to clean, maintainable software design.',
    3,
    2
  ),
  (
    'a0000000-0000-0000-0000-000000000002',
    '978-0262033848',
    'Introduction to Algorithms',
    'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
    'Computer Science',
    '3rd Edition',
    'MIT Press',
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
    'A comprehensive, in-depth textbook on algorithms and data structures, widely used in computer science curricula worldwide.',
    2,
    0
  ),
  (
    'a0000000-0000-0000-0000-000000000003',
    '978-1491950296',
    'Designing Data-Intensive Applications',
    'Martin Kleppmann',
    'System Design',
    '1st Edition',
    'O Reilly Media',
    'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
    'The definitive guide to the architecture of reliable, scalable, and maintainable data systems in modern engineering.',
    3,
    3
  ),
  (
    'a0000000-0000-0000-0000-000000000004',
    '978-0134685991',
    'Effective Java',
    'Joshua Bloch',
    'Programming',
    '3rd Edition',
    'Addison-Wesley',
    'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=600&q=80',
    'Essential best practices for the Java programming platform, covering lambdas, streams, generics, concurrency, and serialization.',
    2,
    1
  ),
  (
    'a0000000-0000-0000-0000-000000000005',
    '978-0131103627',
    'The C Programming Language',
    'Brian W. Kernighan, Dennis M. Ritchie',
    'Programming',
    '2nd Edition',
    'Prentice Hall',
    'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=600&q=80',
    'The foundational guide to C written by the creators of the language and UNIX pioneers.',
    4,
    4
  );

-- Physical Book Copies
INSERT OR IGNORE INTO book_copies (id, book_id, barcode, shelf_location, status, current_due_date, issued_to_user_id)
VALUES
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'BC-CC-01', 'Floor 2, Shelf CS-12', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'BC-CC-02', 'Floor 2, Shelf CS-12', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'BC-CC-03', 'Floor 2, Shelf CS-12', 'ISSUED', datetime('now', '+5 days'), '11111111-1111-1111-1111-111111111111'),

  ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000002', 'BC-AL-01', 'Floor 1, Shelf DS-04', 'ISSUED', datetime('now', '+2 days'), '22222222-2222-2222-2222-222222222222'),
  ('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000002', 'BC-AL-02', 'Floor 1, Shelf DS-04', 'ON_HOLD', NULL, NULL),

  ('b0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000003', 'BC-DD-01', 'Floor 3, Shelf SD-09', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000003', 'BC-DD-02', 'Floor 3, Shelf SD-09', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000003', 'BC-DD-03', 'Floor 3, Shelf SD-09', 'AVAILABLE', NULL, NULL),

  ('b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000004', 'BC-EJ-01', 'Floor 2, Shelf JV-02', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000004', 'BC-EJ-02', 'Floor 2, Shelf JV-02', 'ISSUED', datetime('now', '+7 days'), '55555555-5555-5555-5555-555555555555'),

  ('b0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000005', 'BC-CP-01', 'Floor 1, Shelf C-01', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000005', 'BC-CP-02', 'Floor 1, Shelf C-01', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000005', 'BC-CP-03', 'Floor 1, Shelf C-01', 'AVAILABLE', NULL, NULL),
  ('b0000000-0000-0000-0000-000000000014', 'a0000000-0000-0000-0000-000000000005', 'BC-CP-04', 'Floor 1, Shelf C-01', 'AVAILABLE', NULL, NULL);
