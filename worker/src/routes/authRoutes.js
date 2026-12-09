import { Hono } from 'hono';
import { hashPassword, verifyPassword, signAuthToken, verifyAuthToken } from '../utils/crypto.js';

const authRoutes = new Hono();

// POST /api/auth/login
authRoutes.post('/login', async (c) => {
  const { email, password } = await c.req.json();
  if (!email || !password) {
    return c.json({ success: false, message: 'Email and password are required.' }, 400);
  }

  try {
    const cleanEmail = email.toLowerCase().trim();
    const user = await c.env.DB
      .prepare(`SELECT * FROM profiles WHERE lower(email) = ? LIMIT 1`)
      .bind(cleanEmail)
      .first();

    if (!user) {
      return c.json({ success: false, message: 'Invalid email or password.' }, 401);
    }

    const match = await verifyPassword(password, user.password_hash, user.password);
    if (!match) {
      return c.json({ success: false, message: 'Invalid email or password.' }, 401);
    }

    const token = await signAuthToken(user, c.env);
    return c.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        student_id: user.student_id,
        department: user.department,
        max_reservations: user.max_reservations || 3
      }
    });
  } catch (err) {
    return c.json({ success: false, message: err.message || 'Login failed.' }, 500);
  }
});

// POST /api/auth/register
authRoutes.post('/register', async (c) => {
  const { email, password, name, role = 'STUDENT', student_id, department } = await c.req.json();
  if (!email || !password || !name) {
    return c.json({ success: false, message: 'Name, email, and password are required.' }, 400);
  }

  try {
    const cleanEmail = email.toLowerCase().trim();
    const existing = await c.env.DB
      .prepare(`SELECT id FROM profiles WHERE lower(email) = ? LIMIT 1`)
      .bind(cleanEmail)
      .first();

    if (existing) {
      return c.json({ success: false, message: 'An account with this email already exists.' }, 409);
    }

    const newId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    const normalizedRole = String(role || 'STUDENT').toUpperCase();
    const now = new Date().toISOString();

    await c.env.DB
      .prepare(
        `INSERT INTO profiles (id, email, name, role, student_id, department, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        newId,
        cleanEmail,
        name,
        normalizedRole,
        student_id || null,
        department || null,
        passwordHash,
        now,
        now
      )
      .run();

    const user = {
      id: newId,
      email: cleanEmail,
      name,
      role: normalizedRole,
      student_id: student_id || null,
      department: department || null
    };

    const token = await signAuthToken(user, c.env);
    return c.json(
      {
        success: true,
        message: 'Registration successful!',
        token,
        user
      },
      201
    );
  } catch (err) {
    return c.json({ success: false, message: err.message || 'Registration failed.' }, 500);
  }
});

// GET /api/auth/me
authRoutes.get('/me', async (c) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, message: 'No authorization token provided.' }, 401);
  }

  try {
    const decoded = await verifyAuthToken(authHeader.slice(7).trim(), c.env);
    const profile = await c.env.DB
      .prepare(`SELECT id, email, name, role, student_id, department FROM profiles WHERE id = ?`)
      .bind(decoded.id)
      .first();

    const user = profile || decoded;
    return c.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        student_id: user.student_id || null,
        department: user.department || null
      }
    });
  } catch {
    return c.json({ success: false, message: 'Invalid or expired token.' }, 401);
  }
});

// GET /api/auth/profiles
authRoutes.get('/profiles', async (c) => {
  const res = await c.env.DB
    .prepare(`SELECT id, email, name, role, student_id, department, max_reservations, created_at FROM profiles`)
    .all();
  return c.json({ success: true, profiles: res.results || [] });
});

// GET /api/auth/notifications/:userId
authRoutes.get('/notifications/:userId', async (c) => {
  const userId = c.req.param('userId');
  const res = await c.env.DB
    .prepare(
      `SELECT id, user_id, title, message, read, type, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .bind(userId)
    .all();

  const notifications = (res.results || []).map((n) => ({
    ...n,
    read: Boolean(n.read)
  }));

  return c.json({ success: true, notifications });
});

// PATCH /api/auth/notifications/:id/read
authRoutes.patch('/notifications/:id/read', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare(`UPDATE notifications SET read = 1 WHERE id = ?`).bind(id).run();
  return c.json({ success: true });
});

export default authRoutes;
