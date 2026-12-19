require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const penggunaRoutes = require('./routes/pengguna.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const PenggunaController = require('./controllers/pengguna.controller');
const requireAdmin = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const { sendSuccess, sendError } = require('./utils/response');

const app = express();

app.use(cors());          // izinkan request dari React (port lain)
app.use(express.json());  // supaya req.body bisa membaca JSON

// Cek apakah server hidup
app.get('/api/health', (req, res) => sendSuccess(res, 200, 'Server Get The Book berjalan'));

// Service autentikasi
app.use('/api/auth', authRoutes);

// Service kelola pengguna (khusus admin)
app.use('/api/pengguna', penggunaRoutes);

// Ringkasan Dashboard (khusus admin)
app.use('/api/dashboard', dashboardRoutes);

// Log aktivitas admin (khusus admin)
app.get('/api/log-aktivitas', requireAdmin, PenggunaController.getLog);

// Endpoint yang tidak ada
app.use((req, res) => sendError(res, 404, 'Endpoint tidak ditemukan'));

// Penangan error (harus paling akhir)
app.use(errorHandler);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
