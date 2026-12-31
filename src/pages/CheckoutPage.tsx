import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  ChevronLeft,
  Loader2,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { createOrder } from '../lib/api';
import { PROVINCES } from '../lib/constants';
import { cx, formatPKR, isValidEmail, isValidPhone } from '../lib/format';
import { PageHero } from '../components/PageHero';
import { EmptyState } from '../components/EmptyState';

interface CheckoutForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string;
}

type FormErrors = Partial<Record<keyof CheckoutForm, string>>;

function validateForm(form: CheckoutForm): FormErrors {
  const errors: FormErrors = {};
  if (form.fullName.trim().length < 2) errors.fullName = 'Please enter your full name.';
  if (!isValidEmail(form.email)) errors.email = 'Enter a valid email address.';
  if (!isValidPhone(form.phone)) errors.phone = 'Enter a valid phone number, e.g. 0300 1234567.';
  if (form.address.trim().length < 10) {
    errors.address = 'Please enter your complete street address.';
  }
  if (form.city.trim().length < 2) errors.city = 'Please enter your city.';
  if (!PROVINCES.includes(form.province)) errors.province = 'Please select your province.';
  if (!/^\d{5}$/.test(form.postalCode.trim())) {
    errors.postalCode = 'Enter a 5-digit postal code, e.g. 75500.';
  }
  return errors;
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loading: productsLoading, refresh: refreshProducts } = useProducts();
  const {
    cartItems,
    cartLines,
    cartCount,
    subtotal,
    shipping,
    total,
    freeShippingRemaining,
    clearCart,
  } = useStore();
  const { notify } = useToast();

  const [form, setForm] = useState<CheckoutForm>({
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    address: '',
    city: '',
    province: '',
    postalCode: '',
    notes: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    if (submitError) setSubmitError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`checkout-${firstKey}`)?.focus();
      notify({ message: 'Please check the highlighted details.', variant: 'error' });
      return;
    }
    if (!user) {
      notify({ message: 'Please sign in to place your order.', variant: 'error' });
      return;
    }
    if (cartLines.length === 0) {
      notify({ message: 'Your bag is empty.', variant: 'error' });
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const order = await createOrder(
        {
          customer: {
            fullName: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            province: form.province,
            postalCode: form.postalCode.trim(),
            notes: form.notes.trim(),
          },
          items: cartItems,
        },
        user,
      );
      clearCart();
      navigate(`/order-confirmation/${order.orderNumber}`, { replace: true, state: { order } });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'We could not place your order. Please try again.';
      setSubmitError(message);
      notify({ message, variant: 'error' });
      await refreshProducts();
    } finally {
      setSubmitting(false);
    }
  };

  if (productsLoading && cartLines.length === 0 && cartItems.length > 0) {
    return (
      <div className="page-loader" role="status">
        <Loader2 size={26} className="spin" />
        <span>Preparing checkout…</span>
      </div>
    );
  }

  if (cartLines.length === 0) {
    return (
      <div className="checkout-page">
        <PageHero
          compact
          eyebrow="Secure checkout"
          title="Checkout"
          crumbs={[{ label: 'Home', to: '/' }, { label: 'Checkout' }]}
        />
        <section className="section">
          <div className="container">
            <EmptyState
              icon={ShoppingBag}
              title="Your bag is empty"
              description="Add a piece to your bag before heading to checkout."
              actionLabel="Explore the collection"
              actionTo="/shop"
            />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <PageHero
        compact
        eyebrow="Secure checkout"
        title="Checkout"
        description="Lead time 3–5 working days. Pay comfortably in cash when your order arrives."
        crumbs={[
          { label: 'Home', to: '/' },
          { label: 'Shopping Bag', to: '/cart' },
          { label: 'Checkout' },
        ]}
      />

      <section className="section">
        <div className="container">
          <div className="checkout-layout">
            <form className="checkout-form" onSubmit={handleSubmit} noValidate>
              <Link to="/cart" className="text-link checkout-form__back">
                <ChevronLeft size={15} /> Back to bag
              </Link>

              <div className="checkout-card">
                <div className="checkout-card__head">
                  <span className="checkout-card__icon">
                    <UserRound size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <h2>Contact details</h2>
                    <p>We will send your order confirmation and delivery updates here.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="checkout-fullName">Full name</label>
                    <input
                      id="checkout-fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Ayesha Khan"
                      value={form.fullName}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? 'error-fullName' : undefined}
                      className={cx(errors.fullName && 'is-invalid')}
                    />
                    {errors.fullName ? (
                      <p className="field__error" id="error-fullName">
                        {errors.fullName}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-email">Email address</label>
                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'error-email' : undefined}
                      className={cx(errors.email && 'is-invalid')}
                    />
                    {errors.email ? (
                      <p className="field__error" id="error-email">
                        {errors.email}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-phone">Phone number</label>
                    <input
                      id="checkout-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="0300 1234567"
                      value={form.phone}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'error-phone' : undefined}
                      className={cx(errors.phone && 'is-invalid')}
                    />
                    {errors.phone ? (
                      <p className="field__error" id="error-phone">
                        {errors.phone}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="checkout-card">
                <div className="checkout-card__head">
                  <span className="checkout-card__icon">
                    <MapPin size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <h2>Delivery address</h2>
                    <p>Our insured courier delivers to all major cities and towns across Pakistan.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <div className="field field--full">
                    <label htmlFor="checkout-address">Street address</label>
                    <textarea
                      id="checkout-address"
                      name="address"
                      rows={2}
                      autoComplete="street-address"
                      placeholder="House / flat, street, block, area"
                      value={form.address}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.address)}
                      aria-describedby={errors.address ? 'error-address' : undefined}
                      className={cx(errors.address && 'is-invalid')}
                    />
                    {errors.address ? (
                      <p className="field__error" id="error-address">
                        {errors.address}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-city">City</label>
                    <input
                      id="checkout-city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      placeholder="e.g. Karachi"
                      value={form.city}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={errors.city ? 'error-city' : undefined}
                      className={cx(errors.city && 'is-invalid')}
                    />
                    {errors.city ? (
                      <p className="field__error" id="error-city">
                        {errors.city}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-province">Province</label>
                    <select
                      id="checkout-province"
                      name="province"
                      value={form.province}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.province)}
                      aria-describedby={errors.province ? 'error-province' : undefined}
                      className={cx(errors.province && 'is-invalid')}
                    >
                      <option value="" disabled>
                        Select province
                      </option>
                      {PROVINCES.map((province) => (
                        <option key={province} value={province}>
                          {province}
                        </option>
                      ))}
                    </select>
                    {errors.province ? (
                      <p className="field__error" id="error-province">
                        {errors.province}
                      </p>
                    ) : null}
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-postalCode">Postal code</label>
                    <input
                      id="checkout-postalCode"
                      name="postalCode"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="e.g. 75500"
                      value={form.postalCode}
                      onChange={updateField}
                      aria-invalid={Boolean(errors.postalCode)}
                      aria-describedby={errors.postalCode ? 'error-postalCode' : undefined}
                      className={cx(errors.postalCode && 'is-invalid')}
                    />
                    {errors.postalCode ? (
                      <p className="field__error" id="error-postalCode">
                        {errors.postalCode}
                      </p>
                    ) : null}
                  </div>
                  <div className="field field--full">
                    <label htmlFor="checkout-notes">
                      Order notes <span className="field__optional">(optional)</span>
                    </label>
                    <textarea
                      id="checkout-notes"
                      name="notes"
                      rows={3}
                      placeholder="Gift note, preferred delivery time, or anything we should know"
                      value={form.notes}
                      onChange={updateField}
                    />
                  </div>
                </div>
              </div>

              <div className="checkout-card">
                <div className="checkout-card__head">
                  <span className="checkout-card__icon">
                    <Banknote size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <h2>Payment method</h2>
                    <p>No card details required. Pay in cash when your pieces arrive.</p>
                  </div>
                </div>
                <div className="payment-option is-selected" role="radio" aria-checked="true" tabIndex={0}>
                  <span className="payment-option__radio" aria-hidden="true" />
                  <span className="payment-option__icon">
                    <Banknote size={22} strokeWidth={1.5} />
                  </span>
                  <span className="payment-option__copy">
                    <strong>Cash on Delivery</strong>
                    <span>Pay the full amount to the courier at your doorstep.</span>
                  </span>
                  <span className="payment-option__tag">Recommended</span>
                </div>
              </div>

              {submitError ? (
                <div className="form-alert" role="alert">
                  {submitError}
                </div>
              ) : null}

              <button
                type="submit"
                className="btn btn--dark btn--lg checkout-submit"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" /> Placing your order…
                  </>
                ) : (
                  <>
                    <LockKeyhole size={17} /> Place order · {formatPKR(total)}
                  </>
                )}
              </button>
              <p className="checkout-form__note">
                By placing your order, you agree to pay {formatPKR(total)} in cash on delivery. Our
                client care team may call or WhatsApp to confirm your address.
              </p>
            </form>

            <aside className="checkout-summary" aria-label="Order summary">
              <div className="checkout-summary__head">
                <h2>Your order</h2>
                <Link to="/cart" className="text-link">
                  Edit bag
                </Link>
              </div>
              <ul className="checkout-items">
                {cartLines.map((line) => (
                  <li key={`${line.product.id}-${line.size}`} className="checkout-item">
                    <div className="checkout-item__media">
                      <img src={line.product.images[0]} alt={line.product.name} />
                      <span className="checkout-item__qty">{line.quantity}</span>
                    </div>
                    <div className="checkout-item__info">
                      <strong>{line.product.name}</strong>
                      <span>
                        {line.product.sizes.length > 0 ? `Size ${line.size}` : 'One size'} ·{' '}
                        {line.product.category}
                      </span>
                    </div>
                    <span className="checkout-item__price">{formatPKR(line.lineTotal)}</span>
                  </li>
                ))}
              </ul>

              <dl className="summary-rows">
                <div>
                  <dt>
                    Subtotal <span>({cartCount} {cartCount === 1 ? 'piece' : 'pieces'})</span>
                  </dt>
                  <dd>{formatPKR(subtotal)}</dd>
                </div>
                <div>
                  <dt>Insured delivery</dt>
                  <dd>{shipping === 0 ? 'Complimentary' : formatPKR(shipping)}</dd>
                </div>
                <div className="summary-rows__total">
                  <dt>Total due on delivery</dt>
                  <dd>{formatPKR(total)}</dd>
                </div>
              </dl>

              {freeShippingRemaining > 0 ? (
                <p className="checkout-summary__hint">
                  Add {formatPKR(freeShippingRemaining)} more to unlock complimentary delivery — or a
                  flat PKR 350 applies.
                </p>
              ) : (
                <p className="checkout-summary__hint checkout-summary__hint--ok">
                  <ShieldCheck size={14} /> Complimentary insured delivery unlocked.
                </p>
              )}

              <div className="checkout-summary__trust">
                <span>
                  <ShieldCheck size={15} /> 7-day returns
                </span>
                <span>Signature gift packaging</span>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
