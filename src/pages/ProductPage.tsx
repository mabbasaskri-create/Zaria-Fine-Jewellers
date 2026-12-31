import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Gem,
  Gift,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { useStore } from '../context/StoreContext';
import type { Product } from '../lib/types';
import { cx, discountPercent, formatPKR, stockLabel } from '../lib/format';
import { RatingStars } from '../components/RatingStars';
import { QuantityStepper } from '../components/QuantityStepper';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { EmptyState } from '../components/EmptyState';

function ProductDetail({ product, related }: { product: Product; related: Product[] }) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const images = product.images.length > 0 ? product.images : ['/images/home/story.jpg'];
  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState(product.sizes[0] ?? '');
  const [quantity, setQuantity] = useState(1);

  const discount = discountPercent(product.price, product.compareAtPrice);
  const stock = stockLabel(product.stock);
  const soldOut = product.stock <= 0;
  const wishlisted = isWishlisted(product.id);
  const saving = product.compareAtPrice ? product.compareAtPrice - product.price : 0;

  const sizeHint =
    product.category === 'Rings'
      ? 'Standard ring sizes. Between sizes? We recommend sizing up.'
      : product.category === 'Bracelets & Bangles' && product.sizes.some((item) => item.includes('.'))
        ? 'Bangle sizes are measured in inches. Need help? Contact our studio.'
        : 'Choose your preferred fit.';

  const handleAdd = () => {
    addToCart(product, {
      quantity,
      size: product.sizes.length > 0 ? size : undefined,
    });
  };

  return (
    <div className="product-page">
      <div className="container">
        <nav className="breadcrumbs breadcrumbs--light" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>
            {product.category}
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <span>{product.name}</span>
        </nav>

        <div className="product-detail">
          <div className="product-gallery">
            <div className="product-gallery__main">
              <img
                src={images[activeImage] ?? images[0]}
                alt={product.name}
                className="product-gallery__image"
              />
              <div className="product-gallery__badges">
                {discount > 0 ? <span className="badge badge--sale">-{discount}%</span> : null}
                {product.isFeatured ? <span className="badge badge--gold">Signature</span> : null}
                {soldOut ? <span className="badge badge--out">Sold out</span> : null}
              </div>
              <button
                type="button"
                className={cx('product-gallery__wish', wishlisted && 'is-active')}
                onClick={() => toggleWishlist(product)}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={wishlisted}
              >
                <Heart size={19} fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            {images.length > 1 ? (
              <div className="product-gallery__thumbs" role="group" aria-label="Product images">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    className={cx('product-gallery__thumb', index === activeImage && 'is-active')}
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show image ${index + 1} of ${images.length}`}
                    aria-pressed={index === activeImage}
                  >
                    <img src={image} alt="" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="product-info">
            <p className="eyebrow">{product.category}</p>
            <h1 className="product-info__title">{product.name}</h1>
            <div className="product-info__rating">
              <RatingStars rating={product.rating} count={product.reviewCount} />
              <span className="product-info__sku">Ref. ZR-{product.slug.slice(0, 10).toUpperCase()}</span>
            </div>

            <div className="product-info__price">
              <span className="price price--xl">{formatPKR(product.price)}</span>
              {discount > 0 && product.compareAtPrice ? (
                <span className="price price--compare price--compare-lg">
                  {formatPKR(product.compareAtPrice)}
                </span>
              ) : null}
              {discount > 0 ? <span className="save-pill">Save {discount}%</span> : null}
            </div>
            {saving > 0 ? (
              <p className="product-info__saving">You save {formatPKR(saving)} on this piece.</p>
            ) : null}

            <p className="product-info__description">{product.description}</p>

            <dl className="product-specs">
              <div>
                <dt>Material</dt>
                <dd>{product.material || '—'}</dd>
              </div>
              <div>
                <dt>Stone</dt>
                <dd>{product.stone || '—'}</dd>
              </div>
            </dl>

            {product.sizes.length > 0 ? (
              <div className="product-info__sizes">
                <div className="product-info__sizes-head">
                  <span className="field__label">Size</span>
                  <span className="product-info__size-hint">{sizeHint}</span>
                </div>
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
              <p className="product-info__onesize">One size · adjustable</p>
            )}

            <div className="product-info__purchase">
              <QuantityStepper
                value={quantity}
                min={1}
                max={Math.max(1, product.stock)}
                onChange={setQuantity}
                size="md"
              />
              <span className={cx('stock-note', `stock-note--${stock.tone}`)}>{stock.label}</span>
            </div>

            <div className="product-info__actions">
              <button
                type="button"
                className="btn btn--dark btn--lg btn--grow"
                onClick={handleAdd}
                disabled={soldOut}
              >
                <ShoppingBag size={18} />
                {soldOut ? 'Sold out' : 'Add to bag'}
              </button>
              <button
                type="button"
                className={cx('btn btn--outline btn--lg product-info__wish', wishlisted && 'is-active')}
                onClick={() => toggleWishlist(product)}
                aria-pressed={wishlisted}
              >
                <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
                {wishlisted ? 'Saved' : 'Save'}
              </button>
            </div>

            <ul className="product-perks">
              <li>
                <Truck size={17} strokeWidth={1.5} />
                <span>Cash on Delivery · Insured delivery across Pakistan</span>
              </li>
              <li>
                <Gift size={17} strokeWidth={1.5} />
                <span>Arrives in a signature ivory keepsake box</span>
              </li>
              <li>
                <ShieldCheck size={17} strokeWidth={1.5} />
                <span>7-day easy returns &amp; lifetime polish care</span>
              </li>
            </ul>

            <div className="product-accordions">
              <details className="accordion" open>
                <summary>
                  Details &amp; dimensions <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <div className="accordion__body">
                  <p>
                    <strong>Material:</strong> {product.material || '—'}
                  </p>
                  <p>
                    <strong>Stone:</strong> {product.stone || '—'}
                  </p>
                  <p>
                    <strong>Sizing:</strong>{' '}
                    {product.sizes.length > 0 ? product.sizes.join(', ') : 'One size, adjustable'}
                  </p>
                  <p>
                    Each piece is finished by hand, so small variations in tone and detail are part of
                    its character.
                  </p>
                </div>
              </details>
              <details className="accordion">
                <summary>
                  Delivery &amp; returns <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <div className="accordion__body">
                  <p>
                    Orders are dispatched from our Karachi atelier within 1–2 working days and arrive in
                    3–5 working days. Insured delivery is complimentary on orders over PKR 15,000;
                    otherwise a flat PKR 350 applies.
                  </p>
                  <p>
                    Pay comfortably on delivery. Unworn pieces can be returned within 7 days in their
                    original packaging — simply contact us to arrange pickup.
                  </p>
                </div>
              </details>
              <details className="accordion">
                <summary>
                  Care &amp; keepsake <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <div className="accordion__body">
                  <p>
                    Keep your piece in its pouch when not worn, away from perfume and lotions. Wipe
                    gently with the soft cloth included, and bring it to the studio for complimentary
                    lifetime polishing.
                  </p>
                </div>
              </details>
            </div>
          </div>
        </div>

        {related.length > 0 ? (
          <section className="section related">
            <Reveal className="section-head">
              <div>
                <p className="eyebrow">Complete the look</p>
                <h2 className="section-title">
                  You may also <em>love</em>
                </h2>
              </div>
              <Link
                to={`/shop?category=${encodeURIComponent(product.category)}`}
                className="text-link"
              >
                More {product.category.toLowerCase()} <ChevronRight size={15} />
              </Link>
            </Reveal>
            <div className="product-grid">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={(index % 4) * 70}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, loading, error, refresh } = useProducts();

  const product = products.find((item) => item.slug === slug);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((item) => item.category === product.category && item.id !== product.id)
      .sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) || b.rating - a.rating,
      )
      .slice(0, 4);
  }, [product, products]);

  if (loading) {
    return (
      <div className="container section">
        <div className="product-detail product-detail--loading" aria-label="Loading product">
          <div className="skeleton product-detail__skeleton-media" />
          <div className="product-detail__skeleton-info">
            <div className="skeleton skeleton-card__line skeleton-card__line--short" />
            <div className="skeleton skeleton-card__line skeleton-card__line--title" />
            <div className="skeleton skeleton-card__line" />
            <div className="skeleton skeleton-card__line" />
            <div className="skeleton skeleton-card__line skeleton-card__line--short" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <div className="error-panel" role="alert">
          <p className="eyebrow">A brief pause</p>
          <h3>We could not load this piece.</h3>
          <p className="muted">{error}</p>
          <button type="button" className="btn btn--dark" onClick={() => void refresh()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container section">
        <EmptyState
          icon={Gem}
          title="This piece has found a new home"
          description="It may be sold out or retired from the collection. Explore other pieces, or contact our studio and we will help you find something just as special."
          actionLabel="Explore the collection"
          actionTo="/shop"
        />
      </div>
    );
  }

  return <ProductDetail key={product.id} product={product} related={related} />;
}
