import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { useStore } from '../context/StoreContext';
import { cx, discountPercent, formatPKR, stockLabel } from '../lib/format';
import { PageHero } from '../components/PageHero';
import { EmptyState } from '../components/EmptyState';
import { RatingStars } from '../components/RatingStars';
import { Reveal } from '../components/Reveal';

export function WishlistPage() {
  const { loading } = useProducts();
  const { wishlistProducts, wishlistIds, toggleWishlist, moveToBag } = useStore();

  return (
    <div className="wishlist-page">
      <PageHero
        compact
        eyebrow="Saved for later"
        title="Your Wishlist"
        description={
          wishlistProducts.length > 0
            ? `${wishlistProducts.length} ${wishlistProducts.length === 1 ? 'piece' : 'pieces'} saved to your private collection.`
            : 'Keep the pieces that catch your eye in one considered place.'
        }
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Wishlist' }]}
      />

      <section className="section">
        <div className="container">
          {loading && wishlistIds.length > 0 ? (
            <div className="product-grid product-grid--shop" aria-label="Loading wishlist">
              {Array.from({ length: Math.min(3, wishlistIds.length) }).map((_, index) => (
                <div key={index} className="skeleton-card">
                  <div className="skeleton skeleton-card__media" />
                  <div className="skeleton skeleton-card__line" />
                  <div className="skeleton skeleton-card__line skeleton-card__line--short" />
                </div>
              ))}
            </div>
          ) : wishlistProducts.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Your wishlist is waiting"
              description="Tap the heart on any piece to save it here — your favourites will be ready when you are."
              actionLabel="Discover the collection"
              actionTo="/shop"
            />
          ) : (
            <>
              <div className="wishlist__head">
                <p className="muted">
                  Saved pieces are kept on this device. Move them to your bag whenever you are ready.
                </p>
                <Link to="/shop" className="text-link">
                  Continue exploring <ArrowRight size={15} />
                </Link>
              </div>

              <div className="wishlist-grid">
                {wishlistProducts.map((product, index) => {
                  const stock = stockLabel(product.stock);
                  const discount = discountPercent(product.price, product.compareAtPrice);
                  const soldOut = product.stock <= 0;
                  return (
                    <Reveal key={product.id} delay={(index % 3) * 60}>
                      <article className={cx('wish-card', soldOut && 'is-sold-out')}>
                        <div className="wish-card__media">
                          <Link to={`/product/${product.slug}`} aria-label={`View ${product.name}`}>
                            <img src={product.images[0]} alt={product.name} loading="lazy" />
                          </Link>
                          {discount > 0 ? (
                            <span className="badge badge--sale">-{discount}%</span>
                          ) : null}
                          <button
                            type="button"
                            className="wish-card__remove"
                            aria-label={`Remove ${product.name} from wishlist`}
                            onClick={() => toggleWishlist(product)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="wish-card__body">
                          <span className="product-card__category">{product.category}</span>
                          <h2 className="wish-card__title">
                            <Link to={`/product/${product.slug}`}>{product.name}</Link>
                          </h2>
                          <RatingStars rating={product.rating} count={product.reviewCount} compact />
                          <div className="wish-card__price">
                            <span className="price">{formatPKR(product.price)}</span>
                            {discount > 0 && product.compareAtPrice ? (
                              <span className="price price--compare">
                                {formatPKR(product.compareAtPrice)}
                              </span>
                            ) : null}
                          </div>
                          <span className={cx('stock-note', `stock-note--${stock.tone}`)}>
                            {stock.label}
                          </span>
                          <div className="wish-card__actions">
                            <button
                              type="button"
                              className="btn btn--dark btn--sm btn--grow"
                              onClick={() => moveToBag(product)}
                              disabled={soldOut}
                            >
                              <ShoppingBag size={15} /> {soldOut ? 'Sold out' : 'Move to bag'}
                            </button>
                            <Link to={`/product/${product.slug}`} className="btn btn--outline btn--sm">
                              Details
                            </Link>
                          </div>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
