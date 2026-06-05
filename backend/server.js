require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const path     = require('path');
const { testConnection } = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Static Frontend ───────────────────────────────────────────────────────────
// Serve frontend/public dari folder ../frontend/public
app.use(express.static(path.join(__dirname, '..', 'frontend', 'public')));

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/tasks',      require('./routes/tasks'));
app.use('/api/categories', require('./routes/categories'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Task.io API berjalan', timestamp: new Date() });
});

// ── Fallback: kirim index.html untuk SPA routing ──────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'public', 'index.html'));
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`🚀  Task.io berjalan di http://localhost:${PORT}`);
    console.log(`📡  API tersedia di http://localhost:${PORT}/api`);
  });
}

start();
