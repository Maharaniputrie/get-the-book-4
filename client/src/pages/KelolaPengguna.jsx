import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import { EyeIcon, LockIcon, SearchIcon, CheckIcon, AlertIcon } from '../components/Icons.jsx';
import {
  BadgeCheckIcon, UnlockIcon, DownloadIcon, ChevronDownIcon, XIcon, IdCardIcon, ImageIcon,
  TrashIcon, AlertTriangleIcon, ChevronLeftIcon, ChevronRightIcon,
} from '../components/AdminIcons.jsx';
import {
  getToken, logout, getDaftarPengguna, verifikasiPengguna, ubahStatusAkun, hapusPengguna, lihatDokumen,
} from '../api/pengguna.js';
import '../kelola-pengguna.css';

const PER_PAGE = 10; // jumlah pengguna per halaman
const STATUS_OPTIONS = ['Menunggu Verifikasi', 'Terverifikasi', 'Ditolak', 'Belum Aktif', 'Aktif', 'Suspended', 'Nonaktif'];

// Warna label status
const CHIP = {
  'Menunggu Verifikasi': 'chip-warning',
  Terverifikasi: 'chip-success',
  Ditolak: 'chip-danger',
  Aktif: 'chip-info',
  Suspended: 'chip-muted',
  'Belum Aktif': 'chip-muted',
  Nonaktif: 'chip-muted',
};

function formatTanggal(teks) {
  if (!teks) return '-';
  const tanggal = new Date(teks);
  if (Number.isNaN(tanggal.getTime())) return teks;
  return tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Chip({ status, dot = false }) {
  return (
    <span className={`chip ${CHIP[status] || 'chip-muted'}`}>
      {dot && <span className="chip-dot" />}
      {status}
    </span>
  );
}

// Kerangka modal (latar gelap + kotak di tengah)
function Modal({ children, onClose, labelledBy, size = 'md' }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className={`modal-box modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// Notifikasi kecil di pojok kanan atas
// type: 'success' (hijau) | 'error' (merah) | 'warning' (oranye)
function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.type}`} role="status">
      <span className="toast-icon">
        {toast.type === 'success'
          ? <CheckIcon size={17} color="#FFFFFF" width={3} />
          : <span className="toast-bang">!</span>}
      </span>
      <div className="toast-text">
        <strong>{toast.title}</strong>
        <span>{toast.message}</span>
      </div>
      <button type="button" className="toast-close" aria-label="Tutup notifikasi" onClick={onClose}>
        <XIcon size={16} color="#52637A" width={2.2} />
      </button>
    </div>
  );
}

