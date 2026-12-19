// Koneksi ke database SQLite.
// Database-nya hanya berupa satu file: server/data/get_the_book.db
// File, tabel, dan data contoh dibuat OTOMATIS saat server pertama kali jalan.
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'get_the_book.db'));

// ===== Tabel admin =====
db.exec(`
  CREATE TABLE IF NOT EXISTS admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,            -- disimpan dalam bentuk hash (bcrypt), bukan teks asli
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Kolom untuk membatasi percobaan login gagal (ditambahkan otomatis ke database lama)
const kolomAdmin = db.prepare('PRAGMA table_info(admin)').all().map((k) => k.name);
if (!kolomAdmin.includes('gagal_login')) {
  db.exec(`
    ALTER TABLE admin ADD COLUMN gagal_login INTEGER NOT NULL DEFAULT 0;  -- jumlah gagal login berturut-turut
    ALTER TABLE admin ADD COLUMN terkunci_sampai INTEGER;                 -- waktu (ms) akun terbuka lagi
  `);
}

// ===== Tabel token yang sudah dicabut (hasil logout) =====
db.exec(`
  CREATE TABLE IF NOT EXISTS token_dicabut (
    jti TEXT PRIMARY KEY,          -- ID unik token
    kedaluwarsa INTEGER NOT NULL   -- waktu token habis (detik); setelah itu baris boleh dihapus
  )
`);

// ===== Tabel pengguna (peminjam) =====
db.exec(`
  CREATE TABLE IF NOT EXISTS pengguna (
    id TEXT PRIMARY KEY,                                         -- contoh: USR00001
    nama TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    status_verifikasi TEXT NOT NULL DEFAULT 'Menunggu Verifikasi', -- Menunggu Verifikasi / Terverifikasi / Ditolak
    status_akun TEXT NOT NULL DEFAULT 'Belum Aktif',             -- Belum Aktif / Aktif / Suspended / Nonaktif
    tanggal_pengajuan TEXT,
    dokumen_ktp TEXT,
    dokumen_foto TEXT,
    catatan_verifikasi TEXT,
    diverifikasi_pada TEXT,
    ktp_diperiksa INTEGER NOT NULL DEFAULT 0,                    -- 1 = dokumen KTP sudah dibuka admin
    foto_diperiksa INTEGER NOT NULL DEFAULT 0                    -- 1 = foto diri sudah dibuka admin
  )
`);

// Database lama (dibuat sebelum fitur indikator pemeriksaan) belum punya kolom di atas.
// Tambahkan otomatis supaya data lama tidak perlu dihapus.
const kolomPengguna = db.prepare('PRAGMA table_info(pengguna)').all().map((k) => k.name);
if (!kolomPengguna.includes('ktp_diperiksa')) {
  db.exec(`
    ALTER TABLE pengguna ADD COLUMN ktp_diperiksa INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE pengguna ADD COLUMN foto_diperiksa INTEGER NOT NULL DEFAULT 0;
    UPDATE pengguna SET ktp_diperiksa = 1, foto_diperiksa = 1 WHERE status_verifikasi <> 'Menunggu Verifikasi';
  `);
  console.log('Kolom indikator pemeriksaan dokumen ditambahkan ke tabel pengguna');
}

// ===== Tabel log aktivitas admin =====
db.exec(`
  CREATE TABLE IF NOT EXISTS log_aktivitas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER,                         -- admin yang melakukan aksi
    aksi TEXT NOT NULL,                       -- LIHAT_DOKUMEN / VERIFIKASI_TERIMA / VERIFIKASI_TOLAK / UBAH_STATUS_AKUN / HAPUS_AKUN
    pengguna_id TEXT,                         -- akun pengguna yang terkena aksi
    keterangan TEXT,
    waktu TEXT DEFAULT (datetime('now', 'localtime'))
  )
`);

// ===== Tabel peminjaman (dipakai untuk mengecek boleh/tidaknya akun dihapus) =====
db.exec(`
  CREATE TABLE IF NOT EXISTS peminjaman (
    id TEXT PRIMARY KEY,                       -- contoh: PJM00001
    pengguna_id TEXT NOT NULL,                 -- ID pengguna yang meminjam
    judul_buku TEXT NOT NULL,
    tanggal_pinjam TEXT,
    status TEXT NOT NULL DEFAULT 'Dipinjam',   -- Dipinjam / Dikembalikan
    denda INTEGER NOT NULL DEFAULT 0,          -- dalam rupiah
    denda_lunas INTEGER NOT NULL DEFAULT 1     -- 1 = sudah lunas, 0 = belum
  )
