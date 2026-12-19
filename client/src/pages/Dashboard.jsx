import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import { BookIcon, ClockIcon, AlertIcon, CheckIcon } from '../components/Icons.jsx';
import { UsersIcon, BadgeCheckIcon, AlertTriangleIcon, ActivityIcon } from '../components/AdminIcons.jsx';
import { getToken, logout, getRingkasanPengguna } from '../api/pengguna.js';
import '../kelola-pengguna.css';
import '../dashboard.css';

// ================= DATA STATIS (contoh) =================
// Bagian buku & peminjaman belum terhubung ke database, jadi memakai angka contoh.
const STAT_BUKU = [
  { label: 'Total koleksi buku', nilai: '1.240', ket: 'judul di katalog', icon: BookIcon, warna: 'blue' },
  { label: 'Sedang dipinjam', nilai: '86', ket: 'buku belum kembali', icon: ActivityIcon, warna: 'blue' },
  { label: 'Terlambat dikembalikan', nilai: '7', ket: 'lewat batas waktu', icon: ClockIcon, warna: 'orange' },
  { label: 'Denda belum lunas', nilai: 'Rp45.000', ket: 'dari 5 peminjam', icon: AlertIcon, warna: 'red' },
];

const PEMINJAMAN_MINGGU_INI = [
  { hari: 'Sen', jumlah: 18 }, { hari: 'Sel', jumlah: 24 }, { hari: 'Rab', jumlah: 21 },
  { hari: 'Kam', jumlah: 30 }, { hari: 'Jum', jumlah: 27 }, { hari: 'Sab', jumlah: 12 }, { hari: 'Min', jumlah: 8 },
];

const BUKU_POPULER = [
  { judul: 'Laskar Pelangi', penulis: 'Andrea Hirata', kali: 42 },
  { judul: 'Bumi Manusia', penulis: 'Pramoedya Ananta Toer', kali: 37 },
  { judul: 'Perahu Kertas', penulis: 'Dee Lestari', kali: 31 },
  { judul: 'Dilan 1990', penulis: 'Pidi Baiq', kali: 28 },
  { judul: 'Supernova', penulis: 'Dee Lestari', kali: 24 },
];
// ========================================================

const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function labelBulan(yyyyMm) {
  const [tahun, bulan] = yyyyMm.split('-');
  return `${NAMA_BULAN[Number(bulan) - 1]} ${tahun.slice(2)}`;
}

