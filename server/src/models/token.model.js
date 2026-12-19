// Model = daftar token yang sudah dicabut saat logout
const db = require('../config/db');

function cabut(jti, kedaluwarsa) {
  db.prepare('DELETE FROM token_dicabut WHERE kedaluwarsa < ?').run(Math.floor(Date.now() / 1000)); // bersihkan yang sudah habis
  db.prepare('INSERT OR IGNORE INTO token_dicabut (jti, kedaluwarsa) VALUES (?, ?)').run(jti, kedaluwarsa);
}

function sudahDicabut(jti) {
  return Boolean(db.prepare('SELECT 1 FROM token_dicabut WHERE jti = ?').get(jti));
}

module.exports = { cabut, sudahDicabut };
