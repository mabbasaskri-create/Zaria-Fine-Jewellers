import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Facebook,
  Heart,
  Instagram,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { BRAND, FREE_SHIPPING_THRESHOLD } from '../lib/constants';
import { cx } from '../lib/format';
import { Logo } from './Logo';
import { SearchOverlay } from './SearchOverlay';

const NAV_ITEMS = [
  { label: 'Shop', to: '/shop' },
  { label: 'Categories', to: '/categories' },
  { label: 'Bridal', to: '/shop?category=Bridal%20Sets' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

function isNavActive(pathname: string, to: string): boolean {
  if (to === '/shop') return pathname === '/shop' || pathname.startsWith('/product/');
  if (to.startsWith('/shop?')) return false;
  return pathname === to;
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { cartCount, wishlistCount } = useStore();
  const { notify } = useToast();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const openSearchFromMenu = () => {
    setMobileOpen(false);
    window.setTimeout(() => setSearchOpen(true), 60);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setMobileOpen(false);
      notify({ message: 'You have been signed out.', variant: 'info' });
      navigate('/');
    } catch (error) {
      notify({
        message: error instanceof Error ? error.message : 'We could not sign you out.',
        variant: 'error',
      });
    }
  };

  return (
    <>
      <div className="announcement">
        <div className="container announcement__inner">
          <p>
            Complimentary insured delivery on orders over PKR {FREE_SHIPPING_THRESHOLD.toLocaleString('en-US')}
            <span className="announcement__sep" aria-hidden="true">
              ·
            </span>
            <span className="announcement__secondary">Cash on Delivery available across Pakistan</span>
          </p>
          <Link to="/track" className="announcement__link">
            Track your order <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      <header className={cx('site-header', scrolled && 'is-scrolled')}>
        <div className="container header__inner">
          <div className="header__left">
            <button
              type="button"
              className="icon-btn header__menu-btn"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} strokeWidth={1.6} />
            </button>
            <nav className="header__nav" aria-label="Primary">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className={cx('header__link', isNavActive(location.pathname, item.to) && 'is-active')}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <Logo />

          <div className="header__actions">
            <button
              type="button"
              className="icon-btn"
              aria-label="Search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={20} strokeWidth={1.6} />
            </button>
            <Link
              to={user ? '/account' : '/auth'}
              className="icon-btn header__action-account"
              aria-label={user ? `Account — ${user.fullName}` : 'Sign in'}
              title={user ? `Hello, ${user.fullName.split(' ')[0]}` : 'Sign in'}
            >
              <UserRound size={20} strokeWidth={1.6} />
            </Link>
            <Link
              to="/wishlist"
              className="icon-btn icon-btn--count"
              aria-label={`Wishlist, ${wishlistCount} ${wishlistCount === 1 ? 'item' : 'items'}`}
            >
              <Heart size={20} strokeWidth={1.6} />
              {wishlistCount > 0 ? <span className="count-badge">{wishlistCount}</span> : null}
            </Link>
            <Link
              to="/cart"
              className="icon-btn icon-btn--count"
              aria-label={`Shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            >
              <ShoppingBag size={20} strokeWidth={1.6} />
              {cartCount > 0 ? <span className="count-badge">{cartCount}</span> : null}
            </Link>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div
          className="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="mobile-menu__panel">
            <div className="mobile-menu__top">
              <Logo onClick={() => setMobileOpen(false)} />
              <button
                type="button"
                className="icon-btn"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X size={22} />
              </button>
            </div>

            <nav className="mobile-menu__nav" aria-label="Mobile primary">
              {NAV_ITEMS.map((item, index) => (
                <Link key={item.label} to={item.to} className="mobile-menu__link">
                  <span className="mobile-menu__index">0{index + 1}</span>
                  {item.label}
                  <ArrowRight size={16} />
                </Link>
              ))}
            </nav>

            <div className="mobile-menu__account">
              {user ? (
                <>
                  <p className="mobile-menu__hello">Welcome back, {user.fullName.split(' ')[0]}</p>
                  <div className="mobile-menu__account-links">
                    <Link to="/account">
                      <UserRound size={16} /> My account
                    </Link>
                    {user.role === 'admin' ? (
                      <Link to="/admin">
                        <LayoutDashboard size={16} /> Admin dashboard
                      </Link>
                    ) : null}
                    <button type="button" onClick={handleSignOut}>
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mobile-menu__hello">A more personal experience awaits.</p>
                  <div className="mobile-menu__account-links">
                    <Link to="/auth">
                      <UserRound size={16} /> Sign in
                    </Link>
                    <Link to="/auth?mode=signup">
                      <ArrowRight size={16} /> Create an account
                    </Link>
                  </div>
                </>
              )}
            </div>

            <div className="mobile-menu__utility">
              <button type="button" onClick={openSearchFromMenu}>
                <Search size={16} /> Search the collection
              </button>
              <Link to="/track">Track your order</Link>
              <Link to="/wishlist">Wishlist ({wishlistCount})</Link>
              <Link to="/cart">Shopping bag ({cartCount})</Link>
            </div>

            <div className="mobile-menu__contact">
              <a href={`tel:${BRAND.phone.replace(/\s/g, '')}`}>
                <Phone size={15} /> {BRAND.phone}
              </a>
              <a href={`mailto:${BRAND.email}`}>
                <Mail size={15} /> {BRAND.email}
              </a>
            </div>

            <div className="mobile-menu__social">
              <a href={BRAND.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Instagram size={18} />
              </a>
              <a href={BRAND.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                <Facebook size={18} />
              </a>
            </div>
          </aside>
        </div>
      ) : null}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
