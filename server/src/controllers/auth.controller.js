// Controller = menerima request dari client, memanggil service,
// lalu mengirim respons balik ke client.
const AuthService = require('../services/auth.service');
const { sendSuccess } = require('../utils/response');

// POST /api/auth/admin/login   body: { email, password, remember }
async function loginAdmin(req, res, next) {
  try {
    const { email, password, remember } = req.body || {};
    const result = await AuthService.loginAdmin({ email, password, remember: Boolean(remember) });
    return sendSuccess(res, 200, 'Login berhasil', result);
  } catch (err) {
    next(err); // diteruskan ke errorHandler
  }
}

// POST /api/auth/admin/logout   header: Authorization: Bearer <token>
async function logoutAdmin(req, res, next) {
  try {
    const data = AuthService.logoutAdmin(req.admin);
    return sendSuccess(res, 200, 'Logout berhasil', data);
  } catch (err) {
    next(err);
  }
}

module.exports = { loginAdmin, logoutAdmin };
