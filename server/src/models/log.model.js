// Model = akses ke tabel log_aktivitas (catatan setiap aksi admin terhadap akun pengguna)
const db = require('../config/db');

function catat({ adminId = null, aksi, penggunaId = null, keterangan = null }) {
  db.prepare('INSERT INTO log_aktivitas (admin_id, aksi, pengguna_id, keterangan) VALUES (?, ?, ?, ?)')
    .run(adminId, aksi, penggunaId, keterangan);
}

function findAll({ penggunaId, limit }) {
  let sql = `
    SELECT l.id, l.aksi, l.pengguna_id AS penggunaId, l.keterangan, l.waktu,
           l.admin_id AS adminId, a.nama AS namaAdmin
    FROM log_aktivitas l
    LEFT JOIN admin a ON a.id = l.admin_id
  `;
  const params = [];
  if (penggunaId) {
    sql += ' WHERE l.pengguna_id = ?';
    params.push(penggunaId);
  }
  sql += ' ORDER BY l.id DESC LIMIT ?';
  params.push(limit);
  return db.prepare(sql).all(...params);
}

module.exports = { catat, findAll };
