// Error khusus yang membawa status code HTTP.
// Dipakai service untuk memberi tahu controller: "gagal, dengan status sekian".
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