function formatTanggal(teks) {
  if (!teks) return '-';
  const tanggal = new Date(teks);
  if (Number.isNaN(tanggal.getTime())) return teks;
  return tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Lama menunggu dalam hari, dihitung dari tanggal pengajuan
function lamaMenunggu(teks) {
  const tanggal = new Date(teks);
  if (Number.isNaN(tanggal.getTime())) return '';
  const hari = Math.max(0, Math.floor((Date.now() - tanggal.getTime()) / 86400000));
  return hari === 0 ? 'hari ini' : `${hari} hari`;
}

// Label kecil penanda sumber data di setiap bagian
function SumberData({ live }) {
  return (
    <span className={`sumber-data ${live ? 'sumber-live' : 'sumber-statis'}`}>
      <span className="chip-dot" />
      {live ? 'Data langsung dari database' : 'Data contoh (statis)'}
    </span>
  );
}

function StatCard({ label, nilai, ket, icon: Icon, warna }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon stat-${warna}`}><Icon size={20} color="currentColor" /></span>
      <div className="stat-text">
        <span className="stat-label">{label}</span>
        <strong className="stat-nilai">{nilai}</strong>
        <span className="stat-ket">{ket}</span>
      </div>
    </div>
  );
}

// Grafik batang sederhana dengan CSS (tanpa library tambahan)
function GrafikBatang({ data, labelKey, nilaiKey, judul }) {
  const maks = Math.max(1, ...data.map((d) => d[nilaiKey]));
  return (
    <div className="grafik" role="img" aria-label={judul}>
      {data.map((d) => (
        <div className="grafik-kolom" key={d[labelKey]}>
          <span className="grafik-angka">{d[nilaiKey]}</span>
          <div className="grafik-track">
            <div className="grafik-batang" style={{ height: `${(d[nilaiKey] / maks) * 100}%` }} />
          </div>
          <span className="grafik-label">{d[labelKey]}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [ringkasan, setRingkasan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRingkasan = useCallback(async () => {
    setLoading(true);
    setError('');
    const result = await getRingkasanPengguna();
    setLoading(false);
    // Token tidak valid / habis -> keluar dan kembali ke login
    if (result.status === 401 || result.status === 403) {
      logout();
      navigate('/login-admin', { state: { sesiBerakhir: true } });
      return;
    }
    if (result.success) setRingkasan(result.data);
    else setError(result.message);
  }, [navigate]);

  useEffect(() => { loadRingkasan(); }, [loadRingkasan]);

  if (!getToken()) return <Navigate to="/login-admin" replace />;

  const r = ringkasan;
  const persen = (n) => (r && r.total ? Math.round((n / r.total) * 100) : 0);
  const statPengguna = r ? [
    { label: 'Total pengguna', nilai: r.total, ket: `${r.aktif} aktif, ${r.suspended} suspended`, icon: UsersIcon, warna: 'blue' },
    { label: 'Menunggu verifikasi', nilai: r.menunggu, ket: 'perlu diperiksa admin', icon: ClockIcon, warna: 'orange' },
    { label: 'Terverifikasi', nilai: r.terverifikasi, ket: `${persen(r.terverifikasi)}% dari semua pengguna`, icon: BadgeCheckIcon, warna: 'green' },
    { label: 'Ditolak', nilai: r.ditolak, ket: `${persen(r.ditolak)}% dari semua pengguna`, icon: AlertTriangleIcon, warna: 'red' },
  ] : [];

  return (
    <AdminLayout>
      <div className="page-head">
        <h1 className="title-md">Dashboard</h1>
        <p className="text-muted">Ringkasan pengguna, koleksi buku, dan peminjaman Get The Book.</p>
      </div>

      {/* ================= BAGIAN PENGGUNA (dinamis) ================= */}
      <section className="dash-section">
        <div className="dash-section-head">
          <h2>Pengguna</h2>
          <SumberData live />
        </div>

        {loading && <div className="dash-card dash-info">Memuat data pengguna...</div>}
        {!loading && error && (
          <div className="dash-card dash-info">
            <div className="alert-error" role="alert"><AlertIcon size={18} color="#B42318" /> {error}</div>
            <button type="button" className="btn btn-primary" onClick={loadRingkasan}>Coba lagi</button>
          </div>
        )}

        {!loading && r && (
          <>
            <div className="stat-grid">
              {statPengguna.map((s) => <StatCard key={s.label} {...s} />)}
            </div>

            <div className="dash-grid">
              <div className="dash-card">
                <div className="dash-card-head">
                  <h3>Pendaftaran 6 bulan terakhir</h3>
                  <span className="text-muted">jumlah pengajuan akun baru</span>
                </div>
                <GrafikBatang
                  judul="Pendaftaran pengguna 6 bulan terakhir"
                  data={r.pendaftaran.map((p) => ({ label: labelBulan(p.bulan), jumlah: p.jumlah }))}
                  labelKey="label" nilaiKey="jumlah"
                />
              </div>

              <div className="dash-card">
                <div className="dash-card-head">
                  <h3>Perlu diverifikasi</h3>
                  <Link to="/admin/pengguna" state={{ status: 'Menunggu Verifikasi' }} className="dash-link">
                    Lihat semua ({r.menunggu})
                  </Link>
                </div>
                {r.menungguVerifikasi.length === 0 ? (
                  <p className="dash-kosong"><CheckIcon size={18} color="#1E7A4C" /> Tidak ada pengajuan yang menunggu.</p>
                ) : (
                  <ul className="antrean">
                    {r.menungguVerifikasi.map((u) => (
                      <li key={u.id}>
                        <span className="antrean-avatar">{u.nama.charAt(0)}</span>
                        <div className="antrean-teks">
                          <strong>{u.nama}</strong>
                          <span>{u.id} · diajukan {formatTanggal(u.tanggalPengajuan)}</span>
                        </div>
                        <span className="chip chip-warning">{lamaMenunggu(u.tanggalPengajuan)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* ================= BAGIAN BUKU & PEMINJAMAN (statis) ================= */}
      <section className="dash-section">
        <div className="dash-section-head">
          <h2>Buku dan peminjaman</h2>
          <SumberData live={false} />
        </div>

        <div className="stat-grid">
          {STAT_BUKU.map((s) => <StatCard key={s.label} {...s} />)}
        </div>

        <div className="dash-grid">
          <div className="dash-card">
            <div className="dash-card-head">
              <h3>Peminjaman minggu ini</h3>
              <span className="text-muted">jumlah buku dipinjam per hari</span>
            </div>
            <GrafikBatang judul="Peminjaman per hari minggu ini" data={PEMINJAMAN_MINGGU_INI} labelKey="hari" nilaiKey="jumlah" />
          </div>

          <div className="dash-card">
            <div className="dash-card-head">
              <h3>Buku paling sering dipinjam</h3>
              <span className="text-muted">bulan ini</span>
            </div>
            <ol className="populer">
              {BUKU_POPULER.map((b, i) => (
                <li key={b.judul}>
                  <span className="populer-no">{i + 1}</span>
                  <div className="antrean-teks">
                    <strong>{b.judul}</strong>
                    <span>{b.penulis}</span>
                  </div>
                  <span className="populer-kali">{b.kali}x</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </AdminLayout>
  );
}
