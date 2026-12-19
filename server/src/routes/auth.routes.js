// Route = daftar alamat (endpoint) service autentikasi
const express = require('express');
const AuthController = require('../controllers/auth.controller');
const requireAdmin = require('../middleware/auth');

const router = express.Router();

router.post('/admin/login', AuthController.loginAdmin);                 // login admin
router.post('/admin/logout', requireAdmin, AuthController.logoutAdmin); // logout admin (wajib login)

module.exports = router;
