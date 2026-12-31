import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { formatPKR } from '../lib/format';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

const POPULAR = ['Gold necklace', 'Bridal set', 'Diamond ring', 'Jhumkas', 'Pearl'];

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const { products } = useProducts();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return [];
    return products
      .filter((product) =>
        `${product.name} ${product.category} ${product.description} ${product.stone} ${product.material}`
          .toLowerCase()
          .includes(term),
      )
      .slice(0, 6);
  }, [products, query]);

  if (!open) return null;

  const goToResults = (term: string) => {
    const clean = term.trim();
    if (!clean) {
      inputRef.current?.focus();
      return;
    }
    navigate(`/shop?search=${encodeURIComponent(clean)}`);
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    goToResults(query);
  };

  return (
    <div
      className="search-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Search the collection"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="search-overlay__panel">
        <div className="search-overlay__top">
          <p className="eyebrow">Search the collection</p>
          <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        <form className="search-overlay__form" onSubmit={handleSubmit} role="search">
          <Search size={22} strokeWidth={1.5} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try “pearl necklace” or “polki set”"
            aria-label="Search products"
            autoComplete="off"
          />
          <button type="submit" className="search-overlay__submit" aria-label="Search">
            <ArrowRight size={20} />
          </button>
        </form>

        {query.trim().length < 2 ? (
          <div className="search-overlay__popular">
            <span className="search-overlay__label">Popular right now</span>
            <div className="chips">
              {POPULAR.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="chip"
                  onClick={() => goToResults(term)}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : results.length > 0 ? (
          <div className="search-overlay__results">
            {results.map((product) => (
              <Link
                key={product.id}
                to={`/product/${product.slug}`}
                className="search-result"
                onClick={onClose}
              >
                <img src={product.images[0]} alt="" className="search-result__image" />
                <span className="search-result__info">
                  <span className="search-result__category">{product.category}</span>
                  <span className="search-result__name">{product.name}</span>
                </span>
                <span className="search-result__price">{formatPKR(product.price)}</span>
              </Link>
            ))}
            <button type="button" className="text-link search-overlay__all" onClick={() => goToResults(query)}>
              View all results for “{query.trim()}” <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <div className="search-overlay__empty">
            <p>No pieces found for “{query.trim()}”.</p>
            <p className="muted">Try a category like “necklace”, “bridal” or “earrings”.</p>
          </div>
        )}
      </div>
    </div>
  );
}
