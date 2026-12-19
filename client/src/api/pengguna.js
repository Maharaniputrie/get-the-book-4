// Fungsi-fungsi untuk memanggil service kelola pengguna di server.
// Setiap request otomatis membawa token login admin.

export function getToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
}

export function getAdmin() {
  const raw = localStorage.getItem('admin') || sessionStorage.getItem('admin');
  return raw ? JSON.parse(raw) : null;
}

export function logout() {
  ['token', 'admin'].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}

// Pembantu: kirim request dan selalu kembalikan { status, success, message, data }
async function request(path, options = {}) {
  try {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
    });
    const body = await res.json().catch(() => ({
      success: false,
      message: 'Respons server tidak valid',
      data: null,
    }));
    return { status: res.status, ...body };
  } catch {
    return { status: 0, success: false, message: 'Tidak dapat terhubung ke server', data: null };
  }
}

export function getDaftarPengguna({ search = '', status = '' } = {}) {
  const query = new URLSearchParams();
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  const qs = query.toString();
  return request(`/api/pengguna${qs ? `?${qs}` : ''}`);
}

export function verifikasiPengguna(id, keputusan, catatan) {
  return request(`/api/pengguna/${encodeURIComponent(id)}/verifikasi`, {
    method: 'PATCH',
    body: JSON.stringify({ keputusan, catatan }),
  });
}

// Mengambil file dokumen (gambar / PDF) lalu mengubahnya jadi alamat sementara
// yang bisa ditampilkan di <img> atau <iframe>
export async function lihatDokumen(id, jenis) {
  try {
    const res = await fetch(`/api/pengguna/${encodeURIComponent(id)}/dokumen/${jenis}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ message: 'Gagal memuat dokumen' }));
      return { status: res.status, success: false, message: body.message };
    }
    const blob = await res.blob();
    return { status: res.status, success: true, url: URL.createObjectURL(blob), type: blob.type };
  } catch {
    return { status: 0, success: false, message: 'Tidak dapat terhubung ke server' };
  }
}

export function hapusPengguna(id) {
  return request(`/api/pengguna/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function ubahStatusAkun(id, statusAkun) {
  return request(`/api/pengguna/${encodeURIComponent(id)}/status-akun`, {
    method: 'PATCH',
    body: JSON.stringify({ statusAkun }),
  });
}

// Ringkasan data pengguna untuk Dashboard (jumlah per status, pendaftaran per bulan, antrean verifikasi)
export function getRingkasanPengguna() {
  return request('/api/dashboard/pengguna');
}
