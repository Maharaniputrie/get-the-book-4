import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { BookIcon, AlertIcon } from './Icons.jsx';
import { GridIcon, ActivityIcon, UsersIcon, BellIcon, LogoutIcon, XIcon, ChevronDownIcon } from './AdminIcons.jsx';
import { getAdmin, logout } from '../api/pengguna.js';
import { logoutAdmin } from '../api/auth.js';
import '../kelola-pengguna.css';

// Auto logout kalau admin tidak beraktivitas selama waktu ini.
// Untuk demo video, bisa diganti sementara menjadi 1 * 60 * 1000 (1 menit).
const BATAS_TIDAK_AKTIF_MS = 15 * 60 * 1000;

const menu = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: GridIcon },
  { to: '/admin/katalog', label: 'Katalog Buku', icon: BookIcon },
  { to: '/admin/monitoring', label: 'Monitoring', icon: ActivityIcon },
  { to: '/admin/pengguna', label: 'Kelola Pengguna', icon: UsersIcon },
];

// Kerangka halaman admin: header di atas + menu di kiri + isi halaman
export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const admin = getAdmin();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef(null);

  // Tutup dropdown profil saat klik di luar
  useEffect(() => {
    if (!menuOpen) return undefined;
    const tutup = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', tutup);
    return () => document.removeEventListener('mousedown', tutup);
  }, [menuOpen]);

  // Auto logout: timer diulang setiap kali admin menggerakkan mouse, mengetik, klik, atau scroll
  useEffect(() => {
    let timer;
    const habis = async () => {
      await logoutAdmin(); // cabut token di server (kalau gagal, token tetap dihapus dari browser)
      logout();
      navigate('/login-admin', { state: { sesiBerakhir: true } });
    };
    const ulang = () => {
      clearTimeout(timer);
      timer = setTimeout(habis, BATAS_TIDAK_AKTIF_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, ulang));
    ulang();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, ulang));
    };
  }, [navigate]);

  function openConfirm() {
    setMenuOpen(false);
    setLogoutError('');
    setConfirmLogout(true);
  }

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');
    const result = await logoutAdmin();
    setLoggingOut(false);

    // Koneksi terputus -> logout gagal, admin tetap login dan bisa mencoba lagi
    if (result.status === 0) {
      setLogoutError('Logout gagal. Periksa koneksi internet Anda dan coba kembali.');
      return;
    }
    // Berhasil (atau token memang sudah tidak berlaku) -> hapus sesi dan kembali ke Landing Page
    logout();
    navigate('/');
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <Logo />
        <div className="admin-header-right">
          <button type="button" className="icon-square has-tooltip tooltip-below" aria-label="Notifikasi" data-tooltip="Notifikasi">
            <BellIcon size={19} color="#34465F" />
          </button>
          <div className="profile-menu" ref={menuRef}>
            <button type="button" className="admin-profile" aria-haspopup="menu" aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}>
              <span className="admin-avatar">{(admin?.nama || 'A').charAt(0)}</span>
              <span className="admin-name">Admin</span>
              <ChevronDownIcon size={16} color="#52637A" width={2.2} />
            </button>
            {menuOpen && (
              <div className="profile-dropdown" role="menu">
                <div className="profile-dropdown-head">
                  <strong>{admin?.nama || 'Admin'}</strong>
                  <span>{admin?.email}</span>
                </div>
                <button type="button" role="menuitem" className="profile-dropdown-item" onClick={openConfirm}>
                  <LogoutIcon size={17} color="#B42318" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="admin-body">
        <nav className="admin-sidebar" aria-label="Menu admin">
          <span className="sidebar-label">MENU</span>
          {menu.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              {({ isActive }) => (
                <>
                  <Icon size={19} color={isActive ? '#2563A8' : '#6B7C93'} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <main className="admin-content">{children}</main>
      </div>

      {/* ===== Konfirmasi logout ===== */}
      {confirmLogout && (
        <div className="modal-overlay" onClick={() => !loggingOut && setConfirmLogout(false)}>
          <div className="modal-box modal-sm" role="dialog" aria-modal="true" aria-labelledby="logout-title"
            onClick={(e) => e.stopPropagation()}>
            <div className="result-box">
              <button type="button" className="icon-square result-close" aria-label="Tutup"
                onClick={() => setConfirmLogout(false)} disabled={loggingOut}>
                <XIcon size={18} color="#52637A" width={2.2} />
              </button>
              <span className="logout-icon"><LogoutIcon size={30} color="#2563A8" /></span>
              <h2 id="logout-title">Keluar dari akun?</h2>
              <p>Sesi Anda akan diakhiri. Anda perlu login kembali untuk mengelola Get The Book.</p>
              {logoutError && (
                <div className="alert-error" role="alert">
                  <AlertIcon size={18} color="#B42318" /> {logoutError}
                </div>
              )}
              <div className="hapus-actions">
                <button type="button" className="btn btn-outline-gray" onClick={() => setConfirmLogout(false)} disabled={loggingOut}>
                  Batal
                </button>
                <button type="button" className="btn btn-primary" onClick={handleLogout} disabled={loggingOut}>
                  {loggingOut ? 'Memproses...' : 'Logout'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
