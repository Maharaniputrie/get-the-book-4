import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { ArrowLeftIcon, ArrowRightIcon, ShieldUserIcon, BookIcon } from '../components/Icons.jsx';

const roles = [
  {
    to: '/login-admin',
    title: 'Admin',
    desc: 'Kelola data buku, pengguna, dan peminjaman',
    icon: ShieldUserIcon,
    primary: true,
  },
  {
    to: '/login-peminjam',
    title: 'Peminjam',
    desc: 'Pinjam dan jelajahi koleksi buku',
    icon: BookIcon,
    primary: false,
  },
];

export default function PilihRole() {
  return (
    <div className="page">
      <span className="blob" style={{ width: 520, height: 520, left: -200, top: 220 }} />
      <span className="blob" style={{ width: 420, height: 420, right: -140, top: -140 }} />

      <header className="header">
        <Logo />
        <Link to="/" className="link-muted">
          <ArrowLeftIcon size={16} color="#52637A" /> Kembali ke beranda
        </Link>
      </header>

      <main className="role-main">
        <div className="role-head">
          <span className="pill pill-plain">Langkah 1 dari 2</span>
          <h1 className="title-lg">Pilih Role Anda</h1>
          <p className="text-muted">Masuk sebagai:</p>
        </div>

        <div className="role-grid">
          {roles.map(({ to, title, desc, icon: Icon, primary }) => (
            <Link to={to} className="role-card" key={title}>
              <span className={`role-icon ${primary ? 'role-icon-primary' : ''}`}>
                <Icon size={42} color={primary ? '#FFFFFF' : '#2563A8'} width={1.8} />
              </span>
              <span className="role-title">{title}</span>
              <span className="role-desc">{desc}</span>
              <span className={`btn btn-block ${primary ? 'btn-primary' : 'btn-outline'}`}>
                Masuk sebagai {title}
                <ArrowRightIcon size={16} color={primary ? '#FFFFFF' : '#2563A8'} width={2.2} />
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
