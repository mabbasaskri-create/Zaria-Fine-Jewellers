import { Eye, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../lib/types';
import { cx, discountPercent, formatPKR } from '../lib/format';
import { useStore } from '../context/StoreContext';
import { RatingStars } from './RatingStars';

export function ProductCard({ product }: { product: Product }) {
  const { isWishlisted, toggleWishlist, openQuickView } = useStore();
  const discount = discountPercent(product.price, product.compareAtPrice);
  const wishlisted = isWishlisted(product.id);
  const soldOut = product.stock <= 0;

  return (
    <article className={cx('product-card', soldOut && 'is-sold-out')}>
      <div className="product-card__media">
        <Link
          to={`/product/${product.slug}`}
          className="product-card__image-link"
          aria-label={`View ${product.name}`}
        >
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="product-card__image"
          />
        </Link>

        <div className="product-card__badges">
          {discount > 0 ? <span className="badge badge--sale">-{discount}%</span> : null}
          {product.isFeatured && discount === 0 && !soldOut ? (
            <span className="badge badge--gold">Signature</span>
          ) : null}
          {!soldOut && product.stock <= 5 ? (
            <span className="badge badge--low">Only {product.stock} left</span>
          ) : null}
        </div>

        <button
          type="button"
          className={cx('product-card__wish', wishlisted && 'is-active')}
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={wishlisted}
        >
          <Heart size={18} strokeWidth={1.6} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        {soldOut ? <span className="product-card__soldout">Sold out</span> : null}

        <button
          type="button"
          className="product-card__quick"
          onClick={() => openQuickView(product)}
          aria-label={`Quick view ${product.name}`}
        >
          <Eye size={15} strokeWidth={1.6} /> Quick view
        </button>
      </div>

      <div className="product-card__body">
        <span className="product-card__category">{product.category}</span>
        <h3 className="product-card__name">
          <Link to={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="product-card__rating">
          <RatingStars rating={product.rating} count={product.reviewCount} compact />
        </div>
        <div className="product-card__price">
          <span className="price">{formatPKR(product.price)}</span>
          {discount > 0 && product.compareAtPrice ? (
            <span className="price price--compare">{formatPKR(product.compareAtPrice)}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
