import { Link } from 'react-router-dom';
import { ArrowRight, Home } from 'lucide-react';

export function NotFoundPage() {
  return (
    <section className="not-found">
      <div className="container not-found__inner">
        <p className="eyebrow">Error 404</p>
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1>This page has slipped away.</h1>
        <p className="not-found__text">
          The link may have changed, or the page may have been moved. Let us guide you back to
          something beautiful.
        </p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--dark">
            <Home size={16} /> Return home
          </Link>
          <Link to="/shop" className="btn btn--outline">
            Explore the collection <ArrowRight size={16} />
          </Link>
        </div>
        <nav className="not-found__links" aria-label="Helpful links">
          <Link to="/categories">Shop by category</Link>
          <span aria-hidden="true">·</span>
          <Link to="/track">Track an order</Link>
          <span aria-hidden="true">·</span>
          <Link to="/contact">Contact client care</Link>
        </nav>
      </div>
    </section>
  );
}
