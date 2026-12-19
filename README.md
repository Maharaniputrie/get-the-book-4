# Get The Book

Web peminjaman buku: **Node.js + Express + SQLite** (server) dan **React + Vite** (client).

Halaman yang sudah ada: Landing Page, Pilih Role, Login Admin, Dashboard, dan Kelola Pengguna (verifikasi membership).

## Struktur folder

```
get-the-book/
├── server/                     ← backend (service)
│   ├── data/                   ← file database SQLite (dibuat otomatis)
│   ├── .env.example            ← contoh konfigurasi
│   └── src/
│       ├── index.js            ← titik masuk server
│       ├── config/db.js        ← koneksi SQLite + buat tabel & admin contoh otomatis
│       ├── routes/             ← daftar endpoint
│       ├── controllers/        ← terima request, kirim respons
│       ├── services/           ← logika bisnis (login admin)
│       ├── models/             ← query ke database
│       ├── middleware/         ← penangan error
│       └── utils/              ← format respons & AppError
└── client/                     ← frontend React
    └── src/
        ├── api/auth.js         ← memanggil service login
        ├── components/         ← Logo & ikon
        └── pages/              ← LandingPage, PilihRole, LoginAdmin, AdminDashboard
```

## Cara menjalankan

Tidak perlu instal database apa pun. File database, tabel, dan akun admin contoh dibuat otomatis saat server pertama kali jalan.

1. Server:
   ```bash
   cd server
   npm install
   cp .env.example .env     # Windows: copy .env.example .env
   npm run dev
   ```
2. Client (terminal baru):
   ```bash
   cd client
   npm install
   npm run dev
   ```
3. Buka http://localhost:5173

Ingin melihat isi database? Install extension VS Code **SQLite Viewer**, lalu klik file `server/data/get_the_book.db`.

Ingin mengulang database dari awal? Matikan server, hapus folder `server/data`, lalu jalankan `npm run dev` lagi.

Akun admin contoh (kredensial dari Tim IT): email `admin@getthebook.com`, password `admin123`.

## Service: Login dan Logout Admin

| Method | Path | Description | Input Parameters | Return Values |
|---|---|---|---|---|
| POST | `/api/auth/admin/login` | Login admin dengan email dan password dari Tim IT. Diblokir 15 menit setelah 5x gagal berturut-turut | Body JSON: `email`, `password`, `remember` (opsional) | `{ success, message, data: { token, admin: { id, nama, username, email } } }` |
| POST | `/api/auth/admin/logout` | Mengakhiri sesi: token dicabut dan tidak bisa dipakai lagi | Header `Authorization: Bearer <token>` | `{ success, message: "Logout berhasil", data: { id } }` |

### Skenario uji Login dan Logout (Postman)

| No | Skenario | Request | Status | Hasil yang diharapkan |
|---|---|---|---|---|
| 1 | Login dengan data benar | POST `/api/auth/admin/login` `{"email":"admin@getthebook.com","password":"admin123"}` | 200 | "Login berhasil", ada token |
| 2 | Password salah | POST, `{"email":"admin@getthebook.com","password":"salah"}` | 401 | "Email atau password salah." |
| 3 | Field kosong | POST, `{"email":"","password":""}` | 400 | "Email dan Password wajib diisi." |
| 4 | Format email salah | POST, `{"email":"admin","password":"admin123"}` | 400 | "Format email tidak valid." |
| 5 | Gagal 5x berturut-turut | Ulangi skenario 2 sebanyak 5 kali | 429 | "Akun Anda terblokir sementara selama 15 menit ..." |
| 6 | Logout | POST `/api/auth/admin/logout` dengan Bearer Token | 200 | "Logout berhasil" |
| 7 | Memakai token setelah logout | GET `/api/pengguna` dengan token yang sama | 401 | "Sesi Anda telah berakhir. Silakan login kembali." |

Kalau akun terlanjur terblokir saat latihan: tunggu 15 menit, atau matikan server, hapus folder `server/data`, lalu jalankan lagi.

## Dashboard

Buka menu **Dashboard** di sidebar (`/admin/dashboard`).

