// Format respons yang SERAGAM untuk semua service.
// Client cukup cek field "success" untuk tahu SUCCESS atau FAIL.

function sendSuccess(res, statusCode, message, data = null) {
  return res.status(statusCode).json({ success: true, message, data });
}

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({ success: false, message, data: null });
}

module.exports = { sendSuccess, sendError };
