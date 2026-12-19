// Fungsi untuk memanggil service login dan logout admin di server Node.js.
// Selalu mengembalikan objek { status, success, message, data }.
import { getToken } from './pengguna.js';

async function kirim(path, options) {
  try {
    const res = await fetch(path, options);
    const body = await res.json().catch(() => ({
      success: false,
      message: 'Respons server tidak valid',
      data: null,
    }));
    return { status: res.status, ...body };
  } catch {
    // Server mati / koneksi terputus
    return { status: 0, success: false, message: 'Tidak dapat terhubung ke server', data: null };
  }
}

export function loginAdmin({ email, password, remember }) {
  return kirim('/api/auth/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, remember }),
  });
}

// Mencabut token di server supaya tidak bisa dipakai lagi
export function logoutAdmin() {
  return kirim('/api/auth/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
  });
}
