import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import PilihRole from './pages/PilihRole.jsx';
import LoginAdmin from './pages/LoginAdmin.jsx';
import KelolaPengguna from './pages/KelolaPengguna.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AdminLayout from './components/AdminLayout.jsx';

// Halaman sementara untuk menu yang belum dibuat
function BelumTersedia() {
  const location = useLocation();
  const diAreaAdmin = location.pathname.startsWith('/admin');

  // Di area admin: tetap tampil dengan sidebar, tombol kembali ke Kelola Pengguna
  if (diAreaAdmin) {
    return (
      <AdminLayout>
        <div className="center-page">
          <h1 className="title-md">Halaman belum tersedia</h1>
          <p className="text-muted">Fitur ini sedang dalam pengembangan.</p>
          <Link to="/admin/pengguna" className="btn btn-primary">Kembali ke Kelola Pengguna</Link>
        </div>
      </AdminLayout>
    );
  }

  // Di luar admin: kembali ke beranda
  return (
    <div className="center-page">
      <h1 className="title-md">Halaman belum tersedia</h1>
      <Link to="/" className="btn btn-primary">Kembali ke beranda</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/pilih-role" element={<PilihRole />} />
      <Route path="/login-admin" element={<LoginAdmin />} />

      {/* Setelah login, admin langsung diarahkan ke Kelola Pengguna */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<Dashboard />} />
      <Route path="/admin/pengguna" element={<KelolaPengguna />} />

      <Route path="*" element={<BelumTersedia />} />
    </Routes>
  );
}
