import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gem,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { CATEGORIES, type Category, type Product } from '../lib/types';
import { cx, discountPercent } from '../lib/format';
import { PageHero } from '../components/PageHero';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { EmptyState } from '../components/EmptyState';

const PAGE_SIZE = 9;

const PRICE_FILTERS = [
  { value: 'all', label: 'All prices' },
  { value: 'under-15000', label: 'Under PKR 15,000' },
  { value: '15000-35000', label: 'PKR 15,000 – 35,000' },
  { value: '35000-100000', label: 'PKR 35,000 – 100,000' },
  { value: 'above-100000', label: 'Over PKR 100,000' },
] as const;

type PriceFilter = (typeof PRICE_FILTERS)[number]['value'];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Curated' },
  { value: 'newest', label: 'New arrivals' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'discount', label: 'Biggest savings' },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]['value'];

function matchesPrice(product: Product, filter: PriceFilter): boolean {
  switch (filter) {
    case 'under-15000':
      return product.price < 15000;
    case '15000-35000':
      return product.price >= 15000 && product.price < 35000;
    case '35000-100000':
      return product.price >= 35000 && product.price < 100000;
    case 'above-100000':
      return product.price >= 100000;
    default:
      return true;
  }
}

function sortProducts(list: Product[], sort: SortOption): Product[] {
  const copy = [...list];
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'rating':
      return copy.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    case 'newest':
      return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    case 'discount':
      return copy.sort(
        (a, b) =>
          discountPercent(b.price, b.compareAtPrice) - discountPercent(a.price, a.compareAtPrice),
      );
    default:
      return copy.sort(
        (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder,
      );
  }
}

