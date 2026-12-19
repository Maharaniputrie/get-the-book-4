// Model = lapisan yang langsung bicara dengan database (tabel pengguna)
const db = require('../config/db');

// Nama kolom di database diubah jadi camelCase supaya enak dipakai di JavaScript
const KOLOM = `
  id, nama, username, email,
  status_verifikasi AS statusVerifikasi,
  status_akun AS statusAkun,
  tanggal_pengajuan AS tanggalPengajuan,
  dokumen_ktp AS dokumenKtp,
  dokumen_foto AS dokumenFoto,
  catatan_verifikasi AS catatanVerifikasi,
  diverifikasi_pada AS diverifikasiPada,
  ktp_diperiksa AS ktpDiperiksa,
  foto_diperiksa AS fotoDiperiksa
`;

function findAll({ search, statusVerifikasi, statusAkun }) {
  let sql = `SELECT ${KOLOM} FROM pengguna WHERE 1 = 1`;
  const params = [];

  if (search) {
    sql += ' AND (id LIKE ? OR nama LIKE ? OR username LIKE ? OR email LIKE ?)';
    const kata = `%${search}%`;
    params.push(kata, kata, kata, kata);
  }
  if (statusVerifikasi) {
    sql += ' AND status_verifikasi = ?';
    params.push(statusVerifikasi);
  }
  if (statusAkun) {
    sql += ' AND status_akun = ?';
    params.push(statusAkun);
  }

  sql += ' ORDER BY id';
  return db.prepare(sql).all(...params);
}

function findById(id) {
  return db.prepare(`SELECT ${KOLOM} FROM pengguna WHERE id = ?`).get(id) || null;
}

function updateVerifikasi(id, statusVerifikasi, statusAkun, catatan) {
  db.prepare(`
    UPDATE pengguna
    SET status_verifikasi = ?, status_akun = ?, catatan_verifikasi = ?, diverifikasi_pada = datetime('now', 'localtime')
    WHERE id = ?
  `).run(statusVerifikasi, statusAkun, catatan, id);
}

// Menandai dokumen sudah diperiksa (dibuka) oleh admin. jenis = 'ktp' / 'foto'
function markDokumenDiperiksa(id, jenis) {
  const kolom = jenis === 'ktp' ? 'ktp_diperiksa' : 'foto_diperiksa'; // nama kolom dari daftar tetap, bukan dari input
  db.prepare(`UPDATE pengguna SET ${kolom} = 1 WHERE id = ?`).run(id);
}

function updateStatusAkun(id, statusAkun) {
  db.prepare('UPDATE pengguna SET status_akun = ? WHERE id = ?').run(statusAkun, id);
}

// Menghitung tanggungan pengguna: buku yang masih dipinjam + denda yang belum lunas
function countTanggungan(id) {
  const hasil = db.prepare(`
    SELECT
      SUM(CASE WHEN status = 'Dipinjam' THEN 1 ELSE 0 END) AS pinjamanAktif,
      SUM(CASE WHEN denda > 0 AND denda_lunas = 0 THEN 1 ELSE 0 END) AS dendaBelumLunas
    FROM peminjaman
    WHERE pengguna_id = ?
  `).get(id);
  return {
    pinjamanAktif: hasil.pinjamanAktif || 0,
    dendaBelumLunas: hasil.dendaBelumLunas || 0,
  };
}

// Menghapus pengguna beserta riwayat peminjamannya (dalam satu transaksi)
const deleteById = db.transaction((id) => {
  db.prepare('DELETE FROM peminjaman WHERE pengguna_id = ?').run(id);
  db.prepare('DELETE FROM pengguna WHERE id = ?').run(id);
});

module.exports = {
  findAll, findById, updateVerifikasi, updateStatusAkun, countTanggungan, deleteById, markDokumenDiperiksa,
};
