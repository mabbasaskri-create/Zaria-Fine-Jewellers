import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Gem,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Store,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cx, getInitials } from '../../lib/format';
import { Logo } from '../../components/Logo';

function getPageTitle(pathname: string): string {
  if (pathname === '/admin') return 'Overview';
  if (pathname === '/admin/products') return 'Products';
  if (pathname === '/admin/products/new') return 'Add product';
  if (/^\/admin\/products\/[^/]+\/edit$/.test(pathname)) return 'Edit product';
  if (pathname === '/admin/orders') return 'Orders';
  return 'Atelier console';
}

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { notify } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  const displayName = user?.fullName || 'Administrator';
  const initials = getInitials(displayName);
  const pageTitle = getPageTitle(location.pathname);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch (error) {
      notify({
        message: error instanceof Error ? error.message : 'We could not sign you out. Please try again.',
        variant: 'error',
      });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="admin-shell">
      <aside
        id="admin-sidebar"
        className={cx('admin-sidebar', menuOpen && 'is-open')}
        aria-label="Admin sidebar"
      >
        <div className="admin-sidebar__head">
          <Logo light onClick={() => setMenuOpen(false)} />
          <button
            type="button"
            className="admin-sidebar__close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <p className="admin-sidebar__label">Atelier console</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => cx('admin-nav__link', isActive && 'is-active')}
          >
            <LayoutDashboard size={18} strokeWidth={1.6} />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/admin/products"
            className={({ isActive }) => cx('admin-nav__link', isActive && 'is-active')}
          >
            <Gem size={18} strokeWidth={1.6} />
            <span>Products</span>
          </NavLink>
          <NavLink
            to="/admin/orders"
            className={({ isActive }) => cx('admin-nav__link', isActive && 'is-active')}
          >
            <ClipboardList size={18} strokeWidth={1.6} />
            <span>Orders</span>
          </NavLink>

          <Link to="/admin/products/new" className="admin-nav__add">
            <Plus size={17} /> Add product
          </Link>
        </nav>

        <div className="admin-sidebar__foot">
          <div className="admin-sidebar__user">
            <span className="admin-avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <strong>{displayName}</strong>
              <span>Administrator</span>
            </div>
          </div>
          <button
            type="button"
            className="admin-sidebar__signout"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
          >
            {signingOut ? (
              <>
                <Loader2 size={16} className="spin" /> Signing out…
              </>
            ) : (
              <>
                <LogOut size={16} /> Sign out
              </>
            )}
          </button>
        </div>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="admin-overlay"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="admin-body">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-controls="admin-sidebar"
            aria-expanded={menuOpen}
          >
            <Menu size={21} />
          </button>
          <div className="admin-topbar__title">
            <p className="eyebrow">Atelier console</p>
            <h1>{pageTitle}</h1>
          </div>
          <div className="admin-topbar__actions">
            <Link to="/" className="btn btn--outline btn--sm admin-topbar__store">
              <Store size={15} /> View store
            </Link>
            <Link to="/account" className="admin-topbar__user" aria-label="Your account">
              <span className="admin-avatar admin-avatar--sm" aria-hidden="true">
                {initials}
              </span>
              <span className="admin-topbar__username">{displayName}</span>
            </Link>
            <button
              type="button"
              className="admin-topbar__logout"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
            >
              {signingOut ? <Loader2 size={17} className="spin" /> : <LogOut size={17} />}
            </button>
          </div>
        </header>

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
