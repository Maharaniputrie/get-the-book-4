// Service = menyusun ringkasan data pengguna untuk Dashboard admin.
// Hanya data pengguna yang diambil dari database; data buku & peminjaman di Dashboard masih statis.
const DashboardModel = require('../models/dashboard.model');

const JUMLAH_BULAN = 6;   // grafik pendaftaran menampilkan 6 bulan terakhir
const JUMLAH_ANTREAN = 5; // daftar "perlu diverifikasi" menampilkan 5 pengajuan

// Membuat daftar 6 bulan terakhir (YYYY-MM), termasuk bulan ini
function enamBulanTerakhir(hariIni = new Date()) {
  const daftar = [];
  for (let i = JUMLAH_BULAN - 1; i >= 0; i -= 1) {
    const d = new Date(hariIni.getFullYear(), hariIni.getMonth() - i, 1);
    daftar.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return daftar;
}

function getRingkasanPengguna() {
  const status = DashboardModel.hitungStatus();

  // Bulan tanpa pendaftar tetap ditampilkan dengan jumlah 0
  const perBulan = new Map(DashboardModel.pendaftaranPerBulan().map((r) => [r.bulan, r.jumlah]));
  const pendaftaran = enamBulanTerakhir().map((bulan) => ({ bulan, jumlah: perBulan.get(bulan) || 0 }));

  return {
    ...status,
    pendaftaran,
    menungguVerifikasi: DashboardModel.menungguTerlama(JUMLAH_ANTREAN),
  };
}

module.exports = { getRingkasanPengguna, enamBulanTerakhir };
