// Model = lapisan yang langsung bicara dengan database (tabel admin)
const db = require('../config/db');

// Admin login memakai email yang diberikan Tim IT (tidak peduli huruf besar/kecil)
function findByEmail(email) {
  const admin = db
    .prepare(`SELECT id, nama, username, email, password, gagal_login AS gagalLogin, terkunci_sampai AS terkunciSampai
              FROM admin WHERE lower(email) = lower(?) LIMIT 1`)
    .get(email);
  return admin || null; // null kalau admin tidak ditemukan
}

function catatGagalLogin(id, jumlah, terkunciSampai = null) {
  db.prepare('UPDATE admin SET gagal_login = ?, terkunci_sampai = ? WHERE id = ?').run(jumlah, terkunciSampai, id);
}

function resetGagalLogin(id) {
  db.prepare('UPDATE admin SET gagal_login = 0, terkunci_sampai = NULL WHERE id = ?').run(id);
}

module.exports = { findByEmail, catatGagalLogin, resetGagalLogin };
