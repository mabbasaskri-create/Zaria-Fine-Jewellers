import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Heart,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Package,
  Phone,
  RefreshCw,
  ShoppingBag,
  Truck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { fetchUserOrders } from '../lib/api';
import {
  cx,
  formatDate,
  formatPKR,
  getInitials,
  isValidPhone,
} from '../lib/format';
import type { Order } from '../lib/types';
import { PageHero } from '../components/PageHero';
import { EmptyState } from '../components/EmptyState';
import { OrderStatusBadge } from '../components/OrderStatusBadge';

function AccountOrderCard({ order }: { order: Order }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <article className="account-order">
      <header className="account-order__head">
        <div>
          <span className="account-order__label">Order</span>
          <h3>{order.orderNumber}</h3>
          <p>
            Placed {formatDate(order.createdAt)} · {itemCount}{' '}
            {itemCount === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      <ul className="account-order__items">
        {order.items.map((item, index) => (
          <li
            key={item.id ?? `${item.productId ?? item.productName}-${item.size}-${index}`}
            className="account-order__item"
          >
            <div className="account-order__media">
              {item.productImage ? (
                <img src={item.productImage} alt={item.productName} loading="lazy" />
              ) : (
                <span aria-hidden="true">
                  <Package size={18} />
                </span>
              )}
            </div>
            <div className="account-order__item-info">
              <strong>{item.productName}</strong>
              <span>
                {item.size ? `Size ${item.size} · ` : ''}Qty {item.quantity}
              </span>
            </div>
            <span className="account-order__item-price">{formatPKR(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <footer className="account-order__foot">
        <div className="account-order__total">
          <span>Total</span>
          <strong>{formatPKR(order.total)}</strong>
        </div>
        <div className="account-order__actions">
          <Link
            to={`/order-confirmation/${order.orderNumber}`}
            state={{ order }}
            className="btn btn--outline btn--sm"
          >
            View order
          </Link>
          <Link
            to={`/track?order=${encodeURIComponent(order.orderNumber)}`}
            className="btn btn--dark btn--sm"
          >
            <Truck size={15} /> Track
          </Link>
        </div>
      </footer>
    </article>
  );
}

interface ProfileErrors {
  fullName?: string;
  phone?: string;
}

export function AccountPage() {
  const navigate = useNavigate();
  const { user, updateProfile, signOut } = useAuth();
  const { cartCount, wishlistCount } = useStore();
  const { notify } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName ?? '',
    phone: user?.phone ?? '',
  });
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const list = await fetchUserOrders(user.id);
      setOrders(list);
    } catch (error) {
      setOrdersError(
        error instanceof Error
          ? error.message
          : 'We could not load your orders. Please try again.',
      );
    } finally {
      setOrdersLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    setProfileForm({
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
    });
  }, [user?.fullName, user?.phone]);

  if (!user) return null;

  const firstName = user.fullName.trim().split(/\s+/)[0] || 'there';
  const activeOrders = orders.filter((order) =>
    ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status),
  ).length;
  const totalSpent = orders
    .filter((order) => order.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total, 0);
  const profileDirty =
    profileForm.fullName.trim() !== user.fullName || profileForm.phone.trim() !== user.phone;

  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingProfile) return;
    const nextErrors: ProfileErrors = {};
    if (profileForm.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (profileForm.phone.trim() && !isValidPhone(profileForm.phone)) {
      nextErrors.phone = 'Enter a valid phone number, or leave this blank.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      document
        .getElementById(nextErrors.fullName ? 'account-fullName' : 'account-phone')
        ?.focus();
      return;
    }
    setProfileErrors({});
    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
      });
      notify({ message: 'Your profile has been updated.', variant: 'success' });
    } catch (error) {
      notify({
        message:
          error instanceof Error ? error.message : 'We could not update your profile. Please try again.',
        variant: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
      notify({ message: 'You have been signed out. Until next time.', variant: 'info' });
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
    <div className="account-page">
      <PageHero
        compact
        eyebrow="Your account"
        title={`Hello, ${firstName}.`}
        description="A quiet corner for your orders, details and saved pieces."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'My account' }]}
      />

      <section className="section account-section">
        <div className="container account-layout">
          <aside className="account-side">
            <div className="account-profile-card">
              <span className="account-avatar" aria-hidden="true">
                {getInitials(user.fullName || user.email)}
              </span>
              <h2>{user.fullName || 'Zaria client'}</h2>
              <span className={cx('account-role', user.role === 'admin' && 'account-role--admin')}>
                {user.role === 'admin' ? 'Administrator' : 'Zaria client'}
              </span>
              <ul className="account-profile-card__details">
                <li>
                  <Mail size={15} strokeWidth={1.5} />
                  <span>{user.email}</span>
                </li>
                {user.phone ? (
                  <li>
                    <Phone size={15} strokeWidth={1.5} />
                    <span>{user.phone}</span>
                  </li>
                ) : null}
              </ul>
            </div>

            <nav className="account-links" aria-label="Account shortcuts">
              <Link to="/wishlist" className="account-link">
                <span className="account-link__icon">
                  <Heart size={17} strokeWidth={1.5} />
                </span>
                <span className="account-link__label">Wishlist</span>
                {wishlistCount > 0 ? (
                  <span className="account-link__count">{wishlistCount}</span>
                ) : null}
                <ArrowRight size={15} className="account-link__arrow" />
              </Link>
              <Link to="/cart" className="account-link">
                <span className="account-link__icon">
                  <ShoppingBag size={17} strokeWidth={1.5} />
                </span>
                <span className="account-link__label">Shopping bag</span>
                {cartCount > 0 ? <span className="account-link__count">{cartCount}</span> : null}
                <ArrowRight size={15} className="account-link__arrow" />
              </Link>
              <Link to="/track" className="account-link">
                <span className="account-link__icon">
                  <Truck size={17} strokeWidth={1.5} />
                </span>
                <span className="account-link__label">Track an order</span>
                <ArrowRight size={15} className="account-link__arrow" />
              </Link>
              {user.role === 'admin' ? (
                <Link to="/admin" className="account-link account-link--admin">
                  <span className="account-link__icon">
                    <LayoutDashboard size={17} strokeWidth={1.5} />
                  </span>
                  <span className="account-link__label">Admin dashboard</span>
                  <ArrowRight size={15} className="account-link__arrow" />
                </Link>
              ) : null}
            </nav>

            <button
              type="button"
              className="btn btn--outline btn--block account-signout"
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
          </aside>

          <div className="account-main">
            <div className="account-stats">
              <div className="account-stat">
                <span>Orders placed</span>
                <strong>{ordersLoading ? '—' : orders.length}</strong>
              </div>
              <div className="account-stat">
                <span>In progress</span>
                <strong>{ordersLoading ? '—' : activeOrders}</strong>
              </div>
              <div className="account-stat">
                <span>Total value</span>
                <strong>{ordersLoading ? '—' : formatPKR(totalSpent)}</strong>
              </div>
            </div>

            <section className="account-panel" aria-labelledby="account-orders-title">
              <div className="account-panel__head">
                <div>
                  <p className="eyebrow">Order history</p>
                  <h2 id="account-orders-title">Your orders</h2>
                </div>
                <span className="account-panel__meta">
                  {ordersLoading
                    ? 'Loading…'
                    : `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`}
                </span>
              </div>

              {ordersLoading ? (
                <div className="account-orders" aria-label="Loading orders">
                  {[1, 2].map((item) => (
                    <div key={item} className="account-order account-order--skeleton">
                      <div className="skeleton skeleton-order__line" />
                      <div className="skeleton skeleton-order__line skeleton-order__line--short" />
                      <div className="skeleton skeleton-order__block" />
                    </div>
                  ))}
                </div>
              ) : ordersError ? (
                <div className="error-panel" role="alert">
                  <p className="eyebrow">A brief pause</p>
                  <h3>We could not load your orders.</h3>
                  <p className="muted">{ordersError}</p>
                  <button type="button" className="btn btn--dark" onClick={() => void loadOrders()}>
                    <RefreshCw size={15} /> Try again
                  </button>
                </div>
              ) : orders.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No orders yet"
                  description="When you place your first order, it will appear here with its status and tracking details."
                  actionLabel="Explore the collection"
                  actionTo="/shop"
                />
              ) : (
                <div className="account-orders">
                  {orders.map((order) => (
                    <AccountOrderCard key={order.id} order={order} />
                  ))}
                </div>
              )}
            </section>

            <section className="account-panel" aria-labelledby="account-profile-title">
              <div className="account-panel__head">
                <div>
                  <p className="eyebrow">Personal details</p>
                  <h2 id="account-profile-title">Your profile</h2>
                </div>
              </div>
              <form className="account-profile-form" onSubmit={handleProfileSave} noValidate>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="account-fullName">Full name</label>
                    <input
                      id="account-fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      value={profileForm.fullName}
                      onChange={(event) => {
                        setProfileForm((current) => ({ ...current, fullName: event.target.value }));
                        setProfileErrors((current) => ({ ...current, fullName: undefined }));
                      }}
                      aria-invalid={Boolean(profileErrors.fullName)}
                      className={cx(profileErrors.fullName && 'is-invalid')}
                    />
                    {profileErrors.fullName ? (
                      <p className="field__error">{profileErrors.fullName}</p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="account-phone">
                      Phone / WhatsApp <span className="field__optional">(optional)</span>
                    </label>
                    <input
                      id="account-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="0300 1234567"
                      value={profileForm.phone}
                      onChange={(event) => {
                        setProfileForm((current) => ({ ...current, phone: event.target.value }));
                        setProfileErrors((current) => ({ ...current, phone: undefined }));
                      }}
                      aria-invalid={Boolean(profileErrors.phone)}
                      className={cx(profileErrors.phone && 'is-invalid')}
                    />
                    {profileErrors.phone ? (
                      <p className="field__error">{profileErrors.phone}</p>
                    ) : (
                      <p className="field__hint">
                        Used for delivery updates if we need to reach you.
                      </p>
                    )}
                  </div>
                  <div className="field field--full">
                    <label htmlFor="account-email">Email address</label>
                    <input
                      id="account-email"
                      name="email"
                      type="email"
                      value={user.email}
                      disabled
                      aria-describedby="account-email-hint"
                    />
                    <p className="field__hint" id="account-email-hint">
                      Your sign-in email cannot be changed here. Write to{' '}
                      <a href="mailto:care@zaria.pk">care@zaria.pk</a> if you need to update it.
                    </p>
                  </div>
                </div>
                <div className="account-profile-form__actions">
                  <button
                    type="submit"
                    className="btn btn--dark"
                    disabled={savingProfile || !profileDirty}
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 size={16} className="spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <UserRound size={16} /> Save changes
                      </>
                    )}
                  </button>
                  {profileDirty && !savingProfile ? (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        setProfileForm({ fullName: user.fullName, phone: user.phone });
                        setProfileErrors({});
                      }}
                    >
                      Discard changes
                    </button>
                  ) : null}
                </div>
              </form>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
