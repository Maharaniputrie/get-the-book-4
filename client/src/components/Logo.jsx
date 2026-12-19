import { Link } from 'react-router-dom';
import { BookIcon } from './Icons.jsx';

// Logo "Get The Book". variant="light" dipakai di atas latar biru tua.
export default function Logo({ variant = 'default' }) {
  const light = variant === 'light';
  return (
    <Link to="/" className={`logo ${light ? 'logo-light' : ''}`}>
      <span className="logo-mark">
        <BookIcon size={22} color={light ? '#2563A8' : '#FFFFFF'} />
      </span>
      <span className="logo-text">Get The Book</span>
    </Link>
  );
}
