// Middleware (utility Otorisasi): memastikan request berasal dari admin yang sudah login.
// Client harus mengirim header:  Authorization: Bearer <token dari login>
const jwt = require('jsonwebtoken');
const TokenModel = require('../models/token.model');
const { sendError } = require('../utils/response');

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const [tipe, token] = header.split(' ');

  if (tipe !== 'Bearer' || !token) {
    return sendError(res, 401, 'Silakan login terlebih dahulu');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET || 'rahasia-default-get-the-book');
  } catch {
    return sendError(res, 401, 'Sesi Anda telah berakhir. Silakan login kembali.'); // token expired / tidak valid
  }

  if (payload.role !== 'admin') {
    return sendError(res, 403, 'Akses hanya untuk admin');
  }
  // Token yang sudah dipakai logout (dicabut), atau token lama tanpa ID, tidak boleh dipakai lagi
  if (!payload.jti || TokenModel.sudahDicabut(payload.jti)) {
    return sendError(res, 401, 'Sesi Anda telah berakhir. Silakan login kembali.');
  }

  req.admin = payload; // berisi id, role, jti, exp
  next();
}

module.exports = requireAdmin;