`);

// Akun admin contoh (kalau tabel admin masih kosong)
const jumlahAdmin = db.prepare('SELECT COUNT(*) AS jumlah FROM admin').get().jumlah;
if (jumlahAdmin === 0) {
  db.prepare('INSERT INTO admin (nama, username, email, password) VALUES (?, ?, ?, ?)').run(
    'Admin Get The Book',
    'admin',
    'admin@getthebook.com',
    bcrypt.hashSync('admin123', 10)
  );
  console.log('Akun admin contoh dibuat -> username: admin | password: admin123');
}

// Status akun mengikuti status verifikasi:
// - Menunggu Verifikasi -> Belum Aktif (belum bisa meminjam)
// - Ditolak             -> Nonaktif
// - Terverifikasi       -> Aktif atau Suspended (diatur admin)
function statusAkunAwal(verifikasi, akun) {
  if (verifikasi === 'Menunggu Verifikasi') return 'Belum Aktif';
  if (verifikasi === 'Ditolak') return 'Nonaktif';
  return akun;
}

// Menyelaraskan database lama yang status akunnya belum mengikuti status verifikasi
db.exec(`
  UPDATE pengguna SET status_akun = 'Belum Aktif'
  WHERE status_verifikasi = 'Menunggu Verifikasi' AND status_akun <> 'Belum Aktif';
  UPDATE pengguna SET status_akun = 'Nonaktif'
  WHERE status_verifikasi = 'Ditolak' AND status_akun <> 'Nonaktif';
