import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import {
  LoginIcon, ArrowRightIcon, BookIcon, SearchIcon, CalendarIcon, CheckIcon, ClockIcon,
} from '../components/Icons.jsx';

function HeroIllustration() {
  return (
    <svg viewBox="0 0 400 340" className="hero-svg" role="img" aria-label="Ilustrasi tumpukan buku">
      <circle cx="320" cy="70" r="34" fill="#3B78BC" />
      <circle cx="70" cy="90" r="6" fill="#7FA9D6" />
      <circle cx="350" cy="190" r="4" fill="#7FA9D6" />
      <rect x="50" y="270" width="300" height="12" rx="6" fill="#1D4F87" />
      <rect x="80" y="226" width="230" height="44" rx="9" fill="#FFFFFF" />
      <rect x="80" y="226" width="16" height="44" rx="4" fill="#B9CFE8" />
      <rect x="112" y="244" width="110" height="7" rx="3.5" fill="#B9CFE8" />
      <rect x="100" y="186" width="200" height="40" rx="9" fill="#9DC0E6" />
      <rect x="120" y="202" width="90" height="7" rx="3.5" fill="#FFFFFF" opacity="0.85" />
      <rect x="90" y="148" width="180" height="38" rx="9" fill="#E4EEF9" />
      <rect x="108" y="163" width="100" height="7" rx="3.5" fill="#7FA9D6" />
      <path d="M140 148 C140 98 178 78 212 80 L212 148 Z" fill="#FFFFFF" />
      <path d="M284 148 C284 98 246 78 212 80 L212 148 Z" fill="#F0F5FB" />
      <line x1="212" y1="80" x2="212" y2="148" stroke="#B9CFE8" strokeWidth="2" />
      <line x1="160" y1="116" x2="200" y2="106" stroke="#B9CFE8" strokeWidth="4" strokeLinecap="round" />
      <line x1="164" y1="130" x2="200" y2="122" stroke="#B9CFE8" strokeWidth="4" strokeLinecap="round" />
      <line x1="224" y1="106" x2="264" y2="116" stroke="#B9CFE8" strokeWidth="4" strokeLinecap="round" />
      <line x1="224" y1="122" x2="260" y2="130" stroke="#B9CFE8" strokeWidth="4" strokeLinecap="round" />
      <rect x="318" y="186" width="18" height="84" rx="4" fill="#7FA9D6" />
      <rect x="296" y="206" width="18" height="64" rx="4" fill="#E4EEF9" />
    </svg>
  );
}

const fitur = [
  { icon: SearchIcon, label: 'Cari buku' },
  { icon: BookIcon, label: 'Pinjam online' },
  { icon: CalendarIcon, label: 'Pantau peminjaman' },
];

export default function LandingPage() {
  return (
    <div className="page">
      <span className="blob" style={{ width: 620, height: 620, right: -160, top: -120 }} />
      <span className="blob blob-dashed" style={{ width: 260, height: 260, left: -90, bottom: 60 }} />

      <header className="header">
        <Logo />
        <Link to="/pilih-role" className="btn btn-outline btn-sm">
          <LoginIcon size={18} color="#2563A8" /> Login
        </Link>
      </header>

      <main className="hero">
        <div className="hero-text">
          <span className="pill">
            <span className="pill-icon"><BookIcon size={12} color="#2563A8" width={2.5} /></span>
            Platform peminjaman buku
          </span>
          <h1 className="hero-title">Get The <span className="text-blue">Book</span></h1>
          <p className="hero-tagline">Baca Lebih Banyak,<br />Temukan Lebih Banyak.</p>
          <p className="hero-desc">Platform peminjaman buku untuk mendukung kegiatan literasi dan pembelajaran.</p>

          <div className="btn-row">
            <Link to="/pilih-role" className="btn btn-primary btn-lg">
              Masuk <ArrowRightIcon size={18} color="#FFFFFF" width={2.2} />
            </Link>
            <Link to="/daftar" className="btn btn-outline btn-lg">Daftar</Link>
          </div>

          <div className="feature-row">
            {fitur.map(({ icon: Icon, label }) => (
              <div className="feature" key={label}>
                <span className="icon-box-sm"><Icon size={17} color="#2563A8" /></span>
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-card">
            <div className="hero-panel" />
            <HeroIllustration />
            <div className="float-card float-top">
              <span className="icon-box-md"><CheckIcon size={19} color="#2563A8" width={2.2} /></span>
              <div>
                <strong>Peminjaman berhasil</strong>
                <small>Buku siap diambil</small>
              </div>
            </div>
            <div className="float-card float-bottom">
              <span className="icon-box-md"><ClockIcon size={19} color="#2563A8" /></span>
              <div>
                <strong>Pengingat pengembalian</strong>
                <small>Kembalikan tepat waktu</small>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
