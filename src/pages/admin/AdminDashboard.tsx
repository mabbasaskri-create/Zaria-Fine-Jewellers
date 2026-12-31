import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  ClipboardList,
  Gem,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { fetchAllOrders, fetchProducts, importStarterProducts } from '../../lib/api';
import { ORDER_STATUS_META } from '../../lib/constants';
import { cx, formatDate, formatPKR, stockLabel } from '../../lib/format';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ORDER_STATUSES, type Order, type Product } from '../../lib/types';
import { OrderStatusBadge } from '../../components/OrderStatusBadge';

const ACTIVE_STATUSES = ['pending', 'confirmed', 'processing', 'shipped'];

export function AdminDashboard() {
  const { user } = useAuth();
  const { refresh: refreshCatalog } = useProducts();
  const { notify } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productList, orderList] = await Promise.all([
        fetchProducts(true),
        fetchAllOrders(),
      ]);
      setProducts(productList);
      setOrders(orderList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'We could not load the dashboard. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const count = await importStarterProducts();
      notify({
        message:
          count > 0
            ? `${count} pieces imported into your catalogue.`
            : 'The starter catalogue is already in place.',
        variant: 'success',
      });
      await Promise.all([loadData(), refreshCatalog()]);
    } catch (err) {
      notify({
        message:
          err instanceof Error ? err.message : 'The starter catalogue could not be imported.',
        variant: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  const stats = useMemo(() => {
    const active = products.filter((product) => product.isActive);
    const hidden = products.length - active.length;
    const lowStock = products.filter((product) => product.stock > 0 && product.stock <= 5).length;
    const outOfStock = products.filter((product) => product.stock <= 0).length;
    const nonCancelled = orders.filter((order) => order.status !== 'cancelled');
    const sales = nonCancelled.reduce((sum, order) => sum + order.total, 0);
    const inProgress = orders.filter((order) => ACTIVE_STATUSES.includes(order.status)).length;
    const delivered = orders.filter((order) => order.status === 'delivered').length;
    const average = nonCancelled.length > 0 ? sales / nonCancelled.length : 0;
    const counts: Record<string, number> = {};
    ORDER_STATUSES.forEach((status) => {
      counts[status] = orders.filter((order) => order.status === status).length;
    });
    return {
      activeCount: active.length,
      hidden,
      lowStock,
      outOfStock,
      sales,
      nonCancelledCount: nonCancelled.length,
      inProgress,
      delivered,
      average,
      counts,
    };
  }, [products, orders]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [orders],
  );

  const attentionProducts = useMemo(
    () =>
      products
        .filter((product) => product.stock <= 5)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 5),
    [products],
  );

  const firstName = user?.fullName.trim().split(/\s+/)[0] || 'there';
  const initialLoading = loading && products.length === 0 && orders.length === 0;
  const fatalError = !loading && Boolean(error) && products.length === 0 && orders.length === 0;

  return (
    <div className="admin-page admin-dashboard">
      <div className="admin-greeting">
        <div>
          <p className="admin-greeting__hello">Welcome back, {firstName}.</p>
          <p className="muted">
            Here is how the atelier is doing today, {formatDate(new Date().toISOString())}.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--outline btn--sm"
          onClick={() => void loadData()}
          disabled={loading}
        >
          <RefreshCw size={15} className={cx(loading && 'spin')} /> Refresh
        </button>
      </div>

      {initialLoading ? (
        <div aria-label="Loading dashboard">
          <div className="admin-stats">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="admin-stat-card admin-stat-card--skeleton">
                <div className="skeleton skeleton-admin__icon" />
                <div className="admin-stat-card__body">
                  <div className="skeleton skeleton-admin__line skeleton-admin__line--short" />
                  <div className="skeleton skeleton-admin__value" />
                  <div className="skeleton skeleton-admin__line" />
                </div>
              </div>
            ))}
          </div>
          <div className="admin-panels">
            {[1, 2].map((item) => (
              <div key={item} className="admin-card admin-card--skeleton">
                <div className="skeleton skeleton-admin__line skeleton-admin__line--short" />
                <div className="skeleton skeleton-admin__line skeleton-admin__title" />
                <div className="skeleton skeleton-admin__block" />
                <div className="skeleton skeleton-admin__block" />
              </div>
            ))}
          </div>
        </div>
      ) : fatalError ? (
        <div className="error-panel" role="alert">
          <p className="eyebrow">A brief pause</p>
          <h3>We could not load the dashboard.</h3>
          <p className="muted">{error}</p>
          <button type="button" className="btn btn--dark" onClick={() => void loadData()}>
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      ) : (
        <>
          {error ? (
            <div className="form-alert admin-inline-alert" role="alert">
              <span>{error}</span>
              <button type="button" className="text-link" onClick={() => void loadData()}>
                Try again
              </button>
            </div>
          ) : null}

          {products.length === 0 ? (
            <section className="admin-onboarding">
              <span className="admin-onboarding__icon" aria-hidden="true">
                <Gem size={24} strokeWidth={1.4} />
              </span>
              <div className="admin-onboarding__copy">
                <p className="eyebrow">Set up your catalogue</p>
                <h2>Your atelier is ready for its first piece.</h2>
                <p>
                  {isSupabaseConfigured
                    ? 'Your catalogue is empty right now. Import the 28-piece signature collection to launch instantly, then refine it in any way you like.'
                    : 'Your local demo catalogue is empty right now. Add a new piece to begin building your collection.'}
                </p>
              </div>
              <div className="admin-onboarding__actions">
                {isSupabaseConfigured ? (
                  <button
                    type="button"
                    className="btn btn--dark btn--sm"
                    onClick={() => void handleImport()}
                    disabled={importing}
                  >
                    {importing ? (
                      <>
                        <Loader2 size={15} className="spin" /> Importing…
                      </>
                    ) : (
                      <>
                        <Plus size={15} /> Import starter catalogue
                      </>
                    )}
                  </button>
                ) : null}
                <Link to="/admin/products/new" className="btn btn--outline btn--sm">
                  <Plus size={15} /> Add your first product
                </Link>
              </div>
            </section>
          ) : null}

          <div className="admin-stats">
            <article className="admin-stat-card">
              <span className="admin-stat-card__icon admin-stat-card__icon--gold" aria-hidden="true">
                <Banknote size={20} strokeWidth={1.5} />
              </span>
              <div className="admin-stat-card__body">
                <span className="admin-stat-card__label">Total sales</span>
                <strong className="admin-stat-card__value">{formatPKR(stats.sales)}</strong>
                <span className="admin-stat-card__meta">
                  {stats.nonCancelledCount}{' '}
                  {stats.nonCancelledCount === 1 ? 'order' : 'orders'} excluding cancellations
                </span>
              </div>
            </article>
            <article className="admin-stat-card">
              <span className="admin-stat-card__icon" aria-hidden="true">
                <ClipboardList size={20} strokeWidth={1.5} />
              </span>
              <div className="admin-stat-card__body">
                <span className="admin-stat-card__label">Orders</span>
                <strong className="admin-stat-card__value">{orders.length}</strong>
                <span className="admin-stat-card__meta">
                  {stats.inProgress} in progress · {stats.delivered} delivered
                </span>
              </div>
            </article>
            <article className="admin-stat-card">
              <span className="admin-stat-card__icon" aria-hidden="true">
                <Gem size={20} strokeWidth={1.5} />
              </span>
              <div className="admin-stat-card__body">
                <span className="admin-stat-card__label">Active products</span>
                <strong className="admin-stat-card__value">{stats.activeCount}</strong>
                <span className="admin-stat-card__meta">
                  {stats.hidden} hidden · {stats.lowStock} low stock
                  {stats.outOfStock > 0 ? ` · ${stats.outOfStock} out of stock` : ''}
                </span>
              </div>
            </article>
            <article className="admin-stat-card">
              <span className="admin-stat-card__icon" aria-hidden="true">
                <TrendingUp size={20} strokeWidth={1.5} />
              </span>
              <div className="admin-stat-card__body">
                <span className="admin-stat-card__label">Average order</span>
                <strong className="admin-stat-card__value">{formatPKR(stats.average)}</strong>
                <span className="admin-stat-card__meta">
                  Across {stats.nonCancelledCount} non-cancelled{' '}
                  {stats.nonCancelledCount === 1 ? 'order' : 'orders'}
                </span>
              </div>
            </article>
          </div>

          <div className="admin-panels">
            <section className="admin-card" aria-labelledby="admin-status-title">
              <div className="admin-card__head">
                <div>
                  <p className="eyebrow">Order flow</p>
                  <h2 id="admin-status-title">Orders by status</h2>
                </div>
                <span className="admin-card__meta">
                  {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>
              {orders.length === 0 ? (
                <p className="admin-empty-note">
                  Orders will appear here as soon as customers check out. Share your storefront or
                  place a test order to see the flow in action.
                </p>
              ) : (
                <ul className="status-bars">
                  {ORDER_STATUSES.map((status) => {
                    const count = stats.counts[status] ?? 0;
                    const meta = ORDER_STATUS_META[status];
                    const percent = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
                    return (
                      <li key={status} className="status-bar">
                        <div className="status-bar__top">
                          <span className={cx('status-dot', `status-dot--${meta.tone}`)} />
                          <span className="status-bar__label">{meta.label}</span>
                          <strong>{count}</strong>
                        </div>
                        <div className="status-bar__track" aria-hidden="true">
                          <span
                            className={cx('status-bar__fill', `status-bar__fill--${meta.tone}`)}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="admin-card" aria-labelledby="admin-recent-title">
              <div className="admin-card__head">
                <div>
                  <p className="eyebrow">Latest activity</p>
                  <h2 id="admin-recent-title">Recent orders</h2>
                </div>
                <Link to="/admin/orders" className="text-link">
                  View all <ArrowRight size={14} />
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <div className="admin-empty-inline">
                  <span className="admin-empty-inline__icon" aria-hidden="true">
                    <ClipboardList size={22} strokeWidth={1.4} />
                  </span>
                  <p>No orders yet. New orders will appear here in real time as they are placed.</p>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th scope="col">Order</th>
                        <th scope="col">Customer</th>
                        <th scope="col">Placed</th>
                        <th scope="col">Total</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <Link
                              to={`/admin/orders?order=${encodeURIComponent(order.id)}`}
                              className="admin-order-link"
                            >
                              {order.orderNumber}
                            </Link>
                          </td>
                          <td>
                            <span className="admin-customer">
                              <strong>{order.customerName}</strong>
                              <small>{order.city}</small>
                            </span>
                          </td>
                          <td>{formatDate(order.createdAt)}</td>
                          <td className="admin-table__strong">{formatPKR(order.total)}</td>
                          <td>
                            <OrderStatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <section className="admin-card" aria-labelledby="admin-inventory-title">
            <div className="admin-card__head">
              <div>
                <p className="eyebrow">Inventory watch</p>
                <h2 id="admin-inventory-title">Stock to keep an eye on</h2>
              </div>
              <Link to="/admin/products" className="text-link">
                Manage products <ArrowRight size={14} />
              </Link>
            </div>
            {products.length === 0 ? (
              <p className="admin-empty-note">
                Once you add products, low-stock and sold-out pieces will be highlighted here.
              </p>
            ) : attentionProducts.length === 0 ? (
              <p className="admin-empty-note">
                Every piece is comfortably stocked with more than 5 pieces available.
              </p>
            ) : (
              <ul className="inventory-list">
                {attentionProducts.map((product) => {
                  const stock = stockLabel(product.stock);
                  return (
                    <li key={product.id} className="inventory-row">
                      <div className="inventory-row__media">
                        {product.images[0] ? (
                          <img src={product.images[0]} alt={product.name} loading="lazy" />
                        ) : (
                          <span aria-hidden="true">
                            <Gem size={18} />
                          </span>
                        )}
                      </div>
                      <div className="inventory-row__info">
                        <strong>{product.name}</strong>
                        <span>{product.category}</span>
                      </div>
                      <span className={cx('admin-stock', `admin-stock--${stock.tone}`)}>
                        {stock.label}
                      </span>
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        className="admin-icon-link"
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil size={15} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