export default function KelolaPengguna() {
  const navigate = useNavigate();
  const location = useLocation();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  // Filter awal bisa dikirim dari Dashboard (misalnya "Menunggu Verifikasi")
  const [status, setStatus] = useState(location.state?.status || '');

  // modal = null | { type: 'verifikasi' | 'detail' | 'berhasil' | 'ditolak', user }
  const [modal, setModal] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [confirmTolak, setConfirmTolak] = useState(false); // langkah konfirmasi sebelum menolak
  const [processing, setProcessing] = useState(false);
  const [modalError, setModalError] = useState('');
  const [toast, setToast] = useState(null);
  // preview = null | { title, loading, url, type, error }
  const [preview, setPreview] = useState(null);
  const [page, setPage] = useState(1);

  // Hitung data untuk halaman yang sedang dibuka
  const totalPages = Math.max(1, Math.ceil(users.length / PER_PAGE));
  const startIndex = (page - 1) * PER_PAGE;
  const pageUsers = users.slice(startIndex, startIndex + PER_PAGE);

  // Kembali ke halaman 1 setiap kali pencarian / filter berubah
  useEffect(() => { setPage(1); }, [search, status]);

  // Kalau halaman jadi kosong (misalnya setelah hapus akun), mundur ke halaman terakhir
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Toast hilang otomatis setelah 5 detik
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Kalau token tidak valid / habis -> keluar dan kembali ke login
  const handleAuthError = useCallback((result) => {
    if (result.status === 401 || result.status === 403) {
      logout();
      navigate('/login-admin', { state: { sesiBerakhir: true } });
      return true;
    }
    return false;
  }, [navigate]);

  // Ambil daftar pengguna dari server
  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    const result = await getDaftarPengguna({ search, status });
    setLoading(false);
    if (handleAuthError(result)) return;
    if (result.success) setUsers(result.data);
    else setError(result.message);
  }, [search, status, handleAuthError]);

  // Jalan saat halaman dibuka & setiap kali pencarian/filter berubah (jeda 300 ms)
  useEffect(() => {
    const timer = setTimeout(loadUsers, 300);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  // Belum login -> ke halaman login
  if (!getToken()) return <Navigate to="/login-admin" replace />;

  function openVerifikasi(user) {
    setCatatan('');
    setModalError('');
    setConfirmTolak(false);
    setModal({ type: 'verifikasi', user });
  }

  function closeModal() {
    if (!processing) setModal(null);
  }

  async function handleKeputusan(keputusan) {
    setProcessing(true);
    setModalError('');
    const result = await verifikasiPengguna(modal.user.id, keputusan, catatan);
    setProcessing(false);
    setConfirmTolak(false);
    if (handleAuthError(result)) return;

    if (result.success) {
      setModal({ type: keputusan === 'terima' ? 'berhasil' : 'ditolak', user: result.data });
      loadUsers();
    } else {
      setModalError(result.message);
    }
  }

  async function handleToggleAkun(user) {
    const target = user.statusAkun === 'Aktif' ? 'Suspended' : 'Aktif';
    const yakin = window.confirm(
      target === 'Suspended'
        ? `Suspend akun ${user.nama}? Pengguna tidak bisa meminjam buku sementara.`
        : `Aktifkan kembali akun ${user.nama}?`
    );
    if (!yakin) return;

    const result = await ubahStatusAkun(user.id, target);
    if (handleAuthError(result)) return;
    if (result.success) loadUsers();
    else setError(result.message);
  }

  // Buka dokumen verifikasi (KTP / foto) di jendela pratinjau
  async function openDokumen(user, jenis, label) {
    const title = `${label} — ${user.nama}`;
    setPreview({ title, loading: true });
    const result = await lihatDokumen(user.id, jenis);
    if (handleAuthError(result)) return;
    if (result.success) {
      setPreview({ title, url: result.url, type: result.type });
      // Server sudah menandai dokumen ini "sudah diperiksa"; samakan tampilan tanpa memuat ulang
      const kolom = jenis === 'ktp' ? 'ktpDiperiksa' : 'fotoDiperiksa';
      setModal((m) => (m && m.user.id === user.id ? { ...m, user: { ...m.user, [kolom]: 1 } } : m));
      setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, [kolom]: 1 } : u)));
    } else {
      setPreview({ title, error: result.message });
    }
  }

  function closePreview() {
    if (preview?.url) URL.revokeObjectURL(preview.url); // bersihkan memori
    setPreview(null);
  }

  function openHapus(user) {
    setModalError('');
    setModal({ type: 'hapus', user });
  }

  async function handleHapus() {
    setProcessing(true);
    const result = await hapusPengguna(modal.user.id);
    setProcessing(false);
    if (handleAuthError(result)) return;

    setModal(null);
    if (result.success) {
      // SUCCESS: akun terhapus
      setToast({ type: 'success', title: 'Akun berhasil dihapus', message: `Data ${modal.user.nama} telah dihapus dari sistem.` });
      loadUsers();
    } else if (result.status === 409) {
      // FAIL: masih punya peminjaman aktif / denda
      setToast({ type: 'warning', title: 'Akun tidak dapat dihapus', message: 'Masih ada peminjaman aktif atau denda yang belum diselesaikan.' });
    } else {
      // FAIL: masalah lain (server error, koneksi putus, dll.)
      setToast({ type: 'error', title: 'Gagal menghapus akun', message: 'Terjadi kendala pada sistem. Silakan coba lagi.' });
    }
  }

  // Ekspor data yang sedang tampil ke file CSV (bisa dibuka di Excel)
  function handleExport() {
    const header = ['ID Pengguna', 'Nama', 'Username', 'Email', 'Verifikasi', 'Status Akun'];
    const rows = users.map((u) => [u.id, u.nama, u.username, u.email, u.statusVerifikasi, u.statusAkun]);
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'data-pengguna.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const user = modal?.user;
  const jumlahDiperiksa = user ? Number(Boolean(user.ktpDiperiksa)) + Number(Boolean(user.fotoDiperiksa)) : 0;
  const dokumenLengkap = jumlahDiperiksa === 2;
  const watermarkText = `HANYA UNTUK VERIFIKASI • GET THE BOOK • ${new Date().toLocaleDateString('id-ID')}`;

  return (
    <AdminLayout>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="page-head">
        <h1 className="title-md">Kelola Pengguna</h1>
        <p className="text-muted">Lihat data peminjam, verifikasi membership, dan atur status akun.</p>
      </div>

      {/* ===== Toolbar: cari, filter, ekspor ===== */}
      <div className="toolbar">
        <label className="search-box">
          <SearchIcon size={18} color="#6B7C93" />
          <input
            type="search"
            aria-label="Cari pengguna"
            placeholder="Cari berdasarkan nama, username, atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="select-wrap">
          <select aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <ChevronDownIcon size={16} color="#52637A" width={2.2} />
        </div>
        <button type="button" className="btn btn-primary btn-toolbar" onClick={handleExport} disabled={users.length === 0}>
          <DownloadIcon size={17} color="#FFFFFF" /> Ekspor Data
        </button>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <AlertIcon size={18} color="#B42318" /> {error}
        </div>
      )}

      {/* ===== Tabel pengguna ===== */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col" style={{ width: '10%' }}>ID PENGGUNA</th>
                <th scope="col" style={{ width: '14%' }}>NAMA</th>
                <th scope="col" style={{ width: '12%' }}>USERNAME</th>
                <th scope="col" style={{ width: '22%' }}>EMAIL</th>
                <th scope="col" style={{ width: '15%' }}>VERIFIKASI</th>
                <th scope="col" style={{ width: '12%' }}>STATUS AKUN</th>
                <th scope="col" style={{ width: '15%', textAlign: 'center' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="table-empty">Memuat data...</td></tr>
              )}
              {!loading && users.length === 0 && (
                <tr><td colSpan={7} className="table-empty">Tidak ada pengguna yang cocok.</td></tr>
              )}
              {!loading && pageUsers.map((u) => {
                const pending = u.statusVerifikasi === 'Menunggu Verifikasi';
                const aktif = u.statusAkun === 'Aktif';
                // Aktifkan/suspend hanya untuk akun yang sudah terverifikasi
                const bisaUbahAkun = u.statusVerifikasi === 'Terverifikasi';
                return (
                  <tr key={u.id}>
                    <td className="cell-id">{u.id}</td>
                    <th scope="row" className="cell-name">{u.nama}</th>
                    <td>{u.username}</td>
                    <td>{u.email}</td>
                    <td><Chip status={u.statusVerifikasi} dot /></td>
                    <td><Chip status={u.statusAkun} /></td>
                    <td>
                      <div className="action-group">
                        <button type="button" className={`action-btn ${pending ? 'action-primary' : ''}`}
                          aria-label={pending ? `Verifikasi ${u.nama}` : 'Verifikasi sudah diproses'}
                          data-tooltip={pending ? 'Verifikasi membership' : 'Sudah diproses'}
                          disabled={!pending} onClick={() => openVerifikasi(u)}>
                          <BadgeCheckIcon size={17} color={pending ? '#FFFFFF' : '#A3B1C2'} />
                        </button>
                        <button type="button" className="action-btn"
                          aria-label={!bisaUbahAkun ? 'Akun belum terverifikasi' : aktif ? `Suspend akun ${u.nama}` : `Aktifkan akun ${u.nama}`}
                          data-tooltip={!bisaUbahAkun ? 'Akun belum terverifikasi' : aktif ? 'Suspend akun' : 'Aktifkan akun'}
                          disabled={!bisaUbahAkun} onClick={() => handleToggleAkun(u)}>
                          {aktif || !bisaUbahAkun
                            ? <LockIcon size={17} color={bisaUbahAkun ? '#34465F' : '#A3B1C2'} />
                            : <UnlockIcon size={17} color="#34465F" />}
                        </button>
                        <button type="button" className="action-btn action-danger"
                          aria-label={`Hapus akun ${u.nama}`} data-tooltip="Hapus akun" onClick={() => openHapus(u)}>
                          <TrashIcon size={17} color="#B42318" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>
            {users.length === 0
              ? 'Tidak ada data'
              : `Menampilkan ${startIndex + 1}–${Math.min(startIndex + PER_PAGE, users.length)} dari ${users.length} pengguna`}
          </span>
          <nav className="pagination" aria-label="Pindah halaman">
            <button type="button" className="page-btn" disabled={page === 1}
              onClick={() => setPage(page - 1)} aria-label="Halaman sebelumnya">
              <ChevronLeftIcon size={16} color="currentColor" width={2.2} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button type="button" key={n} className={`page-btn ${n === page ? 'active' : ''}`}
                aria-current={n === page ? 'page' : undefined} onClick={() => setPage(n)}>
                {n}
              </button>
            ))}
            <button type="button" className="page-btn" disabled={page === totalPages}
              onClick={() => setPage(page + 1)} aria-label="Halaman berikutnya">
              <ChevronRightIcon size={16} color="currentColor" width={2.2} />
            </button>
          </nav>
        </div>
      </div>

      {/* ===== Modal Verifikasi Membership & Detail ===== */}
      {(modal?.type === 'verifikasi' || modal?.type === 'detail') && (
        <Modal onClose={closeModal} labelledBy="modal-title">
          <div className="modal-head">
            <div className="modal-head-title">
              <span className="icon-box-md"><BadgeCheckIcon size={20} color="#2563A8" /></span>
              <h2 id="modal-title">{modal.type === 'verifikasi' ? 'Verifikasi Membership' : 'Detail Pengguna'}</h2>
            </div>
            <button type="button" className="icon-square" aria-label="Tutup" onClick={closeModal}>
              <XIcon size={18} color="#52637A" width={2.2} />
            </button>
          </div>

          <div className="modal-body">
            <dl className="info-grid">
              <div><dt>ID Pengguna</dt><dd>{user.id}</dd></div>
              <div><dt>Nama</dt><dd>{user.nama}</dd></div>
              <div><dt>Username</dt><dd>{user.username}</dd></div>
              <div><dt>Email</dt><dd>{user.email}</dd></div>
              <div><dt>Tanggal Pengajuan</dt><dd>{formatTanggal(user.tanggalPengajuan)}</dd></div>
              {modal.type === 'detail' && (
                <div><dt>Status</dt><dd className="dd-chips"><Chip status={user.statusVerifikasi} /> <Chip status={user.statusAkun} /></dd></div>
              )}
            </dl>

            <div className="doc-section">
              <span className="doc-title">Dokumen Verifikasi</span>
              {[
                { file: user.dokumenKtp, label: 'Kartu identitas', jenis: 'ktp', icon: IdCardIcon, cek: user.ktpDiperiksa },
                { file: user.dokumenFoto, label: 'Foto diri', jenis: 'foto', icon: ImageIcon, cek: user.fotoDiperiksa },
              ].map(({ file, label, jenis, icon: Icon, cek }) => (
                <div className={`doc-item ${cek ? 'doc-checked' : ''}`} key={label}>
                  <span className="icon-box-sm"><Icon size={18} color="#2563A8" /></span>
                  <div className="doc-text">
                    <strong>{file || 'Belum diunggah'}</strong>
                    <small>{label}</small>
                  </div>
                  <span className={`doc-status ${cek ? 'doc-status-done' : ''}`}>
                    {cek ? <><CheckIcon size={13} color="#1E7A4C" width={3} /> Sudah diperiksa</> : 'Belum diperiksa'}
                  </span>
                  <button type="button" className="btn-mini" disabled={!file}
                    aria-label={`Lihat ${file || label}`} onClick={() => openDokumen(user, jenis, label)}>
                    <EyeIcon size={16} color="#2563A8" /> Lihat
                  </button>
                </div>
              ))}
            </div>

            {modal.type === 'verifikasi' && (
              <div className="form-group">
                <label htmlFor="catatan">Catatan <span className="label-optional">(opsional)</span></label>
                <textarea
                  id="catatan"
                  rows={2}
                  maxLength={500}
                  placeholder="Tambahkan catatan..."
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                />
              </div>
            )}

            {modal.type === 'detail' && user.catatanVerifikasi && (
              <div className="info-box">Catatan verifikasi: {user.catatanVerifikasi}</div>
            )}

            {modalError && (
              <div className="alert-error" role="alert">
                <AlertIcon size={18} color="#B42318" /> {modalError}
              </div>
            )}
          </div>

          {modal.type === 'verifikasi' && !confirmTolak && (
            <div className="modal-foot-wrap">
              {!dokumenLengkap && (
                <p className="foot-hint" role="status">
                  Buka dan periksa semua dokumen terlebih dahulu untuk melanjutkan ({jumlahDiperiksa} dari 2 diperiksa).
                </p>
              )}
              <div className="modal-foot">
                <button type="button" className="btn btn-danger-outline" disabled={processing || !dokumenLengkap}
                  onClick={() => setConfirmTolak(true)}>
                  Tolak
                </button>
                <button type="button" className="btn btn-primary" disabled={processing || !dokumenLengkap}
                  onClick={() => handleKeputusan('terima')}>
                  <CheckIcon size={17} color="#FFFFFF" width={2.4} /> {processing ? 'Memproses...' : 'Verifikasi'}
                </button>
              </div>
            </div>
          )}

          {/* Konfirmasi sebelum menolak pengajuan */}
          {modal.type === 'verifikasi' && confirmTolak && (
            <div className="confirm-tolak" role="alertdialog" aria-labelledby="tolak-title">
              <div className="confirm-tolak-text">
                <strong id="tolak-title">Tolak pengajuan {user.nama}?</strong>
                <span>Status akun akan menjadi "Ditolak" dan pengguna perlu memperbaiki dokumennya.</span>
              </div>
              <div className="confirm-tolak-actions">
                <button type="button" className="btn btn-outline-gray" disabled={processing}
                  onClick={() => setConfirmTolak(false)}>
                  Batal
                </button>
                <button type="button" className="btn btn-danger" disabled={processing}
                  onClick={() => handleKeputusan('tolak')}>
                  {processing ? 'Memproses...' : 'Ya, Tolak'}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* ===== Modal konfirmasi Hapus Pengguna ===== */}
      {modal?.type === 'hapus' && (
        <Modal onClose={closeModal} labelledBy="hapus-title" size="sm">
          <div className="result-box">
            <button type="button" className="icon-square result-close" aria-label="Tutup" onClick={closeModal}>
              <XIcon size={18} color="#52637A" width={2.2} />
            </button>
            <span className="hapus-icon"><AlertTriangleIcon size={32} color="#B42318" /></span>
            <h2 id="hapus-title">Hapus Pengguna?</h2>
            <p>Apakah Anda yakin ingin menghapus akun berikut?</p>
            <dl className="hapus-info">
              <dt>ID Pengguna</dt><dd>{user.id}</dd>
              <dt>Nama</dt><dd>{user.nama}</dd>
              <dt>Username</dt><dd>{user.username}</dd>
              <dt>Email</dt><dd>{user.email}</dd>
            </dl>
            <p className="hapus-warning">Tindakan ini tidak dapat dibatalkan.</p>
            <div className="hapus-actions">
              <button type="button" className="btn btn-outline-gray" onClick={closeModal} disabled={processing}>
                Batal
              </button>
              <button type="button" className="btn btn-danger" onClick={handleHapus} disabled={processing}>
                <TrashIcon size={17} color="#FFFFFF" /> {processing ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ===== Modal hasil: Berhasil / Ditolak ===== */}
      {(modal?.type === 'berhasil' || modal?.type === 'ditolak') && (
        <Modal onClose={closeModal} labelledBy="result-title" size="sm">
          <div className="result-box">
            <button type="button" className="icon-square result-close" aria-label="Tutup" onClick={closeModal}>
              <XIcon size={18} color="#52637A" width={2.2} />
            </button>
            <span className={`result-icon ${modal.type === 'berhasil' ? 'result-success' : 'result-danger'}`}>
              <span>
                {modal.type === 'berhasil'
                  ? <CheckIcon size={28} color="#FFFFFF" width={3} />
                  : <XIcon size={26} color="#FFFFFF" width={3} />}
              </span>
            </span>
            <h2 id="result-title">{modal.type === 'berhasil' ? 'Verifikasi Berhasil' : 'Verifikasi Ditolak'}</h2>
            <p>
              {modal.type === 'berhasil'
                ? 'Akun pengguna telah diverifikasi sebagai member.'
                : 'Pengajuan membership pengguna telah ditolak. Pengguna dapat memperbaiki dokumen pengajuan.'}
            </p>
            <button type="button" className="btn btn-primary result-ok" onClick={closeModal}>OK</button>
          </div>
        </Modal>
      )}

      {/* ===== Pratinjau dokumen (tampil di atas modal verifikasi) ===== */}
      {preview && (
        <div className="preview-overlay" onClick={closePreview}>
          <div className="preview-box" role="dialog" aria-modal="true" aria-labelledby="preview-title"
            onClick={(e) => e.stopPropagation()}>
            <div className="preview-head">
              <h2 id="preview-title">{preview.title}</h2>
              <div className="preview-actions">
                <button type="button" className="icon-square" aria-label="Tutup pratinjau" onClick={closePreview}>
                  <XIcon size={18} color="#52637A" width={2.2} />
                </button>
              </div>
            </div>
            <div className="preview-body">
              {preview.loading && <p className="text-muted">Memuat dokumen...</p>}
              {preview.error && (
                <div className="alert-error" role="alert">
                  <AlertIcon size={18} color="#B42318" /> {preview.error}
                </div>
              )}
              {preview.url && (
                // Dokumen ditampilkan dengan watermark; klik kanan & seret gambar dimatikan
                <div className="preview-frame" onContextMenu={(e) => e.preventDefault()}>
                  {preview.type === 'application/pdf'
                    ? <iframe title={preview.title} src={preview.url} className="preview-pdf" />
                    : <img src={preview.url} alt={preview.title} className="preview-img" draggable={false} />}
                  <div className="watermark" aria-hidden="true">
                    {Array.from({ length: 12 }, (_, i) => <span key={i}>{watermarkText}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
