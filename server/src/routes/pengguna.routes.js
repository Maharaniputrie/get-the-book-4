// Route = daftar alamat (endpoint) service kelola pengguna.
// Semua endpoint di sini WAJIB login sebagai admin (pakai token).
const express = require('express');
const requireAdmin = require('../middleware/auth');
const PenggunaController = require('../controllers/pengguna.controller');

const router = express.Router();

router.use(requireAdmin);

router.get('/', PenggunaController.getDaftar);                         // daftar pengguna
router.get('/:id', PenggunaController.getDetail);                      // detail pengguna
router.get('/:id/dokumen/:jenis', PenggunaController.getDokumen);      // lihat dokumen (ktp / foto)
router.get('/:id/kelengkapan', PenggunaController.cekKelengkapan);     // cek semua dokumen sudah diperiksa
router.patch('/:id/verifikasi', PenggunaController.verifikasi);        // terima / tolak membership
router.patch('/:id/status-akun', PenggunaController.ubahStatusAkun);   // aktif / suspended
router.delete('/:id', PenggunaController.hapus);                       // hapus akun pengguna

module.exports = router;
