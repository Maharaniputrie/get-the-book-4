// Controller = menerima request Dashboard, memanggil service, lalu mengirim respons
const DashboardService = require('../services/dashboard.service');
const { sendSuccess } = require('../utils/response');

// GET /api/dashboard/pengguna
async function getRingkasanPengguna(req, res, next) {
  try {
    const data = DashboardService.getRingkasanPengguna();
    return sendSuccess(res, 200, 'Ringkasan pengguna berhasil diambil', data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getRingkasanPengguna };
