// Route = alamat (endpoint) service Dashboard. Wajib login sebagai admin.
const express = require('express');
const requireAdmin = require('../middleware/auth');
const DashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.use(requireAdmin);

router.get('/pengguna', DashboardController.getRingkasanPengguna); // ringkasan data pengguna

module.exports = router;
