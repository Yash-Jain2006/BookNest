// Zero-setup Local Store matching Supabase Schema
// Used automatically when Supabase credentials are not yet configured

export const store = {
  profiles: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      email: 'student@booknest.edu',
      name: 'Alex Rivera',
      password: 'student123',
      role: 'STUDENT',
      student_id: 'CS-2024-001',
      department: 'Computer Science',
      max_reservations: 3
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      email: 'maria@booknest.edu',
      name: 'Maria Chen',
      password: 'student123',
      role: 'STUDENT',
      student_id: 'EC-2024-042',
      department: 'Electronics',
      max_reservations: 3
    },
    {
      id: '55555555-5555-5555-5555-555555555555',
      email: 'rohan.verma@booknest.edu',
      name: 'Rohan Verma',
      password: 'student123',
      role: 'STUDENT',
      student_id: 'EN2024CS105',
      department: 'Computer Science',
      max_reservations: 3
    },
    {
      id: '66666666-6666-6666-6666-666666666666',
      email: 'priya.sharma@booknest.edu',
      name: 'Priya Sharma',
      password: 'student123',
      role: 'STUDENT',
      student_id: 'SCH-2023-8841',
      department: 'Information Technology',
      max_reservations: 3
    },
    {
      id: '77777777-7777-7777-7777-777777777777',
      email: 'aryan.gupta@booknest.edu',
      name: 'Aryan Gupta',
      password: 'student123',
      role: 'STUDENT',
      student_id: 'EN2024EC012',
      department: 'Electronics & Communication',
      max_reservations: 3
    },
    {
      id: '88888888-8888-8888-8888-888888888888',
      email: 'sneha.patel@booknest.edu',
      name: 'Sneha Patel',
      password: 'student123',
      role: 'STUDENT',
      student_id: 'SCH-2024-9102',
      department: 'Mechanical Engineering',
      max_reservations: 3
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      email: 'librarian@booknest.edu',
      name: 'Dr. Eleanor Vance',
      password: 'lib123',
      role: 'LIBRARIAN',
      department: 'Central Library Desk'
    },
    {
      id: '44444444-4444-4444-4444-444444444444',
      email: 'admin@booknest.edu',
      name: 'Chief Systems Admin',
      password: 'admin123',
      role: 'ADMIN',
      department: 'Library IT'
    }
  ],

  books: [
    {
      id: 'a0000000-0000-0000-0000-000000000001',
      isbn: '978-0132350884',
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      subject: 'Computer Science',
      edition: '1st Edition',
      publisher: 'Prentice Hall',
      cover_image_url: 'https://images.unsplash.com/photo-1532012164546-f432f2e37b73?auto=format&fit=crop&w=600&q=80',
      description: 'Even bad code can function. But if code is not clean, it can bring a development organization to its knees. A timeless guide to clean, maintainable software design.',
      total_copies: 3,
      available_copies: 2
    },
    {
      id: 'a0000000-0000-0000-0000-000000000002',
      isbn: '978-0262033848',
      title: 'Introduction to Algorithms',
      author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
      subject: 'Computer Science',
      edition: '3rd Edition',
      publisher: 'MIT Press',
      cover_image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
      description: 'A comprehensive, in-depth textbook on algorithms and data structures, widely used in computer science curricula worldwide.',
      total_copies: 2,
      available_copies: 0
    },
    {
      id: 'a0000000-0000-0000-0000-000000000003',
      isbn: '978-1491950296',
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      subject: 'System Design',
      edition: '1st Edition',
      publisher: 'O Reilly Media',
      cover_image_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
      description: 'The definitive guide to the architecture of reliable, scalable, and maintainable data systems in modern engineering.',
      total_copies: 3,
      available_copies: 3
    },
    {
      id: 'a0000000-0000-0000-0000-000000000004',
      isbn: '978-0134685991',
      title: 'Effective Java',
      author: 'Joshua Bloch',
      subject: 'Programming',
      edition: '3rd Edition',
      publisher: 'Addison-Wesley',
      cover_image_url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=600&q=80',
      description: 'Essential best practices for the Java programming platform, covering lambdas, streams, generics, concurrency, and serialization.',
      total_copies: 2,
      available_copies: 1
    },
    {
      id: 'a0000000-0000-0000-0000-000000000005',
      isbn: '978-0131103627',
      title: 'The C Programming Language',
      author: 'Brian W. Kernighan, Dennis M. Ritchie',
      subject: 'Programming',
      edition: '2nd Edition',
      publisher: 'Prentice Hall',
      cover_image_url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=600&q=80',
      description: 'The foundational guide to C written by the creators of the language and UNIX pioneers.',
      total_copies: 4,
      available_copies: 4
    }
  ],

  book_copies: [
    {
      id: 'b0000000-0000-0000-0000-000000000001',
      book_id: 'a0000000-0000-0000-0000-000000000001',
      barcode: 'BC-CC-01',
      shelf_location: 'Floor 2, Shelf CS-12',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000002',
      book_id: 'a0000000-0000-0000-0000-000000000001',
      barcode: 'BC-CC-02',
      shelf_location: 'Floor 2, Shelf CS-12',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000003',
      book_id: 'a0000000-0000-0000-0000-000000000001',
      barcode: 'BC-CC-03',
      shelf_location: 'Floor 2, Shelf CS-12',
      status: 'ISSUED',
      issued_to_user_id: '11111111-1111-1111-1111-111111111111',
      issued_at: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
      current_due_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'b0000000-0000-0000-0000-000000000004',
      book_id: 'a0000000-0000-0000-0000-000000000002',
      barcode: 'BC-AL-01',
      shelf_location: 'Floor 1, Shelf DS-04',
      status: 'ISSUED',
      issued_to_user_id: '22222222-2222-2222-2222-222222222222',
      issued_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
      current_due_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'b0000000-0000-0000-0000-000000000005',
      book_id: 'a0000000-0000-0000-0000-000000000002',
      barcode: 'BC-AL-02',
      shelf_location: 'Floor 1, Shelf DS-04',
      status: 'ON_HOLD',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000006',
      book_id: 'a0000000-0000-0000-0000-000000000003',
      barcode: 'BC-DD-01',
      shelf_location: 'Floor 3, Shelf SD-09',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000007',
      book_id: 'a0000000-0000-0000-0000-000000000003',
      barcode: 'BC-DD-02',
      shelf_location: 'Floor 3, Shelf SD-09',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000008',
      book_id: 'a0000000-0000-0000-0000-000000000003',
      barcode: 'BC-DD-03',
      shelf_location: 'Floor 3, Shelf SD-09',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000009',
      book_id: 'a0000000-0000-0000-0000-000000000004',
      barcode: 'BC-EJ-01',
      shelf_location: 'Floor 2, Shelf JV-02',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000010',
      book_id: 'a0000000-0000-0000-0000-000000000004',
      barcode: 'BC-EJ-02',
      shelf_location: 'Floor 2, Shelf JV-02',
      status: 'ISSUED',
      issued_to_user_id: '11111111-1111-1111-1111-111111111111',
      issued_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      current_due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'b0000000-0000-0000-0000-000000000011',
      book_id: 'a0000000-0000-0000-0000-000000000005',
      barcode: 'BC-CP-01',
      shelf_location: 'Floor 1, Shelf C-01',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000012',
      book_id: 'a0000000-0000-0000-0000-000000000005',
      barcode: 'BC-CP-02',
      shelf_location: 'Floor 1, Shelf C-01',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000013',
      book_id: 'a0000000-0000-0000-0000-000000000005',
      barcode: 'BC-CP-03',
      shelf_location: 'Floor 1, Shelf C-01',
      status: 'AVAILABLE',
      current_due_date: null
    },
    {
      id: 'b0000000-0000-0000-0000-000000000014',
      book_id: 'a0000000-0000-0000-0000-000000000005',
      barcode: 'BC-CP-04',
      shelf_location: 'Floor 1, Shelf C-01',
      status: 'AVAILABLE',
      current_due_date: null
    }
  ],

  reservations: [
    {
      id: 'r0000000-0000-0000-0000-000000000001',
      user_id: '22222222-2222-2222-2222-222222222222',
      book_id: 'a0000000-0000-0000-0000-000000000002',
      allocated_copy_id: 'b0000000-0000-0000-0000-000000000005',
      status: 'PENDING_PICKUP',
      pickup_deadline: new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString(),
      created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
    }
  ],

  waitlist_entries: [
    {
      id: 'w0000000-0000-0000-0000-000000000001',
      user_id: '11111111-1111-1111-1111-111111111111',
      book_id: 'a0000000-0000-0000-0000-000000000002',
      status: 'QUEUED',
      claim_deadline: null,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    }
  ],

  notifications: [
    {
      id: 'n0000000-0000-0000-0000-000000000001',
      user_id: '11111111-1111-1111-1111-111111111111',
      title: 'Welcome to BookNest',
      message: 'Explore catalog, track shelf availability, and place 48-hour pickup reservations.',
      type: 'GENERAL',
      read: false,
      created_at: new Date().toISOString()
    }
  ],

  audit_logs: [],

  system_settings: {
    pickup_window_hours: 48,
    waitlist_claim_hours: 24,
    max_active_reservations: 3
  }
};
