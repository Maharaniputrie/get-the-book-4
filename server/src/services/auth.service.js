// Service = logika bisnis login dan logout admin.
// Login : validasi input -> cek blokir -> cari admin -> cek password -> buat token -> catat log.
// Logout: cabut token (tidak bisa dipakai lagi) -> catat log.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AdminModel = require('../models/admin.model');
const TokenModel = require('../models/token.model');
const LogModel = require('../models/log.model');
const AppError = require('../utils/AppError');

const BATAS_GAGAL = 5;                 // maksimal percobaan gagal berturut-turut
const LAMA_BLOKIR_MS = 15 * 60 * 1000; // diblokir 15 menit
const PESAN_BLOKIR = 'Akun Anda terblokir sementara selama 15 menit karena terlalu banyak percobaan login yang gagal.';
const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSecret() {
  return process.env.JWT_SECRET || 'rahasia-default-get-the-book'; // cadangan kalau .env lupa dibuat
}

async function loginAdmin({ email, password, remember }) {
  // 1. Validasi input (di sisi server, bukan hanya di halaman)
  if (typeof email !== 'string' || typeof password !== 'string' ||
      email.trim() === '' || password.trim() === '') {
    throw new AppError(400, 'Email dan Password wajib diisi.');
  }
  const emailBersih = email.trim();
  if (!FORMAT_EMAIL.test(emailBersih)) {
    throw new AppError(400, 'Format email tidak valid.');
  }

  // 2. Cari admin berdasarkan email dari Tim IT
  const admin = AdminModel.findByEmail(emailBersih);

  // 3. Akun sedang diblokir karena terlalu banyak gagal?
  if (admin && admin.terkunciSampai && Date.now() < admin.terkunciSampai) {
    LogModel.catat({ adminId: admin.id, aksi: 'LOGIN_DIBLOKIR', keterangan: emailBersih });
    throw new AppError(429, PESAN_BLOKIR);
  }

  // 4. Cek password (dibandingkan dengan hash di database)
  const passwordCocok = admin ? await bcrypt.compare(password, admin.password) : false;
  if (!passwordCocok) {
    LogModel.catat({ adminId: admin ? admin.id : null, aksi: 'LOGIN_GAGAL', keterangan: emailBersih });
    if (admin) {
      const jumlah = admin.gagalLogin + 1;
      if (jumlah >= BATAS_GAGAL) {
        AdminModel.catatGagalLogin(admin.id, 0, Date.now() + LAMA_BLOKIR_MS);
        throw new AppError(429, PESAN_BLOKIR);
      }
      AdminModel.catatGagalLogin(admin.id, jumlah);
    }
    // Pesan sengaja sama untuk email atau password yang salah
    throw new AppError(401, 'Email atau password salah.');
  }

  // 5. Berhasil: reset hitungan gagal, buat token dengan ID unik (jti) supaya bisa dicabut saat logout
  AdminModel.resetGagalLogin(admin.id);
  const token = jwt.sign(
    { id: admin.id, role: 'admin' },
    getSecret(),
    { expiresIn: remember ? '7d' : '1d', jwtid: crypto.randomUUID() }
  );
  LogModel.catat({ adminId: admin.id, aksi: 'LOGIN_BERHASIL', keterangan: emailBersih });

  // 6. Kembalikan data TANPA password
  return {
    token,
    admin: { id: admin.id, nama: admin.nama, username: admin.username, email: admin.email },
  };
}

// Logout: token dimasukkan ke daftar "dicabut" sehingga ditolak di request berikutnya
function logoutAdmin(admin) {
  TokenModel.cabut(admin.jti, admin.exp);
  LogModel.catat({ adminId: admin.id, aksi: 'LOGOUT' });
  return { id: admin.id };
}

module.exports = { loginAdmin, logoutAdmin };
