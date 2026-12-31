import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gem, HeartHandshake, Sparkles } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { categoryBlurbs } from '../data/seedProducts';
import { CATEGORIES } from '../lib/types';
import { cx, formatPKR } from '../lib/format';
import { PageHero } from '../components/PageHero';
import { Reveal } from '../components/Reveal';

export function CategoriesPage() {
  const { products } = useProducts();

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; minPrice: number }>();
    for (const product of products) {
      const current = map.get(product.category);
      if (current) {
        current.count += 1;
        current.minPrice = Math.min(current.minPrice, product.price);
      } else {
        map.set(product.category, { count: 1, minPrice: product.price });
      }
    }
    return map;
  }, [products]);

  return (
    <div className="categories-page">
      <PageHero
        eyebrow="Explore"
        title="Curated Categories"
        description="Every Zaria piece is designed to be lived in — from subtle daily gold to ceremonial bridal sets. Find your chapter below."
        image="/images/editorial/bride-closeup.jpg"
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Categories' }]}
      />

      <section className="section categories-list">
        <div className="container">
          <div className="category-rows">
            {CATEGORIES.map((category, index) => {
              const info = categoryBlurbs[category];
              const stat = stats.get(category);
              return (
                <Reveal key={category} delay={60}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(category)}`}
                    className={cx('category-row', index % 2 === 1 && 'category-row--reverse')}
                  >
                    <div className="category-row__media">
                      <img
                        src={info.image}
                        alt={info.title}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="category-row__index" aria-hidden="true">
                        0{index + 1}
                      </span>
                    </div>
                    <div className="category-row__copy">
                      <p className="eyebrow">The {info.title} edit</p>
                      <h2 className="category-row__title">{info.title}</h2>
                      <p className="category-row__text">{info.blurb}</p>
                      {stat ? (
                        <p className="category-row__meta">
                          {stat.count} {stat.count === 1 ? 'piece' : 'pieces'} · From{' '}
                          {formatPKR(stat.minPrice)}
                        </p>
                      ) : null}
                      <span className="btn btn--dark category-row__cta">
                        Explore {info.title} <ArrowRight size={16} />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section categories-help">
        <div className="container">
          <Reveal className="categories-help__panel">
            <div>
              <p className="eyebrow eyebrow--gold">A little guidance</p>
              <h2>Not sure where to begin?</h2>
              <p>
                Whether you are choosing an engagement ring, a gift for a friend or a full bridal
                trousseau, our stylists would love to help you find the piece that feels like you.
              </p>
            </div>
            <div className="categories-help__actions">
              <Link to="/shop" className="btn btn--gold">
                <Gem size={16} /> Browse all pieces
              </Link>
              <Link to="/contact" className="btn btn--outline-light">
                <HeartHandshake size={16} /> Ask a stylist
              </Link>
            </div>
            <Sparkles className="categories-help__ornament" size={90} strokeWidth={0.6} aria-hidden="true" />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