- **Bagian Pengguna (dinamis):** diambil dari database lewat `GET /api/dashboard/pengguna` (wajib token admin). Isinya jumlah pengguna per status, grafik pendaftaran 6 bulan terakhir, dan 5 pengajuan yang paling lama menunggu verifikasi. Angkanya langsung berubah setelah admin memverifikasi, menolak, atau menghapus akun.
- **Bagian Buku dan peminjaman (statis):** angka contoh yang ditulis langsung di `client/src/pages/Dashboard.jsx` (bagian `DATA STATIS`).

## Service: Kelola Pengguna

Semua endpoint di bawah ini **wajib login admin**. Kirim header `Authorization: Bearer <token>` (token didapat dari respons Login Admin).

| Method | Path | Description | Input Parameters | Return Values |
|---|---|---|---|---|
| GET | `/api/pengguna` | Menampilkan daftar pengguna, bisa dicari dan difilter | Query (opsional): `search` (string), `status` (Menunggu Verifikasi / Terverifikasi / Ditolak / Aktif / Suspended) | `{ success, message, data: [ { id, nama, username, email, statusVerifikasi, statusAkun, tanggalPengajuan, dokumenKtp, dokumenFoto, catatanVerifikasi, diverifikasiPada } ] }` |
| GET | `/api/pengguna/:id` | Menampilkan detail satu pengguna | Path: `id` (contoh `USR00001`) | `{ success, message, data: { ...data pengguna } }` |
| PATCH | `/api/pengguna/:id/verifikasi` | Memverifikasi (terima/tolak) pengajuan membership | Path: `id`; Body JSON: `keputusan` ("terima" / "tolak"), `catatan` (string, opsional, maks. 500 karakter) | `{ success, message: "Verifikasi berhasil" / "Verifikasi ditolak", data: { ...data pengguna terbaru } }` |
| GET | `/api/pengguna/:id/dokumen/:jenis` | Menampilkan file dokumen verifikasi (gambar/PDF) | Path: `id`, `jenis` ("ktp" / "foto") | File gambar/PDF. Kalau gagal: `{ success: false, message }` (400 / 404) |
| GET | `/api/pengguna/:id/kelengkapan` | Cek apakah semua dokumen sudah diperiksa admin | Path: `id` | `{ success, message, data: { id, ktpDiperiksa, fotoDiperiksa, lengkap } }` |
| GET | `/api/log-aktivitas` | Riwayat aksi admin (lihat dokumen, verifikasi, ubah status, hapus) | Query (opsional): `penggunaId`, `limit` (1–200, default 50) | `{ success, message, data: [ { id, aksi, penggunaId, keterangan, waktu, namaAdmin } ] }` |
| DELETE | `/api/pengguna/:id` | Menghapus akun pengguna. Ditolak kalau masih ada peminjaman aktif atau denda belum lunas | Path: `id` (contoh `USR00002`) | `{ success, message: "Akun berhasil dihapus", data: { id, nama } }` |
| PATCH | `/api/pengguna/:id/status-akun` | Mengubah status akun (suspend / aktifkan) | Path: `id`; Body JSON: `statusAkun` ("Aktif" / "Suspended") | `{ success, message, data: { ...data pengguna terbaru } }` |

### Skenario uji Kelola Pengguna (Postman)

Langkah awal: login dulu lewat `POST /api/auth/admin/login`, salin `token`, lalu di Postman buka tab **Authorization** → pilih **Bearer Token** → tempel token.

| No | Skenario | Request | Status | Hasil yang diharapkan |
|---|---|---|---|---|
| 1 | Lihat semua pengguna | GET `/api/pengguna` | 200 | Daftar 2 pengguna |
| 2 | Cari pengguna | GET `/api/pengguna?search=nadia` | 200 | Hanya Nadia Putri |
| 3 | Filter status | GET `/api/pengguna?status=Suspended` | 200 | Hanya Rizky Ananda |
| 4 | Verifikasi diterima | PATCH `/api/pengguna/USR00001/verifikasi` `{"keputusan":"terima","catatan":"Dokumen lengkap"}` | 200 | "Verifikasi berhasil", status jadi Terverifikasi |
| 5 | Tanpa token | GET `/api/pengguna` (Authorization: No Auth) | 401 | "Silakan login terlebih dahulu" |
| 6 | Token salah | GET `/api/pengguna` (Bearer token asal) | 401 | "Sesi login sudah habis, silakan login ulang" |
| 7 | Keputusan tidak valid | PATCH `/api/pengguna/USR00001/verifikasi` `{"keputusan":"ya"}` | 400 | "Keputusan harus 'terima' atau 'tolak'" |
| 8 | Pengguna tidak ada | PATCH `/api/pengguna/USR99999/verifikasi` `{"keputusan":"terima"}` | 404 | "Pengguna tidak ditemukan" |
| 9 | Verifikasi dua kali | Ulangi skenario 4 | 409 | "Pengajuan ini sudah diproses sebelumnya" |
| 10 | Filter tidak valid | GET `/api/pengguna?status=abc` | 400 | "Filter status tidak valid" |

