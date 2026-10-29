import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bookRoutes from './routes/bookRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import waitlistRoutes from './routes/waitlistRoutes.js';
import deskRoutes from './routes/deskRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { startCronWorker } from './services/cronWorker.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/books', bookRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/desk', deskRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'BookNest Library Availability & Reservation API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Start background expiration worker
startCronWorker();

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(` BookNest REST API Server listening on port ${PORT}`);
  console.log(` Endpoint: http://localhost:${PORT}/api/health`);
  console.log(`======================================================\n`);
});
