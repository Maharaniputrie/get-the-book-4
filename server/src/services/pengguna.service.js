// Service = logika bisnis kelola pengguna (lihat daftar, verifikasi, ubah status akun)
const path = require('path');
const fs = require('fs');
const PenggunaModel = require('../models/pengguna.model');
const LogModel = require('../models/log.model');
const AppError = require('../utils/AppError');

const STATUS_VERIFIKASI = ['Menunggu Verifikasi', 'Terverifikasi', 'Ditolak'];
const STATUS_AKUN = ['Belum Aktif', 'Aktif', 'Suspended', 'Nonaktif'];
const STATUS_AKUN_BISA_DIUBAH = ['Aktif', 'Suspended']; // hanya untuk akun yang sudah terverifikasi

// 1. Daftar pengguna (bisa dicari & difilter)
function getDaftar({ search = '', status = '' }) {
  const kata = String(search).trim();
  const filter = String(status).trim();

  if (filter && !STATUS_VERIFIKASI.includes(filter) && !STATUS_AKUN.includes(filter)) {
    throw new AppError(400, 'Filter status tidak valid');
  }

  return PenggunaModel.findAll({
    search: kata,
    statusVerifikasi: STATUS_VERIFIKASI.includes(filter) ? filter : null,
    statusAkun: STATUS_AKUN.includes(filter) ? filter : null,
  });
}

// 2. Detail satu pengguna
function getDetail(id) {
  const pengguna = PenggunaModel.findById(id);
  if (!pengguna) {
    throw new AppError(404, 'Pengguna tidak ditemukan');
  }
  return pengguna;
}

// 3. Verifikasi membership: keputusan "terima" atau "tolak"
function verifikasi(id, { keputusan, catatan }, adminId = null) {
  if (keputusan !== 'terima' && keputusan !== 'tolak') {
    throw new AppError(400, "Keputusan harus 'terima' atau 'tolak'");
  }
  if (catatan !== undefined && catatan !== null && typeof catatan !== 'string') {
    throw new AppError(400, 'Catatan harus berupa teks');
  }
  if (catatan && catatan.length > 500) {
    throw new AppError(400, 'Catatan maksimal 500 karakter');
  }

  const pengguna = getDetail(id); // otomatis 404 kalau tidak ada

  if (pengguna.statusVerifikasi !== 'Menunggu Verifikasi') {
    throw new AppError(409, 'Pengajuan ini sudah diproses sebelumnya');
  }

  // Microservice "Verifikasi Kelengkapan": semua dokumen harus sudah diperiksa admin
  if (!cekKelengkapan(id).lengkap) {
    throw new AppError(400, 'Semua dokumen verifikasi harus diperiksa terlebih dahulu');
  }

  // Status akun ikut berubah: diterima -> Aktif, ditolak -> Nonaktif
  const statusBaru = keputusan === 'terima' ? 'Terverifikasi' : 'Ditolak';
  const statusAkunBaru = keputusan === 'terima' ? 'Aktif' : 'Nonaktif';
  const catatanBersih = catatan && catatan.trim() ? catatan.trim() : null;
  PenggunaModel.updateVerifikasi(id, statusBaru, statusAkunBaru, catatanBersih);

  LogModel.catat({
    adminId,
    aksi: keputusan === 'terima' ? 'VERIFIKASI_TERIMA' : 'VERIFIKASI_TOLAK',
    penggunaId: id,
    keterangan: catatanBersih ? `Catatan: ${catatanBersih}` : null,
  });

  return PenggunaModel.findById(id);
}

// 4. Ubah status akun: Aktif <-> Suspended
function ubahStatusAkun(id, { statusAkun }, adminId = null) {
  if (!STATUS_AKUN_BISA_DIUBAH.includes(statusAkun)) {
    throw new AppError(400, "Status akun harus 'Aktif' atau 'Suspended'");
  }

  const pengguna = getDetail(id); // otomatis 404 kalau tidak ada

  // Akun yang belum diverifikasi atau ditolak tidak bisa diaktifkan/di-suspend
  if (pengguna.statusVerifikasi !== 'Terverifikasi') {
    throw new AppError(409, 'Status akun hanya dapat diubah untuk akun yang sudah terverifikasi');
  }
  PenggunaModel.updateStatusAkun(id, statusAkun);
  LogModel.catat({ adminId, aksi: 'UBAH_STATUS_AKUN', penggunaId: id, keterangan: `${pengguna.statusAkun} -> ${statusAkun}` });

  return PenggunaModel.findById(id);
}

