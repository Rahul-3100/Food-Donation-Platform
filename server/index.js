require('dotenv').config();
const express    = require('express');
const cors       = require('cors');

const authRoutes          = require('./routes/auth');
const donationRoutes      = require('./routes/donations');
const claimRoutes         = require('./routes/claims');
const notificationRoutes  = require('./routes/notifications');
const { startCronJobs }   = require('./jobs/expireDonations');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/donations',     donationRoutes);
app.use('/api/claims',        claimRoutes);
app.use('/api/notifications', notificationRoutes);

// ── Health check ────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Global error handler ────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  startCronJobs();
});
