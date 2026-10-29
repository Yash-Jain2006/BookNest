import { Router } from 'express';
import { store } from '../store/mockStore.js';
import { isLiveSupabase, supabase } from '../supabase.js';
import { processBookReturn } from '../services/waitlistService.js';

const router = Router();

// GET /api/desk/overview-stats - High-level circulation KPIs
router.get('/overview-stats', async (req, res) => {
  try {
    if (isLiveSupabase) {
      const { data: copies } = await supabase.from('book_copies').select('status');
      const { count: pendingHolds } = await supabase
        .from('reservations')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING_PICKUP');

      const all = copies || [];
      return res.json({
        success: true,
        stats: {
          totalCopies: all.length,
          issuedCopies: all.filter(c => c.status === 'ISSUED').length,
          availableCopies: all.filter(c => c.status === 'AVAILABLE').length,
          onHoldCopies: all.filter(c => c.status === 'ON_HOLD').length,
          maintenanceCopies: all.filter(c => c.status === 'MAINTENANCE' || c.status === 'LOST').length,
          pendingHolds: pendingHolds || 0
        }
      });
    }

    const all = store.book_copies;
    res.json({
      success: true,
      stats: {
        totalCopies: all.length,
        issuedCopies: all.filter(c => c.status === 'ISSUED').length,
        availableCopies: all.filter(c => c.status === 'AVAILABLE').length,
        onHoldCopies: all.filter(c => c.status === 'ON_HOLD').length,
        maintenanceCopies: all.filter(c => c.status === 'MAINTENANCE' || c.status === 'LOST').length,
        pendingHolds: store.reservations.filter(r => r.status === 'PENDING_PICKUP').length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/desk/loans - Which book is issued to whom with return period
router.get('/loans', async (req, res) => {
  try {
    if (isLiveSupabase) {
      const { data: issuedCopies, error } = await supabase
        .from('book_copies')
        .select(`
          id,
          barcode,
          shelf_location,
          status,
          current_due_date,
          book_id,
          books (id, title, author, isbn, cover_image_url)
        `)
        .eq('status', 'ISSUED');

      if (error) throw new Error(error.message);

      // Fetch corresponding completed reservations to retrieve borrower profile
      const loans = await Promise.all(
        (issuedCopies || []).map(async (copy) => {
          const { data: resv } = await supabase
            .from('reservations')
            .select('user_id, completed_at, profiles (id, name, email, student_id, department)')
            .eq('allocated_copy_id', copy.id)
            .eq('status', 'COMPLETED')
            .order('completed_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          const dueDate = copy.current_due_date;
          const now = Date.now();
          const dueTime = dueDate ? new Date(dueDate).getTime() : now;
          const msDiff = dueTime - now;
          const daysRemaining = Math.ceil(msDiff / (1000 * 60 * 60 * 24));

          return {
            id: copy.id,
            copy_id: copy.id,
            barcode: copy.barcode,
            shelf_location: copy.shelf_location,
            current_due_date: copy.current_due_date,
            issued_at: resv?.completed_at || null,
            days_remaining: daysRemaining,
            is_overdue: msDiff < 0,
            book: copy.books || { title: 'Unknown Title', author: 'Unknown' },
            borrower: resv?.profiles || {
              id: 'unknown',
              name: 'Enrolled Student',
              email: 'student@booknest.edu',
              student_id: 'CS-2024-001',
              department: 'Computer Science'
            }
          };
        })
      );

      return res.json({ success: true, loans });
    }

    // Mock store
    const loans = store.book_copies
      .filter(c => c.status === 'ISSUED')
      .map(copy => {
        const book = store.books.find(b => b.id === copy.book_id);
        const borrower = store.profiles.find(p => p.id === copy.issued_to_user_id) || null;
        const dueDate = copy.current_due_date;
        const now = Date.now();
        const dueTime = dueDate ? new Date(dueDate).getTime() : now;
        const msDiff = dueTime - now;
        const daysRemaining = Math.ceil(msDiff / (1000 * 60 * 60 * 24));
        const isOverdue = msDiff < 0;

        return {
          id: copy.id,
          copy_id: copy.id,
          barcode: copy.barcode,
          shelf_location: copy.shelf_location,
          issued_at: copy.issued_at || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          current_due_date: copy.current_due_date,
          days_remaining: daysRemaining,
          is_overdue: isOverdue,
          book: book ? {
            id: book.id,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            cover_image_url: book.cover_image_url
          } : { title: 'Unknown Title', author: 'Unknown' },
          borrower: borrower ? {
            id: borrower.id,
            name: borrower.name,
            email: borrower.email,
            student_id: borrower.student_id || 'CS-2024-001',
            department: borrower.department || 'Computer Science'
          } : {
            id: '11111111-1111-1111-1111-111111111111',
            name: 'Alex Rivera',
            email: 'student@booknest.edu',
            student_id: 'CS-2024-001',
            department: 'Computer Science'
          }
        };
      })
      .sort((a, b) => new Date(a.current_due_date || 0) - new Date(b.current_due_date || 0));

    res.json({ success: true, loans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/desk/inventory - All physical copies with availability & statuses
router.get('/inventory', async (req, res) => {
  try {
    if (isLiveSupabase) {
      const { data: copies, error } = await supabase
        .from('book_copies')
        .select(`
          id,
          barcode,
          shelf_location,
          status,
          current_due_date,
          book_id,
          books (id, title, author, isbn, edition, cover_image_url)
        `)
        .order('barcode', { ascending: true });

      if (error) throw new Error(error.message);

      const normalized = (copies || []).map(c => ({
        ...c,
        book: c.books || null
      }));

      return res.json({ success: true, copies: normalized });
    }

    const copies = store.book_copies.map(copy => {
      const book = store.books.find(b => b.id === copy.book_id);
      const borrower = copy.status === 'ISSUED' && copy.issued_to_user_id
        ? store.profiles.find(p => p.id === copy.issued_to_user_id)
        : null;

      return {
        id: copy.id,
        barcode: copy.barcode,
        shelf_location: copy.shelf_location,
        status: copy.status,
        current_due_date: copy.current_due_date,
        issued_at: copy.issued_at || null,
        book: book ? {
          id: book.id,
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          edition: book.edition,
          cover_image_url: book.cover_image_url
        } : null,
        borrower: borrower ? {
          name: borrower.name,
          email: borrower.email,
          student_id: borrower.student_id
        } : null
      };
    });

    res.json({ success: true, copies });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/desk/students - List or search students by enrollment number, scholar number, or name
router.get('/students', async (req, res) => {
  try {
    const q = (req.query.query || req.query.search || req.query.enrollment_number || req.query.scholar_number || req.query.student_id || '').trim();

    if (isLiveSupabase) {
      let queryBuilder = supabase
        .from('profiles')
        .select('id, name, email, student_id, department')
        .eq('role', 'STUDENT');

      if (q) {
        queryBuilder = queryBuilder.or(`student_id.ilike.%${q}%,name.ilike.%${q}%,email.ilike.%${q}%`);
      }

      const { data: students, error } = await queryBuilder.order('name', { ascending: true }).limit(25);

      if (error) throw new Error(error.message);
      return res.json({ success: true, students: students || [] });
    }

    let students = store.profiles.filter(p => p.role === 'STUDENT');

    if (q) {
      const lower = q.toLowerCase();
      students = students.filter(p => 
        (p.student_id && p.student_id.toLowerCase().includes(lower)) ||
        (p.name && p.name.toLowerCase().includes(lower)) ||
        (p.email && p.email.toLowerCase().includes(lower)) ||
        (p.department && p.department.toLowerCase().includes(lower))
      );
    }

    const mapped = students.map(p => ({
      id: p.id,
      name: p.name,
      email: p.email,
      student_id: p.student_id || 'CS-2024-001',
      department: p.department || 'Computer Science'
    }));

    res.json({ success: true, students: mapped });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/desk/direct-issue - Walk-in issuance directly to student without prior reservation
router.post('/direct-issue', async (req, res) => {
  const { copyBarcode, copyId, studentId, loanDays = 14 } = req.body;

  if ((!copyBarcode && !copyId) || !studentId) {
    return res.status(400).json({ success: false, message: 'Both book copy and student are required for issuance.' });
  }

  try {
    const days = Math.max(1, Math.min(60, Number(loanDays) || 14));
    const dueDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    if (isLiveSupabase) {
      let copyQuery = supabase.from('book_copies').select('*, books(*)');
      if (copyId) copyQuery = copyQuery.eq('id', copyId);
      else copyQuery = copyQuery.ilike('barcode', copyBarcode.trim());
      
      const { data: copy, error: copyErr } = await copyQuery.maybeSingle();
      if (copyErr || !copy) return res.status(404).json({ success: false, message: 'Book copy not found.' });

      if (copy.status === 'ISSUED') {
        return res.status(400).json({ success: false, message: 'This copy is currently marked as ISSUED.' });
      }

      const { data: student } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', studentId)
        .maybeSingle();

      if (!student) return res.status(404).json({ success: false, message: 'Student profile not found.' });

      // Update copy
      await supabase
        .from('book_copies')
        .update({ status: 'ISSUED', current_due_date: dueDate })
        .eq('id', copy.id);

      // Record reservation as completed for circulation history
      await supabase.from('reservations').insert({
        user_id: student.id,
        book_id: copy.book_id,
        allocated_copy_id: copy.id,
        status: 'COMPLETED',
        pickup_deadline: dueDate,
        completed_at: new Date().toISOString()
      });

      // Recalculate book availability
      const { data: avail } = await supabase
        .from('book_copies')
        .select('id')
        .eq('book_id', copy.book_id)
        .eq('status', 'AVAILABLE');

      await supabase
        .from('books')
        .update({ available_copies: (avail || []).length })
        .eq('id', copy.book_id);

      return res.json({
        success: true,
        message: `Book successfully issued directly to ${student.name}.`,
        barcode: copy.barcode,
        due_date: dueDate,
        book_title: copy.books?.title || 'Library Book',
        student_name: student.name,
        student_email: student.email
      });
    }

    // Mock store
    let copy = null;
    if (copyId) {
      copy = store.book_copies.find(c => c.id === copyId);
    } else if (copyBarcode) {
      copy = store.book_copies.find(c => c.barcode.toUpperCase() === copyBarcode.trim().toUpperCase());
    }

    if (!copy) return res.status(404).json({ success: false, message: 'Book copy not found.' });
    if (copy.status === 'ISSUED') {
      return res.status(400).json({ success: false, message: 'This copy is already currently issued.' });
    }

    const student = store.profiles.find(p => p.id === studentId);
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found.' });

    const book = store.books.find(b => b.id === copy.book_id);

    // Apply issuance
    copy.status = 'ISSUED';
    copy.current_due_date = dueDate;
    copy.issued_to_user_id = student.id;
    copy.issued_at = new Date().toISOString();

    if (book) {
      book.available_copies = store.book_copies.filter(
        c => c.book_id === book.id && c.status === 'AVAILABLE'
      ).length;
    }

    // Record completed reservation
    store.reservations.push({
      id: 'r-direct-' + Math.random().toString(36).substring(2, 9),
      user_id: student.id,
      book_id: copy.book_id,
      allocated_copy_id: copy.id,
      status: 'COMPLETED',
      pickup_deadline: dueDate,
      created_at: new Date().toISOString(),
      completed_at: new Date().toISOString()
    });

    // Notify student
    store.notifications.push({
      id: 'notif-' + Math.random().toString(36).substring(2, 9),
      user_id: student.id,
      title: `Book Checked Out: ${book ? book.title : 'Library Book'}`,
      message: `You have borrowed copy (${copy.barcode}). Return due date: ${new Date(dueDate).toLocaleDateString()}.`,
      type: 'GENERAL',
      read: false,
      created_at: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Book successfully issued directly to ${student.name}.`,
      barcode: copy.barcode,
      due_date: dueDate,
      book_title: book?.title || 'Library Book',
      student_name: student.name,
      student_email: student.email
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/desk/copy-status - Manage copy availability and operational status
router.patch('/copy-status', async (req, res) => {
  const { copyId, status } = req.body;
  const allowed = ['AVAILABLE', 'MAINTENANCE', 'LOST', 'ON_HOLD'];

  if (!copyId || !allowed.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Valid copyId and status (${allowed.join(', ')}) required.`
    });
  }

  try {
    if (isLiveSupabase) {
      const updatePayload = {
        status,
        updated_at: new Date().toISOString()
      };
      if (status !== 'ISSUED') {
        updatePayload.current_due_date = null;
      }

      const { data: updated, error } = await supabase
        .from('book_copies')
        .update(updatePayload)
        .eq('id', copyId)
        .select('*, books(*)')
        .single();

      if (error) throw new Error(error.message);

      // Recalculate available count
      const { data: availableCopies } = await supabase
        .from('book_copies')
        .select('id')
        .eq('book_id', updated.book_id)
        .eq('status', 'AVAILABLE');

      await supabase
        .from('books')
        .update({ available_copies: (availableCopies || []).length })
        .eq('id', updated.book_id);

      return res.json({
        success: true,
        message: `Copy ${updated.barcode} status updated to ${status}.`,
        copy: updated
      });
    }

    // Mock store
    const copy = store.book_copies.find(c => c.id === copyId);
    if (!copy) return res.status(404).json({ success: false, message: 'Copy not found.' });

    copy.status = status;
    if (status !== 'ISSUED') {
      copy.current_due_date = null;
      copy.issued_to_user_id = null;
      copy.issued_at = null;
    }

    const book = store.books.find(b => b.id === copy.book_id);
    if (book) {
      book.available_copies = store.book_copies.filter(
        c => c.book_id === book.id && c.status === 'AVAILABLE'
      ).length;
    }

    res.json({
      success: true,
      message: `Copy ${copy.barcode} status updated to ${status}.`,
      copy
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/desk/lookup - Look up reservation or copy by barcode/ID
router.get('/lookup', async (req, res) => {
  const { query = '' } = req.query;
  const q = query.trim().toUpperCase();

  if (!q) {
    return res.json({ success: true, result: null });
  }

  try {
    if (isLiveSupabase) {
      // 1. Check copy barcode
      const { data: copy } = await supabase
        .from('book_copies')
        .select('*')
        .ilike('barcode', q)
        .maybeSingle();

      if (copy) {
        const { data: book } = await supabase.from('books').select('*').eq('id', copy.book_id).maybeSingle();
        const { data: activeHold } = await supabase
          .from('reservations')
          .select('*')
          .eq('allocated_copy_id', copy.id)
          .eq('status', 'PENDING_PICKUP')
          .maybeSingle();

        let holder = null;
        if (activeHold) {
          const { data: prof } = await supabase.from('profiles').select('*').eq('id', activeHold.user_id).maybeSingle();
          holder = prof;
        }

        return res.json({ success: true, type: 'COPY', copy, book, activeHold, holder });
      }

      // 2. Check reservation ID
      const { data: reservation } = await supabase
        .from('reservations')
        .select('*')
        .eq('id', q.toLowerCase())
        .maybeSingle();

      if (reservation) {
        const { data: book } = await supabase.from('books').select('*').eq('id', reservation.book_id).maybeSingle();
        const { data: copyItem } = await supabase.from('book_copies').select('*').eq('id', reservation.allocated_copy_id).maybeSingle();
        const { data: student } = await supabase.from('profiles').select('*').eq('id', reservation.user_id).maybeSingle();

        return res.json({ success: true, type: 'RESERVATION', reservation, book, copy: copyItem, student });
      }

      return res.json({ success: true, result: null, message: 'No record found matching query.' });
    }

    // Mock store
    const copy = store.book_copies.find(c => c.barcode.toUpperCase() === q);
    if (copy) {
      const book = store.books.find(b => b.id === copy.book_id);
      const activeHold = store.reservations.find(
        r => r.allocated_copy_id === copy.id && r.status === 'PENDING_PICKUP'
      );
      const holder = activeHold ? store.profiles.find(p => p.id === activeHold.user_id) : null;
      return res.json({ success: true, type: 'COPY', copy, book, activeHold, holder });
    }

    const reservation = store.reservations.find(r => r.id.toUpperCase() === q);
    if (reservation) {
      const book = store.books.find(b => b.id === reservation.book_id);
      const copy = store.book_copies.find(c => c.id === reservation.allocated_copy_id);
      const student = store.profiles.find(p => p.id === reservation.user_id);
      return res.json({ success: true, type: 'RESERVATION', reservation, book, copy, student });
    }

    res.json({ success: true, result: null, message: 'No copy or reservation found matching barcode/ID.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/desk/issue - Fulfill reservation and issue physical book to student
router.post('/issue', async (req, res) => {
  const { reservationId, loanDays = 14 } = req.body;
  if (!reservationId) {
    return res.status(400).json({ success: false, message: 'reservationId is required' });
  }

  try {
    const dueDate = new Date(Date.now() + loanDays * 24 * 60 * 60 * 1000).toISOString();

    if (isLiveSupabase) {
      const { data: reservation } = await supabase
        .from('reservations')
        .select('*')
        .eq('id', reservationId)
        .eq('status', 'PENDING_PICKUP')
        .maybeSingle();

      if (!reservation) return res.status(404).json({ success: false, message: 'Active pending reservation not found.' });

      // Update copy
      const { data: copy } = await supabase
        .from('book_copies')
        .update({ status: 'ISSUED', current_due_date: dueDate })
        .eq('id', reservation.allocated_copy_id)
        .select()
        .single();

      // Complete reservation
      await supabase
        .from('reservations')
        .update({ status: 'COMPLETED', completed_at: new Date().toISOString() })
        .eq('id', reservationId);

      // Recalculate book available count
      const { data: allCopies } = await supabase
        .from('book_copies')
        .select('id')
        .eq('book_id', reservation.book_id)
        .eq('status', 'AVAILABLE');

      await supabase
        .from('books')
        .update({ available_copies: (allCopies || []).length })
        .eq('id', reservation.book_id);

      return res.json({
        success: true,
        message: 'Book issued successfully to student.',
        due_date: dueDate,
        barcode: copy ? copy.barcode : ''
      });
    }

    // Mock store
    const reservation = store.reservations.find(
      r => r.id === reservationId && r.status === 'PENDING_PICKUP'
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Active pending reservation not found.' });

    const copy = store.book_copies.find(c => c.id === reservation.allocated_copy_id);
    if (!copy) return res.status(404).json({ success: false, message: 'Allocated book copy not found.' });

    copy.status = 'ISSUED';
    copy.current_due_date = dueDate;
    copy.issued_to_user_id = reservation.user_id;
    copy.issued_at = new Date().toISOString();
    reservation.status = 'COMPLETED';
    reservation.completed_at = new Date().toISOString();

    const book = store.books.find(b => b.id === copy.book_id);
    if (book) {
      book.available_copies = store.book_copies.filter(
        c => c.book_id === book.id && c.status === 'AVAILABLE'
      ).length;
    }

    res.json({
      success: true,
      message: 'Book issued successfully to student.',
      due_date: copy.current_due_date,
      barcode: copy.barcode
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/desk/return - Process return of physical book copy
router.post('/return', async (req, res) => {
  const { barcode, copyId } = req.body;

  try {
    let targetCopyId = copyId;

    if (!targetCopyId && barcode) {
      if (isLiveSupabase) {
        const { data: found } = await supabase
          .from('book_copies')
          .select('id')
          .ilike('barcode', barcode.trim())
          .maybeSingle();
        if (found) targetCopyId = found.id;
      } else {
        const found = store.book_copies.find(c => c.barcode.toUpperCase() === barcode.trim().toUpperCase());
        if (found) targetCopyId = found.id;
      }
    }

    if (!targetCopyId) {
      return res.status(404).json({ success: false, message: 'Physical book copy not found.' });
    }

    const result = await processBookReturn(targetCopyId);
    res.json({
      success: true,
      message: 'Book return processed.',
      result
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// GET /api/desk/active-holds - List all reservations awaiting pickup today
router.get('/active-holds', async (req, res) => {
  try {
    if (isLiveSupabase) {
      const { data: list, error } = await supabase
        .from('reservations')
        .select(`
          id,
          user_id,
          book_id,
          pickup_deadline,
          status,
          books (title),
          book_copies (shelf_location, barcode),
          profiles (name, email)
        `)
        .eq('status', 'PENDING_PICKUP')
        .order('pickup_deadline', { ascending: true });

      if (error) throw new Error(error.message);

      const formatted = (list || []).map(h => ({
        id: h.id,
        book_title: h.books?.title || '',
        shelf_location: h.book_copies?.shelf_location || '',
        barcode: h.book_copies?.barcode || '',
        student_name: h.profiles?.name || '',
        student_email: h.profiles?.email || '',
        pickup_deadline: h.pickup_deadline
      }));

      return res.json({ success: true, activeHolds: formatted });
    }

    const activeHolds = store.reservations
      .filter(r => r.status === 'PENDING_PICKUP')
      .map(r => {
        const book = store.books.find(b => b.id === r.book_id);
        const copy = store.book_copies.find(c => c.id === r.allocated_copy_id);
        const student = store.profiles.find(p => p.id === r.user_id);
        return {
          ...r,
          book_title: book ? book.title : '',
          shelf_location: copy ? copy.shelf_location : '',
          barcode: copy ? copy.barcode : '',
          student_name: student ? student.name : '',
          student_email: student ? student.email : ''
        };
      })
      .sort((a, b) => new Date(a.pickup_deadline) - new Date(b.pickup_deadline));

    res.json({ success: true, activeHolds });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