export function ShopPage() {
  const { products, loading, error, refresh } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = (searchParams.get('search') ?? '').trim();
  const rawCategory = searchParams.get('category') ?? '';
  const category = (CATEGORIES as readonly string[]).includes(rawCategory)
    ? (rawCategory as Category)
    : '';
  const rawPrice = searchParams.get('price') ?? 'all';
  const priceFilter: PriceFilter = PRICE_FILTERS.some((item) => item.value === rawPrice)
    ? (rawPrice as PriceFilter)
    : 'all';
  const inStockOnly = searchParams.get('stock') === 'in';
  const rawSort = searchParams.get('sort') ?? 'featured';
  const sort: SortOption = SORT_OPTIONS.some((item) => item.value === rawSort)
    ? (rawSort as SortOption)
    : 'featured';
  const rawPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const [searchInput, setSearchInput] = useState(q);

  const setParam = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === '') next.delete(key);
            else next.set(key, value);
          }
          if (resetPage) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const clean = searchInput.trim();
    if (clean === q) return;
    const timer = window.setTimeout(() => {
      setParam({ search: clean || null });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, q, setParam]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const activeFilterCount =
    (q ? 1 : 0) + (category ? 1 : 0) + (priceFilter !== 'all' ? 1 : 0) + (inStockOnly ? 1 : 0);

  const filtered = useMemo(() => {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = products.filter((product) => {
      if (category && product.category !== category) return false;
      if (inStockOnly && product.stock <= 0) return false;
      if (!matchesPrice(product, priceFilter)) return false;
      if (tokens.length > 0) {
        const haystack =
          `${product.name} ${product.category} ${product.description} ${product.material} ${product.stone}`.toLowerCase();
        if (!tokens.every((token) => haystack.includes(token))) return false;
      }
      return true;
    });
    return sortProducts(list, sort);
  }, [products, category, inStockOnly, priceFilter, q, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const clearAll = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const activePriceLabel = PRICE_FILTERS.find((item) => item.value === priceFilter)?.label;

  const filterPanel = (
    <aside id="shop-filters" className={cx('shop__filters', filtersOpen && 'is-open')} aria-label="Product filters">
      <div className="shop__filters-head">
        <h2 className="shop__filters-title">Refine</h2>
        <button
          type="button"
          className="shop__filters-done"
          onClick={() => setFiltersOpen(false)}
        >
          Done
        </button>
      </div>

      <div className="filter-group">
        <h3 className="filter-group__title">Category</h3>
        <div className="filter-options">
          <label className="filter-option">
            <input
              type="radio"
              name="shop-category"
              checked={category === ''}
              onChange={() => setParam({ category: null })}
            />
            <span>All pieces</span>
            <em>{products.length}</em>
          </label>
          {CATEGORIES.map((item) => (
            <label className="filter-option" key={item}>
              <input
                type="radio"
                name="shop-category"
                checked={category === item}
                onChange={() => setParam({ category: item })}
              />
              <span>{item}</span>
              <em>{categoryCounts.get(item) ?? 0}</em>
            </label>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h3 className="filter-group__title">Price</h3>
        <div className="filter-options">
          {PRICE_FILTERS.map((item) => (
            <label className="filter-option filter-option--plain" key={item.value}>
              <input
                type="radio"
                name="shop-price"
                checked={priceFilter === item.value}
                onChange={() => setParam({ price: item.value === 'all' ? null : item.value })}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h3 className="filter-group__title">Availability</h3>
        <label className="filter-toggle">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => setParam({ stock: event.target.checked ? 'in' : null })}
          />
          <span className="filter-toggle__track" aria-hidden="true">
            <span className="filter-toggle__thumb" />
          </span>
          <span>In stock only</span>
        </label>
      </div>

      {activeFilterCount > 0 ? (
        <button type="button" className="shop__clear shop__clear--sidebar" onClick={clearAll}>
          <RotateCcw size={14} /> Clear all filters
        </button>
      ) : null}

      <div className="shop__advice">
        <p className="shop__advice-title">Need help choosing?</p>
        <p>Our stylists can help you find the perfect piece or bridal set.</p>
        <a href="mailto:care@zaria.pk" className="text-link">
          care@zaria.pk
        </a>
      </div>
    </aside>
  );

  return (
    <div className="shop-page">
      <PageHero
        eyebrow="Shop"
        title="The Collection"
        description="Considered pieces for every chapter — crafted in gold, silver and stone, and made to be kept."
        image="/images/categories/necklaces.jpg"
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Shop' }]}
      />

      <section className="section shop">
        <div className="container">
          <div className="shop__toolbar">
            <div className="shop__search">
              <Search size={18} strokeWidth={1.6} aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search necklaces, rings, bridal sets…"
                aria-label="Search products"
                autoComplete="off"
              />
              {searchInput ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput('');
                    setParam({ search: null });
                  }}
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>

            <div className="shop__toolbar-controls">
              <button
                type="button"
                className="shop__filter-toggle"
                aria-expanded={filtersOpen}
                aria-controls="shop-filters"
                onClick={() => setFiltersOpen((value) => !value)}
              >
                <SlidersHorizontal size={16} />
                Filters
                {activeFilterCount > 0 ? (
                  <span className="shop__filter-count">{activeFilterCount}</span>
                ) : null}
              </button>

              <label className="shop__sort">
                <span className="sr-only">Sort products</span>
                <select
                  value={sort}
                  onChange={(event) =>
                    setParam({ sort: event.target.value === 'featured' ? null : event.target.value })
                  }
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </label>
            </div>
          </div>

          <div className="shop__layout">
            {filtersOpen ? (
              <div
                className="shop__filters-overlay"
                aria-hidden="true"
                onClick={() => setFiltersOpen(false)}
              />
            ) : null}
            {filterPanel}

            <div className="shop__results">
              {activeFilterCount > 0 ? (
                <div className="active-filters" aria-label="Active filters">
                  {q ? (
                    <button
                      type="button"
                      className="filter-chip"
                      onClick={() => {
                        setSearchInput('');
                        setParam({ search: null });
                      }}
                    >
                      “{q}” <X size={13} />
                    </button>
                  ) : null}
                  {category ? (
                    <button
                      type="button"
                      className="filter-chip"
                      onClick={() => setParam({ category: null })}
                    >
                      {category} <X size={13} />
                    </button>
                  ) : null}
                  {priceFilter !== 'all' && activePriceLabel ? (
                    <button
                      type="button"
                      className="filter-chip"
                      onClick={() => setParam({ price: null })}
                    >
                      {activePriceLabel} <X size={13} />
                    </button>
                  ) : null}
                  {inStockOnly ? (
                    <button
                      type="button"
                      className="filter-chip"
                      onClick={() => setParam({ stock: null })}
                    >
                      In stock only <X size={13} />
                    </button>
                  ) : null}
                  <button type="button" className="active-filters__clear" onClick={clearAll}>
                    Clear all
                  </button>
                </div>
              ) : null}

              <div className="shop__result-meta">
                {loading ? (
                  <span>Loading the collection…</span>
                ) : (
                  <span>
                    Showing <strong>{rangeStart}–{rangeEnd}</strong> of{' '}
                    <strong>{filtered.length}</strong> {filtered.length === 1 ? 'piece' : 'pieces'}
                  </span>
                )}
              </div>

              {loading ? (
                <div className="product-grid product-grid--shop" aria-label="Loading products">
                  {Array.from({ length: 9 }).map((_, index) => (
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
              ) : products.length === 0 ? (
                <EmptyState
                  icon={Gem}
                  title="The collection is on its way"
                  description="New pieces are being added to the atelier. Please check back shortly."
                />
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No pieces match your filters"
                  description="Try removing a filter or searching for something a little broader, like “gold” or “bridal”."
                >
                  <button type="button" className="btn btn--dark" onClick={clearAll}>
                    <RotateCcw size={15} /> Clear all filters
                  </button>
                </EmptyState>
              ) : (
                <>
                  <div className="product-grid product-grid--shop">
                    {pageItems.map((product, index) => (
                      <Reveal key={product.id} delay={(index % 3) * 60}>
                        <ProductCard product={product} />
                      </Reveal>
                    ))}
                  </div>

                  {totalPages > 1 ? (
                    <nav className="pagination" aria-label="Product pages">
                      <button
                        type="button"
                        className="pagination__arrow"
                        aria-label="Previous page"
                        disabled={currentPage <= 1}
                        onClick={() => setParam({ page: String(currentPage - 1) }, false)}
                      >
                        <ChevronLeft size={17} />
                      </button>
                      {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                        (pageNumber) => (
                          <button
                            key={pageNumber}
                            type="button"
                            className={cx(
                              'pagination__page',
                              pageNumber === currentPage && 'is-active',
                            )}
                            aria-label={`Page ${pageNumber}`}
                            aria-current={pageNumber === currentPage ? 'page' : undefined}
                            onClick={() => setParam({ page: pageNumber === 1 ? null : String(pageNumber) }, false)}
                          >
                            {pageNumber}
                          </button>
                        ),
                      )}
                      <button
                        type="button"
                        className="pagination__arrow"
                        aria-label="Next page"
                        disabled={currentPage >= totalPages}
                        onClick={() => setParam({ page: String(currentPage + 1) }, false)}
                      >
                        <ChevronRight size={17} />
                      </button>
                    </nav>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
