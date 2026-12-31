import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Banknote,
  Check,
  CircleAlert,
  Loader2,
  MapPin,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { trackOrder } from '../lib/api';
import { BRAND, ORDER_STATUS_META, TRACKING_STAGES } from '../lib/constants';
import {
  cx,
  formatDateTime,
  formatPKR,
  isValidEmail,
  isValidPhone,
} from '../lib/format';
import type { Order } from '../lib/types';
import { PageHero } from '../components/PageHero';
import { OrderStatusBadge } from '../components/OrderStatusBadge';

interface TrackErrors {
  orderNumber?: string;
  contact?: string;
}

export function OrderTrackingPage() {
  const { notify } = useToast();
  const [searchParams] = useSearchParams();
  const queryOrder = searchParams.get('order') ?? '';

  const [orderNumber, setOrderNumber] = useState(queryOrder);
  const [contact, setContact] = useState('');
  const [errors, setErrors] = useState<TrackErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (queryOrder) setOrderNumber(queryOrder);
  }, [queryOrder]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const nextErrors: TrackErrors = {};
    const trimmedOrder = orderNumber.trim();
    const trimmedContact = contact.trim();
    if (!trimmedOrder) {
      nextErrors.orderNumber = 'Enter your order number.';
    }
    if (!trimmedContact) {
      nextErrors.contact = 'Enter the email or phone used at checkout.';
    } else if (trimmedContact.includes('@')) {
      if (!isValidEmail(trimmedContact)) nextErrors.contact = 'Enter a valid email address.';
    } else if (!isValidPhone(trimmedContact)) {
      nextErrors.contact = 'Enter a valid phone number, e.g. 0300 1234567.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = nextErrors.orderNumber ? 'track-orderNumber' : 'track-contact';
      document.getElementById(firstKey)?.focus();
      return;
    }

    setErrors({});
    setFormError('');
    setNotFound(false);
    setOrder(null);
    setLoading(true);
    try {
      const result = await trackOrder(trimmedOrder, trimmedContact);
      if (result) {
        setOrder(result);
      } else {
        setNotFound(true);
      }
    } catch {
      const message =
        'We could not look up this order right now. Please try again or contact our client care team.';
      setFormError(message);
      notify({ message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const currentStageIndex = order
    ? TRACKING_STAGES.findIndex((stage) => stage.key === order.status)
    : -1;
  const itemCount = order ? order.items.reduce((sum, item) => sum + item.quantity, 0) : 0;

  return (
    <div className="track-page">
      <PageHero
        compact
        eyebrow="Client care"
        title="Track Your Order"
        description="Enter your order number and the email or phone used at checkout to follow your parcel from our atelier to your door."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Track order' }]}
      />

      <section className="section">
        <div className="container">
          <div className="track-wrap">
            <form className="track-form" onSubmit={handleSubmit} noValidate>
              <div className="track-form__intro">
                <span className="track-form__icon" aria-hidden="true">
                  <Truck size={20} strokeWidth={1.5} />
                </span>
                <div>
                  <h2>Find your order</h2>
                  <p>
                    Your order number starts with <strong>ZR-</strong> and appears in your
                    confirmation email and on this website after checkout.
                  </p>
                </div>
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="track-orderNumber">Order number</label>
                  <input
                    id="track-orderNumber"
                    name="orderNumber"
                    type="text"
                    autoComplete="off"
                    placeholder="e.g. ZR-261229-8K3F2"
                    value={orderNumber}
                    onChange={(event) => {
                      setOrderNumber(event.target.value);
                      setErrors((current) => ({ ...current, orderNumber: undefined }));
                      if (formError) setFormError('');
                    }}
                    aria-invalid={Boolean(errors.orderNumber)}
                    aria-describedby={errors.orderNumber ? 'track-error-orderNumber' : undefined}
                    className={cx(errors.orderNumber && 'is-invalid')}
                  />
                  {errors.orderNumber ? (
                    <p className="field__error" id="track-error-orderNumber">
                      {errors.orderNumber}
                    </p>
                  ) : null}
                </div>
                <div className="field">
                  <label htmlFor="track-contact">Email or phone number</label>
                  <input
                    id="track-contact"
                    name="contact"
                    type="text"
                    autoComplete="email"
                    placeholder="you@example.com or 0300 1234567"
                    value={contact}
                    onChange={(event) => {
                      setContact(event.target.value);
                      setErrors((current) => ({ ...current, contact: undefined }));
                      if (formError) setFormError('');
                    }}
                    aria-invalid={Boolean(errors.contact)}
                    aria-describedby={errors.contact ? 'track-error-contact' : 'track-contact-hint'}
                    className={cx(errors.contact && 'is-invalid')}
                  />
                  {errors.contact ? (
                    <p className="field__error" id="track-error-contact">
                      {errors.contact}
                    </p>
                  ) : (
                    <p className="field__hint" id="track-contact-hint">
                      Use the same details you entered when placing the order.
                    </p>
                  )}
                </div>
              </div>

              {formError ? (
                <div className="form-alert" role="alert">
                  {formError}
                </div>
              ) : null}

              <button type="submit" className="btn btn--dark btn--lg track-form__submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={18} className="spin" /> Checking your order…
                  </>
                ) : (
                  <>
                    <Search size={17} /> Track order
                  </>
                )}
              </button>
            </form>

            <div aria-live="polite" className="track-results">
              {notFound ? (
                <div className="track-empty">
                  <span className="track-empty__icon" aria-hidden="true">
                    <Package size={24} strokeWidth={1.4} />
                  </span>
                  <h2>No matching order found</h2>
                  <p>
                    Please check that the order number and contact details match exactly what was
                    entered at checkout. If you have just placed your order, it may take a moment to
                    appear.
                  </p>
                  <Link to="/contact" className="text-link">
                    Contact client care
                  </Link>
                </div>
              ) : null}

              {order ? (
                <div className="track-result">
                  <div className="track-result__head">
                    <div>
                      <p className="eyebrow">Order {order.orderNumber}</p>
                      <h2>{order.customerName}</h2>
                      <p className="track-result__placed">
                        Placed {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  {order.status === 'cancelled' ? (
                    <div className="track-cancelled" role="status">
                      <CircleAlert size={20} strokeWidth={1.5} />
                      <div>
                        <strong>This order was cancelled</strong>
                        <p>
                          If you did not request a cancellation, or need help placing a new order,
                          please contact our client care team.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="track-result__status-text">
                        {ORDER_STATUS_META[order.status]?.description}
                      </p>
                      <ol className="track-steps">
                        {TRACKING_STAGES.map((stage, index) => {
                          const isDone = index < currentStageIndex;
                          const isCurrent = index === currentStageIndex;
                          return (
                            <li
                              key={stage.key}
                              className={cx(
                                'track-step',
                                isDone && 'is-done',
                                isCurrent && 'is-current',
                              )}
                              aria-current={isCurrent ? 'step' : undefined}
                            >
                              <span className="track-step__marker" aria-hidden="true">
                                {isDone ? <Check size={14} /> : index + 1}
                              </span>
                              <strong>{stage.label}</strong>
                              <span>{stage.description}</span>
                            </li>
                          );
                        })}
                      </ol>
                      <p className="track-result__updated">
                        Last updated {formatDateTime(order.updatedAt)}
                      </p>
                    </>
                  )}

                  <div className="track-result__details">
                    <div className="track-result__detail">
                      <h3>
                        <MapPin size={16} strokeWidth={1.5} /> Delivering to
                      </h3>
                      <address>
                        <strong>{order.customerName}</strong>
                        <span>{order.address}</span>
                        <span>
                          {order.city}, {order.province} {order.postalCode}
                        </span>
                        <span>{order.phone}</span>
                      </address>
                    </div>
                    <div className="track-result__detail">
                      <h3>
                        <Banknote size={16} strokeWidth={1.5} /> Payment & total
                      </h3>
                      <p>Cash on Delivery</p>
                      <p className="track-result__total">{formatPKR(order.total)}</p>
                      <p className="muted">
                        {itemCount} {itemCount === 1 ? 'piece' : 'pieces'} ·{' '}
                        {order.shipping === 0
                          ? 'Complimentary delivery'
                          : `${formatPKR(order.shipping)} delivery`}
                      </p>
                    </div>
                  </div>

                  <ul className="track-items">
                    {order.items.map((item, index) => (
                      <li
                        key={item.id ?? `${item.productId ?? item.productName}-${item.size}-${index}`}
                        className="track-item"
                      >
                        <div className="track-item__media">
                          {item.productImage ? (
                            <img src={item.productImage} alt={item.productName} />
                          ) : (
                            <span aria-hidden="true">
                              <Package size={18} />
                            </span>
                          )}
                        </div>
                        <div className="track-item__info">
                          <strong>{item.productName}</strong>
                          <span>
                            {item.size ? `Size ${item.size} · ` : ''}Qty {item.quantity}
                          </span>
                        </div>
                        <span className="track-item__price">{formatPKR(item.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="track-result__foot">
                    <p>
                      Questions about this delivery? Email{' '}
                      <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> or WhatsApp{' '}
                      <a
                        href={`https://wa.me/${BRAND.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {BRAND.whatsapp}
                      </a>
                      , quoting order {order.orderNumber}.
                    </p>
                    <Link to="/shop" className="text-link">
                      Continue shopping
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
