import { Link } from 'react-router-dom';
import { cx } from '../lib/format';

interface LogoProps {
  light?: boolean;
  onClick?: () => void;
}

export function Logo({ light = false, onClick }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className={cx('logo', light && 'logo--light')}
      aria-label="Zaria Fine Jewellery — home"
    >
      <svg
        className="logo__mark"
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M22 3.5 37.5 15 22 40.5 6.5 15 22 3.5Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path d="M6.5 15h31M22 3.5 15.5 15 22 26.5 28.5 15 22 3.5Z" stroke="currentColor" strokeWidth="0.9" />
        <path d="M22 26.5v14" stroke="currentColor" strokeWidth="0.9" />
      </svg>
      <span className="logo__type">
        <span className="logo__name">ZARIA</span>
        <span className="logo__tag">Fine Jewellery</span>
      </span>
    </Link>
  );
}
