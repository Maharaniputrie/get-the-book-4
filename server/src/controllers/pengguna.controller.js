// Controller = menerima request, memanggil service, lalu mengirim respons
const PenggunaService = require('../services/pengguna.service');
const { sendSuccess } = require('../utils/response');

// GET /api/pengguna?search=...&status=...
async function getDaftar(req, res, next) {
  try {
    const { search, status } = req.query;
    const data = PenggunaService.getDaftar({ search, status });
    return sendSuccess(res, 200, 'Data pengguna berhasil diambil', data);
  } catch (err) {
    next(err);
  }
}

// GET /api/pengguna/:id
async function getDetail(req, res, next) {
  try {
    const data = PenggunaService.getDetail(req.params.id);
    return sendSuccess(res, 200, 'Detail pengguna berhasil diambil', data);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/pengguna/:id/verifikasi   body: { keputusan, catatan }
async function verifikasi(req, res, next) {
  try {
    const { keputusan, catatan } = req.body || {};
    const data = PenggunaService.verifikasi(req.params.id, { keputusan, catatan }, req.admin.id);
    const pesan = keputusan === 'terima' ? 'Verifikasi berhasil' : 'Verifikasi ditolak';
    return sendSuccess(res, 200, pesan, data);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/pengguna/:id/status-akun   body: { statusAkun }
async function ubahStatusAkun(req, res, next) {
  try {
    const { statusAkun } = req.body || {};
    const data = PenggunaService.ubahStatusAkun(req.params.id, { statusAkun }, req.admin.id);
    return sendSuccess(res, 200, 'Status akun berhasil diubah', data);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/pengguna/:id
async function hapus(req, res, next) {
  try {
    const data = PenggunaService.hapus(req.params.id, req.admin.id);
    return sendSuccess(res, 200, 'Akun berhasil dihapus', data);
  } catch (err) {
    next(err);
  }
}

// GET /api/pengguna/:id/dokumen/:jenis   (jenis = ktp / foto)
// Mengirim file gambar/PDF dokumen verifikasi
async function getDokumen(req, res, next) {
  try {
    const lokasiFile = PenggunaService.getDokumen(req.params.id, req.params.jenis, req.admin.id);
    return res.sendFile(lokasiFile);
  } catch (err) {
    next(err);
  }
}

// GET /api/pengguna/:id/kelengkapan
async function cekKelengkapan(req, res, next) {
  try {
    const data = PenggunaService.cekKelengkapan(req.params.id);
    return sendSuccess(res, 200, 'Status pemeriksaan dokumen berhasil diambil', data);
  } catch (err) {
    next(err);
  }
}

// GET /api/log-aktivitas?penggunaId=...&limit=...
async function getLog(req, res, next) {
  try {
    const { penggunaId, limit } = req.query;
    const data = PenggunaService.getLog({ penggunaId, limit });
    return sendSuccess(res, 200, 'Log aktivitas berhasil diambil', data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getDaftar, getDetail, verifikasi, ubahStatusAkun, hapus, getDokumen, cekKelengkapan, getLog };
