import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Banknote,
  ClipboardList,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { fetchAllOrders, updateOrderStatus } from '../../lib/api';
import { ORDER_STATUS_META } from '../../lib/constants';
import { cx, formatDate, formatDateTime, formatPKR } from '../../lib/format';
import { ORDER_STATUSES, type Order, type OrderStatus } from '../../lib/types';
import { OrderStatusBadge } from '../../components/OrderStatusBadge';
import { EmptyState } from '../../components/EmptyState';

type StatusFilter = 'all' | OrderStatus;

export function AdminOrders() {
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const orderParam = searchParams.get('order') ?? '';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setOrders(await fetchAllOrders());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'We could not load orders. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    ORDER_STATUSES.forEach((status) => {
      map[status] = orders.filter((order) => order.status === status).length;
    });
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    const digits = search.replace(/\D/g, '');
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!query) return true;
      const phoneDigits = order.phone.replace(/\D/g, '');
      return (
        order.orderNumber.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query) ||
        order.email.toLowerCase().includes(query) ||
        order.city.toLowerCase().includes(query) ||
        order.phone.toLowerCase().includes(query) ||
        (digits.length >= 3 && phoneDigits.includes(digits))
      );
    });
  }, [orders, search, statusFilter]);

  const selectedOrder = useMemo(() => {
    const byParam = orderParam ? orders.find((order) => order.id === orderParam) : null;
    return byParam ?? filteredOrders[0] ?? orders[0] ?? null;
  }, [orderParam, orders, filteredOrders]);

  const selectOrder = (orderId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('order', orderId);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
  };

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!selectedOrder || updating || nextStatus === selectedOrder.status) return;
    setUpdating(true);
    try {
      const updated = await updateOrderStatus(selectedOrder.id, nextStatus);
      setOrders((current) =>
        current.map((order) => (order.id === updated.id ? updated : order)),
      );
      notify({
        message: `Order ${updated.orderNumber} marked as “${ORDER_STATUS_META[updated.status].label}”.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        message:
          err instanceof Error ? err.message : 'We could not update the order status. Please try again.',
        variant: 'error',
      });
    } finally {
      setUpdating(false);
    }
  };

  const initialLoading = loading && orders.length === 0;
  const selectedItemCount = selectedOrder
    ? selectedOrder.items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const hasFilters = search.trim() !== '' || statusFilter !== 'all';

  return (
    <div className="admin-page admin-orders-page">
      <div className="admin-page__head">
        <div>
          <p className="admin-page__lede">
            Review new orders, update delivery progress and keep clients informed.
          </p>
        </div>
        <div className="admin-page__actions">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => void loadOrders()}
            disabled={loading}
          >
            <RefreshCw size={15} className={cx(loading && 'spin')} /> Refresh
          </button>
        </div>
      </div>

      {initialLoading ? (
        <div className="admin-loading" role="status">
          <Loader2 size={22} className="spin" /> Loading orders…
        </div>
      ) : error && orders.length === 0 ? (
        <div className="error-panel" role="alert">
          <p className="eyebrow">A brief pause</p>
          <h3>We could not load orders.</h3>
          <p className="muted">{error}</p>
          <button type="button" className="btn btn--dark" onClick={() => void loadOrders()}>
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="When customers place orders they will appear here with their items, delivery details and status. You can place a test order from a customer account to see the flow."
          actionLabel="View storefront"
          actionTo="/shop"
        />
      ) : (
        <>
          {error ? (
            <div className="form-alert admin-inline-alert" role="alert">
              <span>{error}</span>
              <button type="button" className="text-link" onClick={() => void loadOrders()}>
                Try again
              </button>
            </div>
          ) : null}

          <div className="admin-toolbar admin-toolbar--orders">
            <div className="admin-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order number, customer, email, phone or city"
                aria-label="Search orders"
              />
            </div>
            <div className="admin-status-tabs" role="tablist" aria-label="Filter orders by status">
              {(['all', ...ORDER_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  className={cx('admin-status-tab', statusFilter === status && 'is-active')}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'all' ? 'All' : ORDER_STATUS_META[status].label}
                  <span>{counts[status] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="admin-orders-layout">
            <div className="admin-orders-list" aria-label="Orders">
              {filteredOrders.length === 0 ? (
                <div className="admin-empty">
                  <span className="admin-empty__icon" aria-hidden="true">
                    <ClipboardList size={22} strokeWidth={1.4} />
                  </span>
                  <h3>No orders match these filters</h3>
                  <p>Try a different status or search term.</p>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <ul className="admin-order-list">
                  {filteredOrders.map((order) => {
                    const selected = selectedOrder?.id === order.id;
                    const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
                    return (
                      <li key={order.id}>
                        <button
                          type="button"
                          className={cx('admin-order-row', selected && 'is-selected')}
                          onClick={() => selectOrder(order.id)}
                          aria-pressed={selected}
                        >
                          <span className="admin-order-row__top">
                            <strong className="admin-order-row__number">{order.orderNumber}</strong>
                            <OrderStatusBadge status={order.status} />
                          </span>
                          <span className="admin-order-row__customer">
                            <span>{order.customerName}</span>
                            <span>{order.city}</span>
                          </span>
                          <span className="admin-order-row__foot">
                            <span>
                              {formatDate(order.createdAt)} · {quantity}{' '}
                              {quantity === 1 ? 'piece' : 'pieces'}
                            </span>
                            <strong>{formatPKR(order.total)}</strong>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {hasFilters ? (
                <p className="admin-filter-note">
                  <button type="button" className="text-link" onClick={clearFilters}>
                    Clear search &amp; status filters
                  </button>
                </p>
              ) : null}
            </div>

            <aside className="admin-order-detail" aria-label="Order details">
              {selectedOrder ? (
                <>
                  <div className="admin-order-detail__head">
                    <div>
                      <p className="eyebrow">Order details</p>
                      <h2>{selectedOrder.orderNumber}</h2>
                      <p className="admin-order-detail__placed">
                        Placed {formatDateTime(selectedOrder.createdAt)}
                      </p>
                    </div>
                    <OrderStatusBadge status={selectedOrder.status} />
                  </div>

                  <div className="admin-order-status-box">
                    <div className="admin-order-status-box__row">
                      <label htmlFor="admin-order-status">Order status</label>
                      <div className="admin-order-status-box__control">
                        <select
                          id="admin-order-status"
                          value={selectedOrder.status}
                          onChange={(event) =>
                            void handleStatusChange(event.target.value as OrderStatus)
                          }
                          disabled={updating}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {ORDER_STATUS_META[status].label}
                            </option>
                          ))}
                        </select>
                        {updating ? (
                          <Loader2 size={16} className="spin" aria-hidden="true" />
                        ) : null}
                      </div>
                    </div>
                    <p className="field__hint">
                      {updating
                        ? 'Saving new status…'
                        : `${ORDER_STATUS_META[selectedOrder.status].description} Changes save immediately.`}
                    </p>
                  </div>

                  <div className="admin-order-detail__grid">
                    <section className="admin-order-info">
                      <h3>Customer</h3>
                      <p className="admin-order-info__name">{selectedOrder.customerName}</p>
                      <ul>
                        <li>
                          <Mail size={14} strokeWidth={1.5} />
                          <a href={`mailto:${selectedOrder.email}`}>{selectedOrder.email}</a>
                        </li>
                        <li>
                          <Phone size={14} strokeWidth={1.5} />
                          <a href={`tel:${selectedOrder.phone.replace(/[^\d+]/g, '')}`}>
                            {selectedOrder.phone}
                          </a>
                        </li>
                      </ul>
                    </section>
                    <section className="admin-order-info">
                      <h3>
                        <MapPin size={15} strokeWidth={1.5} /> Delivery address
                      </h3>
                      <address>
                        <span>{selectedOrder.address}</span>
                        <span>
                          {selectedOrder.city}, {selectedOrder.province} {selectedOrder.postalCode}
                        </span>
                      </address>
                    </section>
                  </div>

                  {selectedOrder.notes ? (
                    <div className="admin-order-notes">
                      <strong>Order notes</strong>
                      <p>{selectedOrder.notes}</p>
                    </div>
                  ) : null}

                  <div className="admin-order-items">
                    <h3>
                      Items <span>{selectedItemCount}</span>
                    </h3>
                    <ul>
                      {selectedOrder.items.map((item, index) => (
                        <li
                          key={
                            item.id ??
                            `${item.productId ?? item.productName}-${item.size}-${index}`
                          }
                          className="admin-order-item"
                        >
                          <div className="admin-order-item__media">
                            {item.productImage ? (
                              <img src={item.productImage} alt="" loading="lazy" />
                            ) : (
                              <span aria-hidden="true">
                                <Package size={18} />
                              </span>
                            )}
                          </div>
                          <div className="admin-order-item__info">
                            <strong>{item.productName}</strong>
                            <span>
                              {item.size ? `Size ${item.size} · ` : ''}Qty {item.quantity} ×{' '}
                              {formatPKR(item.unitPrice)}
                            </span>
                          </div>
                          <span className="admin-order-item__price">
                            {formatPKR(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <dl className="summary-rows admin-order-totals">
                    <div>
                      <dt>Subtotal</dt>
                      <dd>{formatPKR(selectedOrder.subtotal)}</dd>
                    </div>
                    <div>
                      <dt>Insured delivery</dt>
                      <dd>
                        {selectedOrder.shipping === 0
                          ? 'Complimentary'
                          : formatPKR(selectedOrder.shipping)}
                      </dd>
                    </div>
                    <div className="summary-rows__total">
                      <dt>Total</dt>
                      <dd>{formatPKR(selectedOrder.total)}</dd>
                    </div>
                  </dl>

                  <div className="admin-order-payment">
                    <span aria-hidden="true">
                      <Banknote size={19} strokeWidth={1.5} />
                    </span>
                    <div>
                      <strong>Cash on Delivery</strong>
                      <p>Collect {formatPKR(selectedOrder.total)} at the door.</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="admin-empty">
                  <span className="admin-empty__icon" aria-hidden="true">
                    <ClipboardList size={22} strokeWidth={1.4} />
                  </span>
                  <h3>Select an order</h3>
                  <p>Choose an order from the list to see its details and update its status.</p>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
