import { verifyAuthToken } from '../utils/crypto.js';

export async function requireAuth(c, next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, message: 'No authorization token provided.' }, 401);
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = await verifyAuthToken(token, c.env);
    c.set('user', payload);
    await next();
  } catch {
    return c.json({ success: false, message: 'Invalid or expired token.' }, 401);
  }
}

export function requireRole(...roles) {
  return async (c, next) => {
    const user = c.get('user');
    if (!user || !roles.includes(user.role)) {
      return c.json({ success: false, message: 'Insufficient permissions.' }, 403);
    }
    await next();
  };
}
