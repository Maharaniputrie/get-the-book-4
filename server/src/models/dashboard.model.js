// Model = query ringkasan data pengguna untuk Dashboard admin
const db = require('../config/db');

// Jumlah pengguna per status verifikasi dan status akun
function hitungStatus() {
  const hasil = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status_verifikasi = 'Menunggu Verifikasi' THEN 1 ELSE 0 END) AS menunggu,
      SUM(CASE WHEN status_verifikasi = 'Terverifikasi' THEN 1 ELSE 0 END) AS terverifikasi,
      SUM(CASE WHEN status_verifikasi = 'Ditolak' THEN 1 ELSE 0 END) AS ditolak,
      SUM(CASE WHEN status_akun = 'Aktif' THEN 1 ELSE 0 END) AS aktif,
      SUM(CASE WHEN status_akun = 'Suspended' THEN 1 ELSE 0 END) AS suspended
    FROM pengguna
  `).get();
  // SUM menghasilkan null kalau tabel kosong -> ubah jadi 0
  return Object.fromEntries(Object.entries(hasil).map(([k, v]) => [k, v || 0]));
}

// Jumlah pendaftaran per bulan (format bulan: YYYY-MM)
function pendaftaranPerBulan() {
  return db.prepare(`
    SELECT substr(tanggal_pengajuan, 1, 7) AS bulan, COUNT(*) AS jumlah
    FROM pengguna
    WHERE tanggal_pengajuan IS NOT NULL
    GROUP BY bulan
    ORDER BY bulan
  `).all();
}

// Pengajuan yang masih menunggu verifikasi, yang paling lama menunggu di atas
function menungguTerlama(batas) {
  return db.prepare(`
    SELECT id, nama, email, tanggal_pengajuan AS tanggalPengajuan
    FROM pengguna
    WHERE status_verifikasi = 'Menunggu Verifikasi'
    ORDER BY tanggal_pengajuan ASC, id ASC
    LIMIT ?
  `).all(batas);
}

module.exports = { hitungStatus, pendaftaranPerBulan, menungguTerlama };
