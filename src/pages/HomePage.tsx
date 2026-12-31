import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Gem,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { categoryBlurbs } from '../data/seedProducts';
import { CATEGORIES } from '../lib/types';
import { cx, slugify } from '../lib/format';
import { RatingStars } from '../components/RatingStars';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';

const TESTIMONIALS = [
  {
    quote:
      'My Shahi set arrived in the most beautiful box, wrapped like a gift to myself. Every stone caught the light at my nikkah — I have never felt more like a bride.',
    name: 'Mahnoor A.',
    detail: 'Lahore · Shahi Bridal Set',
  },
  {
    quote:
      'I wear my Noor pendant every single day, from office to dinner. It still looks as luminous as the day it arrived. The quality is far beyond the price.',
    name: 'Zoya R.',
    detail: 'Karachi · Noor Crescent Necklace',
  },
  {
    quote:
      'Cash on delivery, a quick WhatsApp reply and the jhumkas were at my door in three days. The pearls are so delicate and the weight is perfect for long wear.',
    name: 'Ayesha K.',
    detail: 'Islamabad · Meher Jhumkas',
  },
];

export function HomePage() {
  const { products, loading, error, refresh } = useProducts();
  const featured = products.filter((product) => product.isFeatured).slice(0, 8);
  const countByCategory = products.reduce<Record<string, number>>((acc, product) => {
    acc[product.category] = (acc[product.category] ?? 0) + 1;
    return acc;
  }, {});
  const averageRating =
    products.length > 0
      ? (products.reduce((sum, product) => sum + product.rating, 0) / products.length).toFixed(1)
      : '4.9';

  return (
    <div className="home">
      <section className="hero">
        <div className="hero__image-wrap" aria-hidden="true">
          <img
            className="hero__image"
            src="/images/home/hero-bride.jpg"
            alt=""
            fetchPriority="high"
          />
        </div>
        <div className="hero__shade" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="eyebrow eyebrow--gold hero__eyebrow">The Bridal Edit · 2026</p>
            <h1 className="hero__title">
              Heirlooms
              <br />
              <em>of light.</em>
            </h1>
            <p className="hero__text">
              Handcrafted jewellery for the moments that become memories — from quiet everyday gold
              to once-in-a-lifetime bridal sets.
            </p>
            <div className="hero__actions">
              <Link to="/shop" className="btn btn--gold">
                Explore the collection <ArrowRight size={16} />
              </Link>
              <Link to="/shop?category=Bridal%20Sets" className="btn btn--outline-light">
                Discover bridal
              </Link>
            </div>
            <div className="hero__proof">
              <RatingStars rating={4.9} />
              <span>Trusted by brides &amp; collectors across Pakistan</span>
            </div>
          </div>

          <Link to="/product/shahi-bridal-set" className="hero__card">
            <span className="hero__card-label">The signature</span>
            <span className="hero__card-name">Shahi Bridal Set</span>
            <span className="hero__card-price">
              PKR 185,000 <s>PKR 215,000</s>
            </span>
            <span className="hero__card-arrow" aria-hidden="true">
              <ArrowUpRight size={18} />
            </span>
          </Link>
        </div>
        <div className="hero__scroll" aria-hidden="true">
          <span>Scroll to discover</span>
          <span className="hero__scroll-line" />
        </div>
      </section>

      <section className="trust-bar" aria-label="Our services">
        <div className="container trust-bar__grid">
          <div className="trust-bar__item">
            <Gem size={22} strokeWidth={1.4} />
            <div>
              <strong>Handcrafted</strong>
              <span>Made by master artisans</span>
            </div>
          </div>
          <div className="trust-bar__item">
            <Truck size={22} strokeWidth={1.4} />
            <div>
              <strong>Insured delivery</strong>
              <span>Complimentary over PKR 15,000</span>
            </div>
          </div>
          <div className="trust-bar__item">
            <Banknote size={22} strokeWidth={1.4} />
            <div>
              <strong>Cash on Delivery</strong>
              <span>Available across Pakistan</span>
            </div>
          </div>
          <div className="trust-bar__item">
            <ShieldCheck size={22} strokeWidth={1.4} />
            <div>
              <strong>7-day returns</strong>
              <span>Plus lifetime polish &amp; care</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section signature">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <p className="eyebrow">Curated for you</p>
              <h2 className="section-title">
                The signature <em>edit</em>
              </h2>
            </div>
            <Link to="/shop" className="text-link">
              Explore all pieces <ArrowRight size={15} />
            </Link>
          </Reveal>

          {loading ? (
            <div className="product-grid" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="skeleton-card">
                  <div className="skeleton skeleton-card__media" />
                  <div className="skeleton skeleton-card__line" />
                  <div className="skeleton skeleton-card__line skeleton-card__line--short" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="error-panel" role="alert">
              <p className="eyebrow">A brief pause</p>
              <h3>We could not load the collection.</h3>
              <p className="muted">{error}</p>
              <button type="button" className="btn btn--dark" onClick={() => void refresh()}>
                Try again
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {featured.map((product, index) => (
                <Reveal key={product.id} delay={(index % 4) * 70}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section categories-preview">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <p className="eyebrow">Find your piece</p>
              <h2 className="section-title">
                Shop by <em>category</em>
              </h2>
            </div>
            <Link to="/categories" className="text-link">
              View all categories <ArrowRight size={15} />
            </Link>
          </Reveal>

          <div className="cat-mosaic">
            {CATEGORIES.map((category, index) => {
              const info = categoryBlurbs[category];
              const count = countByCategory[category] ?? 0;
              return (
                <Reveal
                  key={category}
                  delay={index * 60}
                  className={cx('cat-card-wrap', `cat-card-wrap--${slugify(category)}`)}
                >
                  <Link
                    to={`/shop?category=${encodeURIComponent(category)}`}
                    className={cx('cat-card', `cat-card--${slugify(category)}`)}
                  >
                    <img
                      src={info.image}
                      alt={info.title}
                      loading="lazy"
                      decoding="async"
                      className="cat-card__image"
                    />
                    <span className="cat-card__shade" aria-hidden="true" />
                    <span className="cat-card__frame" aria-hidden="true" />
                    <span className="cat-card__index" aria-hidden="true">
                      0{index + 1}
                    </span>
                    {!loading && count > 0 ? (
                      <span className="cat-card__count">
                        {count} {count === 1 ? 'piece' : 'pieces'}
                      </span>
                    ) : null}
                    <span className="cat-card__content">
                      <span className="cat-card__title">{info.title}</span>
                      <span className="cat-card__blurb">{info.blurb}</span>
                      <span className="cat-card__cta">
                        Explore <ArrowRight size={15} />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section story">
        <div className="container story__grid">
          <Reveal className="story__media">
            <img
              src="/images/home/story.jpg"
              alt="Zaria jewellery presented in ivory keepsake boxes"
              loading="lazy"
              decoding="async"
            />
            <div className="story__seal" aria-hidden="true">
              <span className="story__seal-mark">Z</span>
              <span className="story__seal-text">Karachi Atelier</span>
            </div>
          </Reveal>
          <Reveal className="story__copy" delay={120}>
            <p className="eyebrow">The house of Zaria</p>
            <h2 className="section-title">
              Crafted slowly.
              <br />
              <em>Worn forever.</em>
            </h2>
            <p>
              Zaria was born from a simple belief: jewellery should feel personal. We work with skilled
              artisans across Pakistan to shape pieces that honour old-world craft with a modern,
              effortless hand.
            </p>
            <p>
              Every stone is chosen by eye, every setting finished by hand, and every order leaves our
              Karachi studio in an ivory keepsake box — ready to be worn, gifted and passed down.
            </p>
            <div className="story__stats">
              <div>
                <strong>{products.length || 28}</strong>
                <span>Pieces in the edit</span>
              </div>
              <div>
                <strong>{averageRating}★</strong>
                <span>Average client rating</span>
              </div>
              <div>
                <strong>7 days</strong>
                <span>Easy returns</span>
              </div>
            </div>
            <Link to="/about" className="btn btn--dark">
              Discover our story <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="bridal-feature" aria-labelledby="bridal-feature-title">
        <div className="bridal-feature__shade" aria-hidden="true" />
        <div className="container bridal-feature__inner">
          <Reveal>
            <p className="eyebrow eyebrow--gold">The bridal edit</p>
            <h2 id="bridal-feature-title" className="bridal-feature__title">
              For the day every photograph remembers.
            </h2>
            <p className="bridal-feature__text">
              Regal kundan, polki and gold-tone sets, composed for the modern bride. Explore our
              bridal collection or book a private appointment at the studio with our stylists.
            </p>
            <div className="bridal-feature__actions">
              <Link to="/shop?category=Bridal%20Sets" className="btn btn--gold">
                Discover bridal sets <ArrowRight size={16} />
              </Link>
              <Link to="/contact" className="btn btn--outline-light">
                Book a private appointment
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section testimonials">
        <div className="container">
          <Reveal className="section-head section-head--center">
            <div>
              <p className="eyebrow">Client diaries</p>
              <h2 className="section-title">
                Words that stay <em>with us</em>
              </h2>
            </div>
          </Reveal>
          <div className="testimonial-grid">
            {TESTIMONIALS.map((testimonial, index) => (
              <Reveal key={testimonial.name} delay={index * 80}>
                <figure className="testimonial">
                  <div className="testimonial__stars" aria-label="5 out of 5 stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} size={14} fill="currentColor" strokeWidth={1} />
                    ))}
                  </div>
                  <blockquote>“{testimonial.quote}”</blockquote>
                  <figcaption>
                    <strong>{testimonial.name}</strong>
                    <span>{testimonial.detail}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
