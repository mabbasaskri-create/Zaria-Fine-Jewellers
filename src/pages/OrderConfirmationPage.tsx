import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  Check,
  MapPin,
  MessageCircle,
  Package,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchOrderByNumber } from '../lib/api';
import { BRAND, DELIVERY_ESTIMATE } from '../lib/constants';
import { formatDateTime, formatPKR } from '../lib/format';
import type { Order } from '../lib/types';
import { PageHero } from '../components/PageHero';
import { EmptyState } from '../components/EmptyState';
import { OrderStatusBadge } from '../components/OrderStatusBadge';

interface ConfirmationState {
  order?: Order;
}

export function OrderConfirmationPage() {
  const { orderNumber = '' } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const stateOrder = (location.state as ConfirmationState | null)?.order;
  const initialOrder =
    stateOrder && stateOrder.orderNumber === orderNumber ? stateOrder : null;

  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (initialOrder) {
      setOrder(initialOrder);
      setLoading(false);
      setNotFound(false);
      return;
    }
    if (!orderNumber) {
      setLoading(false);
      setNotFound(true);
      return;
    }
    let active = true;
    setLoading(true);
    setNotFound(false);
    fetchOrderByNumber(orderNumber, user?.id)
      .then((result) => {
        if (!active) return;
        if (result) {
          setOrder(result);
        } else {
          setOrder(null);
          setNotFound(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setOrder(null);
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber, initialOrder, user?.id]);

  if (loading) {
    return (
      <div className="page-loader" role="status">
        <Package size={26} strokeWidth={1.4} className="spin-slow" />
        <span>Retrieving your order…</span>
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="confirmation-page">
        <PageHero
          compact
          eyebrow="Order confirmation"
          title="Order not found"
          crumbs={[{ label: 'Home', to: '/' }, { label: 'Order confirmation' }]}
        />
        <section className="section">
          <div className="container">
            <EmptyState
              icon={Package}
              title="We couldn't locate this order"
              description="It may belong to a different account. Sign in with the account used at checkout, or track the order with your order number and email."
              actionLabel="Track an order"
              actionTo={
                orderNumber ? `/track?order=${encodeURIComponent(orderNumber)}` : '/track'
              }
            />
          </div>
        </section>
      </div>
    );
  }

  const firstName = order.customerName.trim().split(/\s+/)[0] || 'Friend';
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const whatsappNumber = BRAND.whatsapp.replace(/\D/g, '');

  return (
    <div className="confirmation-page">
      <section className="confirmation-hero">
        <div className="container confirmation-hero__inner">
          <span className="confirmation-hero__icon" aria-hidden="true">
            <Check size={30} strokeWidth={1.6} />
          </span>
          <p className="eyebrow eyebrow--gold">Order confirmed</p>
          <h1>Thank you, {firstName}.</h1>
          <p className="confirmation-hero__lead">
            Your order <strong>{order.orderNumber}</strong> has been received. Our client care team
            will confirm your delivery details shortly.
          </p>
          <div className="confirmation-hero__meta">
            <OrderStatusBadge status={order.status} />
            <span>Placed {formatDateTime(order.createdAt)}</span>
            <span>Confirmation sent to {order.email}</span>
          </div>
        </div>
      </section>

      <section className="section confirmation-body">
        <div className="container">
          <div className="confirmation-grid">
            <div className="confirmation-main">
              <div className="confirmation-card">
                <div className="confirmation-card__head">
                  <h2>Your pieces</h2>
                  <span>
                    {itemCount} {itemCount === 1 ? 'piece' : 'pieces'}
                  </span>
                </div>
                <ul className="confirmation-items">
                  {order.items.map((item, index) => (
                    <li
                      key={item.id ?? `${item.productId ?? item.productName}-${item.size}-${index}`}
                      className="confirmation-item"
                    >
                      <div className="confirmation-item__media">
                        {item.productImage ? (
                          <img src={item.productImage} alt={item.productName} />
                        ) : (
                          <span aria-hidden="true">
                            <Package size={20} />
                          </span>
                        )}
                      </div>
                      <div className="confirmation-item__info">
                        <strong>{item.productName}</strong>
                        <span>
                          {item.size ? `Size ${item.size} · ` : ''}Qty {item.quantity} ·{' '}
                          {formatPKR(item.unitPrice)} each
                        </span>
                      </div>
                      <span className="confirmation-item__price">
                        {formatPKR(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <dl className="summary-rows">
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{formatPKR(order.subtotal)}</dd>
                  </div>
                  <div>
                    <dt>Insured delivery</dt>
                    <dd>{order.shipping === 0 ? 'Complimentary' : formatPKR(order.shipping)}</dd>
                  </div>
                  <div className="summary-rows__total">
                    <dt>Total due on delivery</dt>
                    <dd>{formatPKR(order.total)}</dd>
                  </div>
                </dl>
              </div>

              <div className="confirmation-next">
                <h2>What happens next</h2>
                <ol className="next-steps">
                  <li>
                    <strong>Confirmation call</strong>
                    <span>We verify your address by phone or WhatsApp.</span>
                  </li>
                  <li>
                    <strong>Atelier finishing</strong>
                    <span>Each piece is inspected, polished and wrapped in our signature keepsake box.</span>
                  </li>
                  <li>
                    <strong>Insured delivery</strong>
                    <span>Expected within {DELIVERY_ESTIMATE}, paid in cash on arrival.</span>
                  </li>
                </ol>
              </div>
            </div>

            <aside className="confirmation-side">
              <div className="confirmation-card">
                <div className="confirmation-card__head">
                  <h2>
                    <MapPin size={17} strokeWidth={1.5} /> Delivery details
                  </h2>
                </div>
                <address className="confirmation-address">
                  <strong>{order.customerName}</strong>
                  <span>{order.address}</span>
                  <span>
                    {order.city}, {order.province} {order.postalCode}
                  </span>
                  <span>{order.phone}</span>
                  <span>{order.email}</span>
                </address>
                {order.notes ? (
                  <p className="confirmation-notes">
                    <strong>Order notes:</strong> {order.notes}
                  </p>
                ) : null}
              </div>

              <div className="confirmation-card">
                <div className="confirmation-card__head">
                  <h2>
                    <Banknote size={17} strokeWidth={1.5} /> Payment
                  </h2>
                </div>
                <div className="confirmation-payment">
                  <span className="confirmation-payment__icon" aria-hidden="true">
                    <Banknote size={19} strokeWidth={1.5} />
                  </span>
                  <div>
                    <strong>Cash on Delivery</strong>
                    <span>Please keep {formatPKR(order.total)} ready for the courier.</span>
                  </div>
                </div>
              </div>

              <div className="confirmation-help">
                <h2>Need a hand?</h2>
                <p>
                  Our client care team is here {BRAND.hours.toLowerCase()}.
                </p>
                <ul>
                  <li>
                    <a href={`mailto:${BRAND.email}?subject=${encodeURIComponent(`Order ${order.orderNumber}`)}`}>
                      {BRAND.email}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Assalam-o-Alaikum, I have a question about order ${order.orderNumber}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={14} /> {BRAND.whatsapp}
                    </a>
                  </li>
                </ul>
                <p className="confirmation-help__note">Please quote order {order.orderNumber}.</p>
              </div>
            </aside>
          </div>

          <div className="confirmation-actions">
            <Link
              to={`/track?order=${encodeURIComponent(order.orderNumber)}`}
              className="btn btn--dark"
            >
              <Truck size={17} /> Track this order
            </Link>
            <Link to="/shop" className="btn btn--outline">
              Continue shopping <ArrowRight size={16} />
            </Link>
            <Link to="/account" className="text-link">
              View all my orders
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