`);

// ===== Data contoh =====
// Hanya dimasukkan kalau tabelnya masih kosong.
// Ingin memakai data contoh terbaru? Matikan server, hapus folder server/data, lalu jalankan lagi.

// [id, nama, username, email, status verifikasi, status akun, tanggal pengajuan]
const DATA_PENGGUNA = [
  ['USR00001', 'Nadia Putri', 'nadiaptr_', 'nadiaptr17@gmail.com', 'Terverifikasi', 'Aktif', '2026-10-20'],
  ['USR00002', 'Rizky Ananda', 'nandarizky9', 'ananda.rizky@gmail.com', 'Terverifikasi', 'Suspended', '2026-10-12'],
  ['USR00003', 'Dimas Prasetyo', 'dimasprs', 'dimas.prasetyo@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-28'],
  ['USR00004', 'Salsabila Rahma', 'salsarhm', 'salsabila.rahma@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-11-03'],
  ['USR00005', 'Fajar Nugroho', 'fajarngr', 'fajar.nugroho@gmail.com', 'Ditolak', 'Aktif', '2026-10-30'],
  ['USR00006', 'Aulia Kirana', 'auliakrn', 'aulia.kirana@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-15'],
  ['USR00007', 'Bagas Saputra', 'bagas_sp', 'bagas.saputra@gmail.com', 'Terverifikasi', 'Suspended', '2026-08-22'],
  ['USR00008', 'Citra Lestari', 'citralst', 'citra.lestari@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-11-10'],
  ['USR00009', 'Raka Firmansyah', 'rakafrm', 'raka.firmansyah@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-05'],
  ['USR00010', 'Intan Permata', 'intanprmt', 'intan.permata@gmail.com', 'Ditolak', 'Aktif', '2026-11-18'],
  ['USR00011', 'Yoga Pratama', 'yogaprtm', 'yoga.pratama@gmail.com', 'Terverifikasi', 'Aktif', '2026-10-02'],
  ['USR00012', 'Maya Anggraini', 'mayaanggr', 'maya.anggraini@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-11-25'],
  ['USR00013', 'Arief Hidayat', 'ariefhdy', 'arief.hidayat@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-30'],
  ['USR00014', 'Putri Ramadhani', 'putriramad', 'putri.ramadhani@gmail.com', 'Terverifikasi', 'Suspended', '2026-09-20'],
  ['USR00015', 'Kevin Wijaya', 'kevinwjy', 'kevin.wijaya@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-01'],
  ['USR00016', 'Rina Oktaviani', 'rinaokt', 'rina.oktaviani@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-18'],
  ['USR00017', 'Hendra Gunawan', 'hendragnw', 'hendra.gunawan@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-19'],
  ['USR00018', 'Siti Nurhaliza', 'sitinrh', 'siti.nurhaliza@gmail.com', 'Ditolak', 'Aktif', '2026-10-18'],
  ['USR00019', 'Andi Saputra', 'andisptr', 'andi.saputra@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-04'],
  ['USR00020', 'Dewi Anjani', 'dewianj', 'dewi.anjani@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-11-18'],
  ['USR00021', 'Bima Sakti', 'bimasakti', 'bima.sakti@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-19'],
  ['USR00022', 'Laras Wulandari', 'laraswln', 'laras.wulandari@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-20'],
  ['USR00023', 'Taufik Hidayat', 'taufikhdy', 'taufik.hidayat@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-16'],
  ['USR00024', 'Nabila Zahra', 'nabilazhr', 'nabila.zahra@gmail.com', 'Terverifikasi', 'Suspended', '2026-11-25'],
  ['USR00025', 'Reza Mahendra', 'rezamhd', 'reza.mahendra@gmail.com', 'Ditolak', 'Aktif', '2026-10-15'],
  ['USR00026', 'Anisa Fitri', 'anisaftr', 'anisa.fitri@gmail.com', 'Terverifikasi', 'Aktif', '2026-12-04'],
  ['USR00027', 'Galih Ramadhan', 'galihrmd', 'galih.ramadhan@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-23'],
  ['USR00028', 'Melati Suryani', 'melatisry', 'melati.suryani@gmail.com', 'Terverifikasi', 'Aktif', '2026-09-03'],
  ['USR00029', 'Ilham Akbar', 'ilhamakb', 'ilham.akbar@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-06'],
  ['USR00030', 'Tiara Maharani', 'tiaramhr', 'tiara.maharani@gmail.com', 'Terverifikasi', 'Suspended', '2026-11-10'],
  ['USR00031', 'Wahyu Setiawan', 'wahyustw', 'wahyu.setiawan@gmail.com', 'Ditolak', 'Aktif', '2026-08-04'],
  ['USR00032', 'Vina Amelia', 'vinaaml', 'vina.amelia@gmail.com', 'Terverifikasi', 'Aktif', '2026-11-06'],
  ['USR00033', 'Rafi Alfarizi', 'rafialf', 'rafi.alfarizi@gmail.com', 'Terverifikasi', 'Aktif', '2026-10-05'],
  ['USR00034', 'Kartika Sari', 'kartikasr', 'kartika.sari@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-11-22'],
  ['USR00035', 'Agus Salim', 'agussalim', 'agus.salim@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-25'],
  ['USR00036', 'Zahra Aulia', 'zahraaul', 'zahra.aulia@gmail.com', 'Terverifikasi', 'Suspended', '2026-10-11'],
  ['USR00037', 'Fikri Haikal', 'fikrihkl', 'fikri.haikal@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-10'],
  ['USR00038', 'Novi Rahmawati', 'novirhm', 'novi.rahmawati@gmail.com', 'Terverifikasi', 'Aktif', '2026-11-03'],
  ['USR00039', 'Ivan Kurniawan', 'ivankrn', 'ivan.kurniawan@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-02'],
  ['USR00040', 'Shinta Dewi', 'shintadw', 'shinta.dewi@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-24'],
  ['USR00041', 'Rudi Hartono', 'rudihrt', 'rudi.hartono@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-05'],
  ['USR00042', 'Ayu Lestari', 'ayulst', 'ayu.lestari@gmail.com', 'Terverifikasi', 'Suspended', '2026-11-22'],
  ['USR00043', 'Doni Saputra', 'donisptr', 'doni.saputra@gmail.com', 'Terverifikasi', 'Aktif', '2026-10-01'],
  ['USR00044', 'Lina Marlina', 'linamrl', 'lina.marlina@gmail.com', 'Terverifikasi', 'Aktif', '2026-11-20'],
  ['USR00045', 'Farhan Maulana', 'farhanml', 'farhan.maulana@gmail.com', 'Ditolak', 'Aktif', '2026-08-16'],
  ['USR00046', 'Sekar Ayu', 'sekarayu', 'sekar.ayu@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-07'],
  ['USR00047', 'Hafiz Ramadhan', 'hafizrmd', 'hafiz.ramadhan@gmail.com', 'Terverifikasi', 'Aktif', '2026-10-05'],
  ['USR00048', 'Keisha Putri', 'keishap', 'keisha.putri@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-08'],
  ['USR00049', 'Yusuf Maulana', 'yusufml', 'yusuf.maulana@gmail.com', 'Terverifikasi', 'Aktif', '2026-08-06'],
  ['USR00050', 'Clara Natalia', 'claranat', 'clara.natalia@gmail.com', 'Menunggu Verifikasi', 'Aktif', '2026-12-03'],
];

// [id, id pengguna, judul buku, tanggal pinjam, status, denda (Rp), denda lunas (1 = ya, 0 = belum)]
// Pengguna yang masih meminjam / punya denda belum lunas TIDAK BISA dihapus:
// contohnya Nadia, Dimas, Arief (masih meminjam) serta Aulia, Bagas (denda belum lunas)
const DATA_PEMINJAMAN = [
  ['PJM00001', 'USR00001', 'Laskar Pelangi', '2026-12-01', 'Dipinjam', 0, 1],
  ['PJM00002', 'USR00002', 'Bumi Manusia', '2026-10-15', 'Dikembalikan', 0, 1],
  ['PJM00003', 'USR00003', 'Filosofi Teras', '2026-12-05', 'Dipinjam', 0, 1],
  ['PJM00004', 'USR00006', 'Negeri 5 Menara', '2026-10-20', 'Dikembalikan', 15000, 0],
  ['PJM00005', 'USR00007', 'Ronggeng Dukuh Paruk', '2026-09-10', 'Dikembalikan', 25000, 0],
  ['PJM00006', 'USR00009', 'Pulang', '2026-10-01', 'Dikembalikan', 5000, 1],
  ['PJM00007', 'USR00011', 'Cantik Itu Luka', '2026-11-02', 'Dikembalikan', 0, 1],
  ['PJM00008', 'USR00013', 'Sang Pemimpi', '2026-12-08', 'Dipinjam', 0, 1],
  ['PJM00009', 'USR00017', 'Ketika Cinta Bertasbih', '2026-12-07', 'Dipinjam', 0, 1],
  ['PJM00010', 'USR00021', '5 cm', '2026-12-09', 'Dipinjam', 0, 1],
  ['PJM00011', 'USR00026', 'Garis Waktu', '2026-12-05', 'Dipinjam', 0, 1],
  ['PJM00012', 'USR00030', 'Perahu Kertas', '2026-12-07', 'Dipinjam', 0, 1],
  ['PJM00013', 'USR00038', 'Dilan 1990', '2026-12-06', 'Dipinjam', 0, 1],
  ['PJM00014', 'USR00044', 'Supernova', '2026-12-07', 'Dipinjam', 0, 1],
  ['PJM00015', 'USR00019', 'Ayat-Ayat Cinta', '2026-10-08', 'Dikembalikan', 5000, 0],
  ['PJM00016', 'USR00033', 'Hujan', '2026-10-03', 'Dikembalikan', 5000, 0],
  ['PJM00017', 'USR00047', 'Gadis Kretek', '2026-10-05', 'Dikembalikan', 5000, 0],
  ['PJM00018', 'USR00016', 'Rumah Kaca', '2026-11-08', 'Dikembalikan', 0, 1],
  ['PJM00019', 'USR00018', 'Atomic Habits', '2026-09-16', 'Dikembalikan', 0, 1],
  ['PJM00020', 'USR00023', 'Sapiens', '2026-11-06', 'Dikembalikan', 0, 1],
  ['PJM00021', 'USR00025', 'Ketika Cinta Bertasbih', '2026-10-10', 'Dikembalikan', 0, 1],
  ['PJM00022', 'USR00029', '5 cm', '2026-09-05', 'Dikembalikan', 0, 1],
  ['PJM00023', 'USR00035', 'Garis Waktu', '2026-10-18', 'Dikembalikan', 0, 1],
  ['PJM00024', 'USR00040', 'Perahu Kertas', '2026-10-20', 'Dikembalikan', 0, 1],
  ['PJM00025', 'USR00042', 'Dilan 1990', '2026-11-11', 'Dikembalikan', 0, 1],
  ['PJM00026', 'USR00046', 'Supernova', '2026-09-23', 'Dikembalikan', 0, 1],
  ['PJM00027', 'USR00050', 'Ayat-Ayat Cinta', '2026-11-20', 'Dikembalikan', 0, 1],
];

const jumlahPengguna = db.prepare('SELECT COUNT(*) AS jumlah FROM pengguna').get().jumlah;
if (jumlahPengguna === 0) {
  const insert = db.prepare(`
    INSERT INTO pengguna (id, nama, username, email, status_verifikasi, status_akun, tanggal_pengajuan,
                          dokumen_ktp, dokumen_foto, ktp_diperiksa, foto_diperiksa)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  DATA_PENGGUNA.forEach(([id, nama, username, email, verifikasi, akunAsal, tanggal]) => {
    const namaDepan = nama.split(' ')[0];
    const akun = statusAkunAwal(verifikasi, akunAsal);
    // Akun yang sudah diproses dianggap dokumennya sudah diperiksa
    const diperiksa = verifikasi === 'Menunggu Verifikasi' ? 0 : 1;
    insert.run(id, nama, username, email, verifikasi, akun, tanggal,
      `KTP_${namaDepan}.jpg`, `Foto_${namaDepan}.jpg`, diperiksa, diperiksa);
  });
  console.log(`Data pengguna contoh dibuat (${DATA_PENGGUNA.length} pengguna)`);
}

const jumlahPeminjaman = db.prepare('SELECT COUNT(*) AS jumlah FROM peminjaman').get().jumlah;
if (jumlahPeminjaman === 0) {
  const insert = db.prepare(`
    INSERT INTO peminjaman (id, pengguna_id, judul_buku, tanggal_pinjam, status, denda, denda_lunas)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  DATA_PEMINJAMAN.forEach((baris) => insert.run(...baris));
  console.log(`Data peminjaman contoh dibuat (${DATA_PEMINJAMAN.length} peminjaman)`);
}

module.exports = db;
