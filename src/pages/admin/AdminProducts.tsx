import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Gem,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { deleteProduct, fetchProducts, importStarterProducts } from '../../lib/api';
import { cx, formatPKR, stockLabel } from '../../lib/format';
import { isSupabaseConfigured } from '../../lib/supabase';
import { CATEGORIES, type Category, type Product } from '../../lib/types';

type VisibilityFilter = 'all' | 'active' | 'hidden';

export function AdminProducts() {
  const { refresh: refreshCatalog } = useProducts();
  const { notify } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [visibility, setVisibility] = useState<VisibilityFilter>('all');
  const [importing, setImporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const dialogRef = useRef<HTMLDivElement>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setProducts(await fetchProducts(true));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'We could not load the catalogue. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!deleteTarget) return;
    dialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        setDeleteTarget(null);
        setDeleteError('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, deleting]);

  const handleImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const count = await importStarterProducts();
      notify({
        message:
          count > 0
            ? `${count} pieces imported into your catalogue.`
            : 'The starter catalogue is already in place.',
        variant: 'success',
      });
      await Promise.all([loadProducts(), refreshCatalog()]);
    } catch (err) {
      notify({
        message:
          err instanceof Error ? err.message : 'The starter catalogue could not be imported.',
        variant: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  const openDelete = (product: Product) => {
    setDeleteError('');
    setDeleteTarget(product);
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError('');
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const target = deleteTarget;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteProduct(target.id);
      setDeleteTarget(null);
      notify({ message: `${target.name} was removed from the catalogue.`, variant: 'success' });
      await Promise.all([loadProducts(), refreshCatalog()]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'We could not delete this product. Please try again.';
      setDeleteError(message);
      notify({ message, variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = products.filter((product) => product.isActive).length;
  const hiddenCount = products.length - activeCount;
  const outOfStockCount = products.filter((product) => product.stock <= 0).length;
  const hasFilters = search.trim() !== '' || category !== 'all' || visibility !== 'all';

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (category !== 'all' && product.category !== category) return false;
      if (visibility === 'active' && !product.isActive) return false;
      if (visibility === 'hidden' && product.isActive) return false;
      if (!query) return true;
      return [product.name, product.slug, product.category, product.material, product.stone].some(
        (value) => value.toLowerCase().includes(query),
      );
    });
  }, [products, search, category, visibility]);

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setVisibility('all');
  };

  const initialLoading = loading && products.length === 0;

  return (
    <div className="admin-page admin-products-page">
      <div className="admin-page__head">
        <div>
          <p className="admin-page__lede">
            Manage every piece in your catalogue — pricing, stock, imagery and visibility.
          </p>
        </div>
        <div className="admin-page__actions">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => void loadProducts()}
            disabled={loading}
          >
            <RefreshCw size={15} className={cx(loading && 'spin')} /> Refresh
          </button>
          <Link to="/admin/products/new" className="btn btn--dark btn--sm">
            <Plus size={16} /> Add product
          </Link>
        </div>
      </div>

      {initialLoading ? (
        <div className="admin-loading" role="status">
          <Loader2 size={22} className="spin" /> Loading the catalogue…
        </div>
      ) : error && products.length === 0 ? (
        <div className="error-panel" role="alert">
          <p className="eyebrow">A brief pause</p>
          <h3>We could not load the catalogue.</h3>
          <p className="muted">{error}</p>
          <button type="button" className="btn btn--dark" onClick={() => void loadProducts()}>
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      ) : (
        <>
          {error ? (
            <div className="form-alert admin-inline-alert" role="alert">
              <span>{error}</span>
              <button type="button" className="text-link" onClick={() => void loadProducts()}>
                Try again
              </button>
            </div>
          ) : null}

          {products.length === 0 ? (
            <section className="admin-onboarding">
              <span className="admin-onboarding__icon" aria-hidden="true">
                <Gem size={24} strokeWidth={1.4} />
              </span>
              <div className="admin-onboarding__copy">
                <p className="eyebrow">Empty catalogue</p>
                <h2>No pieces in your catalogue yet.</h2>
                <p>
                  {isSupabaseConfigured
                    ? 'Import the 28-piece signature collection to launch your storefront instantly, then edit it to make it your own.'
                    : 'Add your first piece to begin building your collection. Uploaded images are stored locally in this browser during the preview.'}
                </p>
              </div>
              <div className="admin-onboarding__actions">
                {isSupabaseConfigured ? (
                  <button
                    type="button"
                    className="btn btn--dark btn--sm"
                    onClick={() => void handleImport()}
                    disabled={importing}
                  >
                    {importing ? (
                      <>
                        <Loader2 size={15} className="spin" /> Importing…
                      </>
                    ) : (
                      <>
                        <Plus size={15} /> Import starter catalogue
                      </>
                    )}
                  </button>
                ) : null}
                <Link to="/admin/products/new" className="btn btn--outline btn--sm">
                  <Plus size={15} /> Add your first product
                </Link>
              </div>
            </section>
          ) : (
            <>
              <div className="admin-toolbar">
                <div className="admin-search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, slug, material or stone"
                    aria-label="Search products"
                  />
                </div>
                <div className="admin-filters">
                  <label className="sr-only" htmlFor="admin-category-filter">
                    Filter by category
                  </label>
                  <select
                    id="admin-category-filter"
                    value={category}
                    onChange={(event) => setCategory(event.target.value as 'all' | Category)}
                  >
                    <option value="all">All categories</option>
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <label className="sr-only" htmlFor="admin-visibility-filter">
                    Filter by visibility
                  </label>
                  <select
                    id="admin-visibility-filter"
                    value={visibility}
                    onChange={(event) => setVisibility(event.target.value as VisibilityFilter)}
                  >
                    <option value="all">All visibility</option>
                    <option value="active">Active on storefront</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
              </div>

              <div className="admin-toolbar__meta">
                <span>
                  Showing <strong>{filtered.length}</strong> of <strong>{products.length}</strong>{' '}
                  {products.length === 1 ? 'product' : 'products'}
                </span>
                <span>
                  {activeCount} active · {hiddenCount} hidden · {outOfStockCount} out of stock
                </span>
              </div>

              {filtered.length === 0 ? (
                <div className="admin-empty">
                  <span className="admin-empty__icon" aria-hidden="true">
                    <Search size={22} strokeWidth={1.4} />
                  </span>
                  <h3>No products match your filters</h3>
                  <p>Try a different search term, or clear the filters to see the full catalogue.</p>
                  <button type="button" className="btn btn--outline btn--sm" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="admin-card admin-card--table">
                  <div className="admin-table-wrap">
                    <table className="admin-table admin-table--products">
                      <thead>
                        <tr>
                          <th scope="col">Product</th>
                          <th scope="col">Category</th>
                          <th scope="col">Price</th>
                          <th scope="col">Stock</th>
                          <th scope="col">Status</th>
                          <th scope="col" className="admin-table__actions-head">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((product) => {
                          const stock = stockLabel(product.stock);
                          return (
                            <tr key={product.id}>
                              <td>
                                <div className="admin-product-cell">
                                  <div className="admin-product-cell__media">
                                    {product.images[0] ? (
                                      <img src={product.images[0]} alt="" loading="lazy" />
                                    ) : (
                                      <span aria-hidden="true">
                                        <Gem size={18} />
                                      </span>
                                    )}
                                  </div>
                                  <div className="admin-product-cell__info">
                                    <strong>
                                      {product.name}
                                      {product.isFeatured ? (
                                        <span className="admin-featured-star" title="Featured">
                                          <Star size={12} fill="currentColor" aria-hidden="true" />
                                          <span className="sr-only">Featured</span>
                                        </span>
                                      ) : null}
                                    </strong>
                                    <span>/{product.slug}</span>
                                  </div>
                                </div>
                              </td>
                              <td>{product.category}</td>
                              <td>
                                <span className="admin-price">
                                  <strong>{formatPKR(product.price)}</strong>
                                  {product.compareAtPrice &&
                                  product.compareAtPrice > product.price ? (
                                    <s>{formatPKR(product.compareAtPrice)}</s>
                                  ) : null}
                                </span>
                              </td>
                              <td>
                                <span className={cx('admin-stock', `admin-stock--${stock.tone}`)}>
                                  {product.stock <= 0
                                    ? 'Out of stock'
                                    : `${product.stock} in stock`}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={cx(
                                    'admin-pill',
                                    product.isActive ? 'admin-pill--active' : 'admin-pill--hidden',
                                  )}
                                >
                                  {product.isActive ? 'Active' : 'Hidden'}
                                </span>
                              </td>
                              <td>
                                <div className="admin-row-actions">
                                  {product.isActive ? (
                                    <Link
                                      to={`/product/${product.slug}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="admin-icon-link"
                                      aria-label={`View ${product.name} on the storefront`}
                                      title="View on storefront"
                                    >
                                      <ExternalLink size={16} />
                                    </Link>
                                  ) : null}
                                  <Link
                                    to={`/admin/products/${product.id}/edit`}
                                    className="admin-icon-link"
                                    aria-label={`Edit ${product.name}`}
                                    title="Edit product"
                                  >
                                    <Pencil size={16} />
                                  </Link>
                                  <button
                                    type="button"
                                    className="admin-icon-link admin-icon-link--danger"
                                    onClick={() => openDelete(product)}
                                    aria-label={`Delete ${product.name}`}
                                    title="Delete product"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {hasFilters && filtered.length > 0 ? (
                <p className="admin-filter-note">
                  Filters are active.{' '}
                  <button type="button" className="text-link" onClick={clearFilters}>
                    Clear filters
                  </button>
                </p>
              ) : null}
            </>
          )}
        </>
      )}

      {deleteTarget ? (
        <div
          className="admin-modal"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDelete();
          }}
        >
          <div
            className="admin-modal__dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            aria-describedby="delete-product-desc"
            tabIndex={-1}
            ref={dialogRef}
          >
            <div className="admin-modal__head">
              <span className="admin-modal__icon admin-modal__icon--danger" aria-hidden="true">
                <Trash2 size={20} strokeWidth={1.5} />
              </span>
              <button
                type="button"
                className="admin-modal__close"
                onClick={closeDelete}
                aria-label="Close dialog"
                disabled={deleting}
              >
                <X size={18} />
              </button>
            </div>
            <h2 id="delete-product-title">Delete “{deleteTarget.name}”?</h2>
            <p id="delete-product-desc">
              This will remove the piece from your catalogue and storefront. Past orders keep their
              own record of the item. This action cannot be undone.
            </p>
            <div className="admin-modal__product">
              <div className="admin-modal__product-media">
                {deleteTarget.images[0] ? (
                  <img src={deleteTarget.images[0]} alt="" />
                ) : (
                  <Gem size={18} aria-hidden="true" />
                )}
              </div>
              <div>
                <strong>{deleteTarget.name}</strong>
                <span>
                  {deleteTarget.category} · {formatPKR(deleteTarget.price)}
                </span>
              </div>
            </div>
            {deleteError ? (
              <div className="form-alert" role="alert">
                {deleteError}
              </div>
            ) : null}
            <div className="admin-modal__actions">
              <button
                type="button"
                className="btn btn--outline"
                onClick={closeDelete}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => void confirmDelete()}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="spin" /> Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 size={16} /> Delete product
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
