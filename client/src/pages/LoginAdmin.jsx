import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { loginAdmin } from '../api/auth.js';
import {
  ArrowLeftIcon, ArrowRightIcon, CheckIcon, MailIcon, LockIcon,
  EyeIcon, EyeOffIcon, ShieldIcon, AlertIcon,
} from '../components/Icons.jsx';

function AdminIllustration() {
  return (
    <svg viewBox="0 0 200 160" width="170" height="136" role="img" aria-label="Ilustrasi panel admin">
      <rect x="20" y="20" width="160" height="110" rx="12" fill="#FFFFFF" />
      <rect x="20" y="20" width="160" height="24" rx="12" fill="#E4EEF9" />
      <circle cx="36" cy="32" r="4" fill="#7FA9D6" />
      <circle cx="50" cy="32" r="4" fill="#B9CFE8" />
      <rect x="34" y="58" width="44" height="58" rx="8" fill="#E4EEF9" />
      <rect x="90" y="58" width="76" height="10" rx="5" fill="#2563A8" />
      <rect x="90" y="76" width="60" height="8" rx="4" fill="#B9CFE8" />
      <rect x="90" y="92" width="70" height="8" rx="4" fill="#B9CFE8" />
      <rect x="90" y="108" width="40" height="8" rx="4" fill="#B9CFE8" />
      <circle cx="160" cy="128" r="20" fill="#2563A8" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M152 128l6 6 10-11" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const tugasAdmin = ['Kelola data buku', 'Kelola data pengguna', 'Kelola data peminjaman'];

export default function LoginAdmin() {
  const navigate = useNavigate();
  const location = useLocation();
  // true kalau diarahkan ke sini karena sesi habis / auto logout
  const sesiBerakhir = Boolean(location.state?.sesiBerakhir);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Menghapus tanda error di satu kolom saat kolom itu diketik ulang
  function clearField(name) {
    setFieldErrors((prev) => {
      const baru = { ...prev };
      delete baru[name];
      return baru;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    // Validasi: cek kolom mana saja yang kosong
    const errs = {};
    if (!email.trim()) errs.email = 'Email wajib diisi.';
    if (!password.trim()) errs.password = 'Password wajib diisi.';

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(errs.email && errs.password
        ? 'Email dan Password wajib diisi.'
        : errs.email || errs.password);
      return;
    }

    setLoading(true);
    const result = await loginAdmin({ email, password, remember });
    setLoading(false);

    if (result.success) {
      // SUCCESS: simpan token & data admin, lalu pindah ke dashboard
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem('token', result.data.token);
      storage.setItem('admin', JSON.stringify(result.data.admin));
      navigate('/admin');
    } else {
      // FAIL: tampilkan pesan dari server
      setError(result.message);
      // 401 = email/password salah -> kedua kolom diberi garis merah (tanpa tulisan kecil)
      if (result.status === 401) {
        setFieldErrors({ email: '', password: '' });
      }
    }
  }

  return (
    <div className="login-layout">
      <aside className="login-aside">
        <span className="blob blob-aside" style={{ width: 520, height: 520, right: -180, top: -160 }} />
        <span className="blob blob-aside-ring" style={{ width: 300, height: 300, left: -110, bottom: -80 }} />

        <Logo variant="light" />

        <div className="aside-content">
          <div className="aside-illustration"><AdminIllustration /></div>
          <h2 className="aside-title">Kelola perpustakaan dalam satu tempat.</h2>
          <ul className="aside-list">
            {tugasAdmin.map((t) => (
              <li key={t}>
                <span className="aside-check"><CheckIcon size={14} color="#FFFFFF" width={3} /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <small className="aside-foot">Baca Lebih Banyak, Temukan Lebih Banyak.</small>
      </aside>

      <main className="login-main">
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <Link to="/pilih-role" className="link-muted">
            <ArrowLeftIcon size={16} color="#52637A" /> Ganti role
          </Link>

          <div className="login-head">
            <span className="badge">ADMIN</span>
            <h1 className="title-md">Login Admin</h1>
            <p className="text-muted">Silakan masuk untuk mengelola Get The Book.</p>
          </div>

          {sesiBerakhir && !error && (
            <div className="alert-info" role="status">
              <AlertIcon size={18} color="#1D4F87" /> Sesi Anda telah berakhir. Silakan login kembali.
            </div>
          )}

          {error && (
            <div className="alert-error" role="alert">
              <AlertIcon size={18} color="#B42318" /> {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className={`field ${fieldErrors.email !== undefined ? 'field-error' : ''}`}>
              <MailIcon size={18} color="#7A8BA3" />
              <input
                id="email"
                type="email"
                placeholder="Masukkan email dari Tim IT"
                value={email}
                onChange={(e) => { setEmail(e.target.value); clearField('email'); }}
                autoComplete="email"
                aria-invalid={fieldErrors.email !== undefined}
              />
            </div>
            {fieldErrors.email && <small className="field-error-text">{fieldErrors.email}</small>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className={`field field-pass ${fieldErrors.password !== undefined ? 'field-error' : ''}`}>
              <LockIcon size={18} color="#7A8BA3" />
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); clearField('password'); }}
                autoComplete="current-password"
                aria-invalid={fieldErrors.password !== undefined}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPass(!showPass)}
                aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPass ? <EyeOffIcon size={18} color="#7A8BA3" /> : <EyeIcon size={18} color="#7A8BA3" />}
              </button>
            </div>
            {fieldErrors.password && <small className="field-error-text">{fieldErrors.password}</small>}
          </div>

          <div className="form-row">
            <label className="checkbox">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Ingat saya
            </label>
            <a href="#" className="link">Lupa password?</a>
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? 'Memproses...' : <>Login <ArrowRightIcon size={18} color="#FFFFFF" width={2.2} /></>}
          </button>

          <div className="info-box">
            <ShieldIcon size={18} color="#2563A8" /> Halaman ini khusus untuk admin Get The Book.
          </div>
        </form>
      </main>
    </div>
  );
}
