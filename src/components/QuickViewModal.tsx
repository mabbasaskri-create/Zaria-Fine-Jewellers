import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { cx, discountPercent, formatPKR, stockLabel } from '../lib/format';
import type { Product } from '../lib/types';
import { QuantityStepper } from './QuantityStepper';
import { RatingStars } from './RatingStars';

function QuickViewModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const [size, setSize] = useState(() => product.sizes[0] ?? 'One Size');
  const [quantity, setQuantity] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const stock = stockLabel(product.stock);
  const soldOut = product.stock <= 0;
  const wishlisted = isWishlisted(product.id);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onClose]);

  const handleAdd = () => {
    const added = addToCart(product, { quantity, size: product.sizes.length > 0 ? size : undefined });
    if (added) onClose();
  };

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickview-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal__panel quickview">
        <button
          ref={closeRef}
          type="button"
          className="modal__close"
          aria-label="Close quick view"
          onClick={onClose}
        >
          <X size={20} />
        </button>

        <div className="quickview__media">
          <img src={product.images[0]} alt={product.name} />
          {discount > 0 ? <span className="badge badge--sale quickview__badge">-{discount}%</span> : null}
        </div>

        <div className="quickview__body">
          <p className="eyebrow">{product.category}</p>
          <h2 id="quickview-title" className="quickview__title">
            {product.name}
          </h2>
          <RatingStars rating={product.rating} count={product.reviewCount} />
          <div className="quickview__price">
            <span className="price price--lg">{formatPKR(product.price)}</span>
            {discount > 0 && product.compareAtPrice ? (
              <span className="price price--compare">{formatPKR(product.compareAtPrice)}</span>
            ) : null}
          </div>
          <p className="quickview__description">{product.description}</p>

          {product.sizes.length > 0 ? (
            <div className="field">
              <span className="field__label">Size</span>
              <div className="chips" role="group" aria-label="Select size">
                {product.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={cx('chip chip--select', size === option && 'is-selected')}
                    aria-pressed={size === option}
                    onClick={() => setSize(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="quickview__onesize">One size · adjustable</p>
          )}

          <div className="quickview__purchase">
            <QuantityStepper
              value={quantity}
              min={1}
              max={Math.max(1, product.stock)}
              onChange={setQuantity}
            />
            <span className={cx('stock-note', `stock-note--${stock.tone}`)}>{stock.label}</span>
          </div>

          <div className="quickview__actions">
            <button
              type="button"
              className="btn btn--dark btn--grow"
              onClick={handleAdd}
              disabled={soldOut}
            >
              <ShoppingBag size={17} /> {soldOut ? 'Sold out' : 'Add to bag'}
            </button>
            <button
              type="button"
              className={cx('btn btn--icon', wishlisted && 'is-active')}
              onClick={() => toggleWishlist(product)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-pressed={wishlisted}
            >
              <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="quickview__perks">
            <span>
              <Truck size={15} /> Cash on Delivery
            </span>
            <span>
              <ShieldCheck size={15} /> 7-day easy returns
            </span>
          </div>

          <Link to={`/product/${product.slug}`} className="text-link" onClick={onClose}>
            View full details <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function QuickViewHost() {
  const { quickViewProduct, closeQuickView } = useStore();
  if (!quickViewProduct) return null;
  return createPortal(
    <QuickViewModal key={quickViewProduct.id} product={quickViewProduct} onClose={closeQuickView} />,
    document.body,
  );
}
