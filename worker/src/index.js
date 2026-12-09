import { Hono } from 'hono';
import { cors } from 'hono/cors';
import authRoutes from './routes/authRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import waitlistRoutes from './routes/waitlistRoutes.js';
import deskRoutes from './routes/deskRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { runExpirySweep } from './services/cronWorker.js';

const app = new Hono();

app.use('/api/*', cors());

// API Routes
app.route('/api/auth', authRoutes);
app.route('/api/books', bookRoutes);
app.route('/api/reservations', reservationRoutes);
app.route('/api/waitlist', waitlistRoutes);
app.route('/api/desk', deskRoutes);
app.route('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (c) => {
  return c.json({
    status: 'online',
    app: 'BookNest Library Availability & Reservation API',
    runtime: 'Cloudflare Workers + D1',
    version: '2.0.0',
    timestamp: new Date().toISOString()
  });
});

// Fallback to Static Assets (SPA) for non-API routes
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

export default {
  fetch: app.fetch,
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runExpirySweep(env.DB));
  }
};