Ingin mengulang data dari awal (misalnya Nadia kembali "Menunggu Verifikasi")? Matikan server, hapus folder `server/data`, lalu jalankan `npm run dev` lagi.

### Skenario uji Hapus Pengguna (Postman)

Data contoh: **Nadia (USR00001)** masih meminjam buku sehingga tidak bisa dihapus, sedangkan **Rizky (USR00002)** tidak punya tanggungan sehingga bisa dihapus. Jangan lupa isi Bearer Token.

| No | Skenario | Request | Status | Hasil yang diharapkan |
|---|---|---|---|---|
| 1 | Hapus pengguna tanpa tanggungan | DELETE `/api/pengguna/USR00002` | 200 | "Akun berhasil dihapus" |
| 2 | Hapus pengguna yang masih meminjam | DELETE `/api/pengguna/USR00001` | 409 | "Akun tidak dapat dihapus. Masih ada peminjaman aktif atau denda yang belum diselesaikan" |
| 3 | Hapus pengguna yang tidak ada | DELETE `/api/pengguna/USR99999` | 404 | "Pengguna tidak ditemukan" |
| 4 | Hapus pengguna yang sudah dihapus | Ulangi skenario 1 | 404 | "Pengguna tidak ditemukan" |
| 5 | Hapus tanpa login | DELETE `/api/pengguna/USR00002` (No Auth) | 401 | "Silakan login terlebih dahulu" |

Di aplikasi web, toast **"Gagal menghapus akun"** muncul kalau server error atau mati. Untuk mencobanya: buka konfirmasi hapus, matikan server (Control + C), lalu klik Hapus.

### Dokumen verifikasi
File dokumen disimpan di `server/uploads/dokumen/`. Kalau file milik pengguna (misalnya `KTP_Nadia.jpg`) belum ada di folder itu, server memakai file contoh `contoh-ktp.png` atau `contoh-foto.png` yang bertuliskan "UJI COBA". Mau memakai file sendiri? Taruh file dengan nama yang sama persis seperti di database, misalnya `KTP_Nadia.jpg`, ke folder tersebut.

### Aturan tambahan Verifikasi Akun
- Membuka dokumen (`GET /api/pengguna/:id/dokumen/:jenis`) otomatis menandai dokumen itu "sudah diperiksa" dan mencatatnya di log aktivitas.
- Verifikasi (terima atau tolak) ditolak dengan status **400** "Semua dokumen verifikasi harus diperiksa terlebih dahulu" sampai KTP dan foto diri sudah dibuka.
- Di halaman web, tombol Tolak meminta konfirmasi dulu, dan pratinjau dokumen ditampilkan dengan watermark.

| No | Skenario | Request | Status | Hasil yang diharapkan |
|---|---|---|---|---|
| 1 | Verifikasi sebelum dokumen diperiksa | PATCH `/api/pengguna/USR00001/verifikasi` `{"keputusan":"terima"}` | 400 | "Semua dokumen verifikasi harus diperiksa terlebih dahulu" |
| 2 | Buka dokumen KTP dan foto | GET `/api/pengguna/USR00001/dokumen/ktp` lalu `/dokumen/foto` | 200 | File gambar tampil |
| 3 | Cek kelengkapan | GET `/api/pengguna/USR00001/kelengkapan` | 200 | `lengkap: true` |
| 4 | Verifikasi setelah lengkap | Ulangi skenario 1 | 200 | "Verifikasi berhasil" |
| 5 | Lihat log aktivitas | GET `/api/log-aktivitas?penggunaId=USR00001` | 200 | Tercatat LIHAT_DOKUMEN (2x) dan VERIFIKASI_TERIMA |
