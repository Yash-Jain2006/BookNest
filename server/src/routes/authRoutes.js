import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { store } from '../store/mockStore.js';
import { isLiveSupabase, supabase } from '../supabase.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'booknest_secret_key_change_in_production';

// Helper to generate JWT
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  try {
    let user = null;

    if (isLiveSupabase) {
      // 1. Fetch user from Supabase public.profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email.toLowerCase().trim())
        .maybeSingle();

      if (error || !data) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      // Check password
      const match = data.password_hash 
        ? await bcrypt.compare(password, data.password_hash)
        : (data.password === password); // Fallback for plain seed

      if (!match) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      user = data;
    } else {
      // In-Memory Store
      const found = store.profiles.find(p => p.email.toLowerCase() === email.toLowerCase().trim());
      if (!found) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      const match = found.password_hash 
        ? await bcrypt.compare(password, found.password_hash)
        : (found.password === password);

      if (!match) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      user = found;
    }

    const token = generateToken(user);
    const safeUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      student_id: user.student_id,
      department: user.department,
      max_reservations: user.max_reservations || 3
    };

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: safeUser
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Login failed.' });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { email, password, name, role = 'STUDENT', student_id, department } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  }

  try {
    const cleanEmail = email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(password, 10);

    if (isLiveSupabase) {
      // Check existing
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (existing) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }

      const newId = crypto.randomUUID();
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          id: newId,
          email: cleanEmail,
          name,
          role: role.toUpperCase(),
          student_id: student_id || null,
          department: department || null,
          password_hash: hashedPassword
        })
        .select()
        .single();

      if (error) throw new Error(error.message);

      const token = generateToken(data);
      return res.status(201).json({
        success: true,
        message: 'Registration successful!',
        token,
        user: {
          id: data.id,
          email: data.email,
          name: data.name,
          role: data.role,
          student_id: data.student_id,
          department: data.department
        }
      });
    }

    // In-Memory store
    const existing = store.profiles.find(p => p.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const newUser = {
      id: 'usr-' + Math.random().toString(36).substring(2, 9),
      email: cleanEmail,
      name,
      role: role.toUpperCase(),
      student_id: student_id || null,
      department: department || null,
      password_hash: hashedPassword,
      max_reservations: 3
    };

    store.profiles.push(newUser);
    const token = generateToken(newUser);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully!',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        student_id: newUser.student_id,
        department: newUser.department
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Registration failed.' });
  }
});

// GET /api/auth/me - Verify current JWT
router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'No authorization token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = store.profiles.find(p => p.id === decoded.id) || decoded;
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        student_id: user.student_id,
        department: user.department
      }
    });
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
});

// GET /api/auth/profiles - List profiles (for system reference)
router.get('/profiles', (req, res) => {
  const safeProfiles = store.profiles.map(({ password, password_hash, ...p }) => p);
  res.json({ success: true, profiles: safeProfiles });
});

// GET /api/auth/notifications/:userId - Get in-app notifications
router.get('/notifications/:userId', (req, res) => {
  const userNotifs = store.notifications
    .filter(n => n.user_id === req.params.userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  res.json({ success: true, notifications: userNotifs });
});

// PATCH /api/auth/notifications/:id/read - Mark notification read
router.patch('/notifications/:id/read', (req, res) => {
  const notif = store.notifications.find(n => n.id === req.params.id);
  if (notif) notif.read = true;
  res.json({ success: true });
});

export default router;