// 5. Hapus akun pengguna
//    Tidak boleh dihapus kalau masih ada buku yang dipinjam atau denda yang belum lunas
function hapus(id, adminId = null) {
  const pengguna = getDetail(id); // otomatis 404 kalau tidak ada

  const { pinjamanAktif, dendaBelumLunas } = PenggunaModel.countTanggungan(id);
  if (pinjamanAktif > 0 || dendaBelumLunas > 0) {
    throw new AppError(409, 'Akun tidak dapat dihapus. Masih ada peminjaman aktif atau denda yang belum diselesaikan');
  }

  PenggunaModel.deleteById(id);
  LogModel.catat({ adminId, aksi: 'HAPUS_AKUN', penggunaId: id, keterangan: `Akun ${pengguna.nama} dihapus` });
  return { id: pengguna.id, nama: pengguna.nama };
}

// 6. Ambil lokasi file dokumen verifikasi (ktp / foto)
//    File disimpan di folder server/uploads/dokumen.
//    Kalau file milik pengguna belum ada, dipakai file contoh "UJI COBA".
const FOLDER_DOKUMEN = path.join(__dirname, '..', '..', 'uploads', 'dokumen');

function getDokumen(id, jenis, adminId = null) {
  if (jenis !== 'ktp' && jenis !== 'foto') {
    throw new AppError(400, "Jenis dokumen harus 'ktp' atau 'foto'");
  }

  const pengguna = getDetail(id); // otomatis 404 kalau tidak ada
  const namaFile = jenis === 'ktp' ? pengguna.dokumenKtp : pengguna.dokumenFoto;
  if (!namaFile) {
    throw new AppError(404, 'Dokumen belum diunggah oleh pengguna');
  }

  // path.basename mencegah nama file aneh seperti "../../rahasia.txt"
  const fileAsli = path.join(FOLDER_DOKUMEN, path.basename(namaFile));
  const fileContoh = path.join(FOLDER_DOKUMEN, `contoh-${jenis}.png`);

  let lokasi = null;
  if (fs.existsSync(fileAsli)) lokasi = fileAsli;
  else if (fs.existsSync(fileContoh)) lokasi = fileContoh;
  if (!lokasi) throw new AppError(404, 'File dokumen tidak ditemukan di server');

  // Dokumen yang sudah dibuka admin ditandai "sudah diperiksa" dan dicatat di log
  PenggunaModel.markDokumenDiperiksa(id, jenis);
  LogModel.catat({ adminId, aksi: 'LIHAT_DOKUMEN', penggunaId: id, keterangan: `Dokumen ${jenis.toUpperCase()}` });
  return lokasi;
}

// 7. Cek kelengkapan pemeriksaan dokumen (microservice Verifikasi Kelengkapan)
function cekKelengkapan(id) {
  const pengguna = getDetail(id); // otomatis 404 kalau tidak ada
  const ktpDiperiksa = Boolean(pengguna.ktpDiperiksa);
  const fotoDiperiksa = Boolean(pengguna.fotoDiperiksa);
  return { id, ktpDiperiksa, fotoDiperiksa, lengkap: ktpDiperiksa && fotoDiperiksa };
}

// 8. Riwayat aktivitas admin
function getLog({ penggunaId = '', limit = 50 }) {
  const jumlah = Number(limit);
  if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > 200) {
    throw new AppError(400, 'Parameter limit harus angka 1 sampai 200');
  }
  return LogModel.findAll({ penggunaId: String(penggunaId).trim() || null, limit: jumlah });
}

module.exports = { getDaftar, getDetail, verifikasi, ubahStatusAkun, hapus, getDokumen, cekKelengkapan, getLog };
