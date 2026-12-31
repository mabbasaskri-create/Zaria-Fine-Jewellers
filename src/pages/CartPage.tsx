import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  LockKeyhole,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { useStore } from '../context/StoreContext';
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '../lib/constants';
import { cx, formatPKR, stockLabel } from '../lib/format';
import { PageHero } from '../components/PageHero';
import { EmptyState } from '../components/EmptyState';
import { QuantityStepper } from '../components/QuantityStepper';

export function CartPage() {
  const { loading } = useProducts();
  const {
    cartLines,
    cartCount,
    subtotal,
    shipping,
    total,
    freeShippingRemaining,
    updateQuantity,
    removeFromCart,
  } = useStore();

  const shippingProgress = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100),
  );

  return (
    <div className="cart-page">
      <PageHero
        compact
        eyebrow="Your selection"
        title="Shopping Bag"
        description={
          cartCount > 0
            ? `${cartCount} ${cartCount === 1 ? 'piece' : 'pieces'} reserved in your bag. Complete your order with Cash on Delivery.`
            : 'A considered collection starts with a single piece.'
        }
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Shopping Bag' }]}
      />

      <section className="section">
        <div className="container">
          {loading && cartLines.length === 0 ? (
            <div className="page-loader" role="status">
              <ShoppingBag size={24} strokeWidth={1.4} className="spin" />
              <span>Opening your bag…</span>
            </div>
          ) : cartLines.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="Your bag is empty"
              description="Discover handcrafted necklaces, rings, earrings and bridal sets made to be treasured."
              actionLabel="Explore the collection"
              actionTo="/shop"
            />
          ) : (
            <div className="cart-layout">
              <div className="cart-main">
                <div className="cart-shipping">
                  <div className="cart-shipping__row">
                    <span className="cart-shipping__icon">
                      {freeShippingRemaining === 0 ? (
                        <Check size={17} />
                      ) : (
                        <Truck size={18} strokeWidth={1.5} />
                      )}
                    </span>
                    {freeShippingRemaining === 0 ? (
                      <p>
                        <strong>You have unlocked complimentary insured delivery.</strong> Your pieces
                        will travel with care.
                      </p>
                    ) : (
                      <p>
                        You are <strong>{formatPKR(freeShippingRemaining)}</strong> away from
                        complimentary insured delivery.
                      </p>
                    )}
                  </div>
                  <div className="cart-shipping__bar" aria-hidden="true">
                    <span style={{ width: `${shippingProgress}%` }} />
                  </div>
                </div>

                <div className="cart-list-head">
                  <h2>Your pieces ({cartCount})</h2>
                  <Link to="/shop" className="text-link">
                    Continue shopping <ArrowRight size={14} />
                  </Link>
                </div>

                <ul className="cart-list">
                  {cartLines.map((line) => {
                    const stock = stockLabel(line.product.stock);
                    const lowStock = line.quantity > line.product.stock;
                    return (
                      <li
                        key={`${line.product.id}-${line.size}`}
                        className={cx('cart-item', lowStock && 'cart-item--warning')}
                      >
                        <Link
                          to={`/product/${line.product.slug}`}
                          className="cart-item__media"
                          aria-label={`View ${line.product.name}`}
                        >
                          <img src={line.product.images[0]} alt={line.product.name} />
                        </Link>
                        <div className="cart-item__info">
                          <span className="product-card__category">{line.product.category}</span>
                          <h3 className="cart-item__name">
                            <Link to={`/product/${line.product.slug}`}>{line.product.name}</Link>
                          </h3>
                          <p className="cart-item__meta">
                            {line.product.sizes.length > 0 ? `Size: ${line.size}` : 'One size'} ·{' '}
                            {formatPKR(line.product.price)} each
                          </p>
                          {lowStock ? (
                            <p className="cart-item__warning">
                              Only {line.product.stock} in stock — please reduce the quantity or remove
                              this piece.
                            </p>
                          ) : (
                            <span className={cx('stock-note', `stock-note--${stock.tone}`)}>
                              {stock.label}
                            </span>
                          )}

                          <div className="cart-item__controls">
                            <QuantityStepper
                              value={line.quantity}
                              min={1}
                              max={Math.max(1, line.product.stock)}
                              onChange={(value) =>
                                updateQuantity(line.product.id, line.size, value)
                              }
                              size="sm"
                            />
                            <button
                              type="button"
                              className="cart-item__remove"
                              onClick={() => removeFromCart(line.product.id, line.size)}
                            >
                              <Trash2 size={15} /> Remove
                            </button>
                          </div>
                        </div>
                        <div className="cart-item__total">
                          <span className="price">{formatPKR(line.lineTotal)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <aside className="cart-summary" aria-label="Order summary">
                <h2 className="cart-summary__title">Order summary</h2>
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
                  {shipping > 0 ? (
                    <div className="summary-rows__note">
                      <span>
                        Add {formatPKR(freeShippingRemaining)} more for free delivery, or a flat{' '}
                        {formatPKR(STANDARD_SHIPPING_FEE)} applies.
                      </span>
                    </div>
                  ) : null}
                  <div className="summary-rows__total">
                    <dt>Total</dt>
                    <dd>{formatPKR(total)}</dd>
                  </div>
                </dl>

                <div className="cart-summary__cod">
                  <span className="cart-summary__cod-icon">
                    <ShieldCheck size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <strong>Cash on Delivery</strong>
                    <p>Pay in cash when your order arrives at your door.</p>
                  </div>
                </div>

                <Link to="/checkout" className="btn btn--dark btn--lg cart-summary__checkout">
                  <LockKeyhole size={16} /> Proceed to checkout
                </Link>
                <p className="cart-summary__secure">
                  <ShieldCheck size={14} /> Secure checkout · Insured delivery · 7-day returns
                </p>

                <ul className="cart-summary__perks">
                  <li>Signature ivory keepsake packaging</li>
                  <li>Complimentary lifetime polish at our Karachi studio</li>
                  <li>Order updates by email and WhatsApp</li>
                </ul>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
