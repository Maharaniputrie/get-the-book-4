// Menangkap semua error lalu mengubahnya jadi respons JSON yang rapi
const { sendError } = require('../utils/response');

function errorHandler(err, req, res, next) {
  // Body request bukan JSON yang valid
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Format data tidak valid (harus JSON)');
  }

  // Error yang sengaja dilempar dari service (400, 401, dst.)
  if (err.statusCode) {
    return sendError(res, err.statusCode, err.message);
  }

  // Error lain yang tidak terduga, misalnya database mati
  console.error(err);
  return sendError(res, 500, 'Terjadi kesalahan pada server');
}

module.exports = errorHandler;
