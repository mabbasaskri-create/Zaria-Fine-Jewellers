import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function AuthLoading() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <Loader2 size={26} className="spin" />
      <span>Checking your session…</span>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <AuthLoading />;
  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/auth?redirect=${redirect}`} replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <AuthLoading />;
  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/auth?redirect=${redirect}`} replace />;
  }
  if (user.role !== 'admin') {
    return (
      <section className="access-denied">
        <div className="container access-denied__inner">
          <span className="access-denied__icon">
            <LockKeyhole size={28} strokeWidth={1.4} />
          </span>
          <p className="eyebrow">Restricted area</p>
          <h1>This is the atelier, not the boutique.</h1>
          <p>
            Your account does not have administrator access. If you believe this is a mistake, please
            contact the Zaria studio team.
          </p>
          <div className="access-denied__actions">
            <Link to="/" className="btn btn--dark">
              Return home
            </Link>
            <Link to="/account" className="btn btn--ghost">
              Your account
            </Link>
          </div>
        </div>
      </section>
    );
  }
  return <>{children}</>;
}
