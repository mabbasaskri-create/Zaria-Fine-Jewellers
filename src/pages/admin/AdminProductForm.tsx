import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ExternalLink,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import {
  createProduct,
  fetchProducts,
  updateProduct,
  uploadProductImage,
} from '../../lib/api';
import { cx, slugify } from '../../lib/format';
import {
  CATEGORIES,
  type Category,
  type Product,
  type ProductInput,
} from '../../lib/types';

const MAX_IMAGES = 6;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface ProductFormState {
  name: string;
  slug: string;
  category: Category | '';
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  material: string;
  stone: string;
  sizesText: string;
  images: string[];
  rating: string;
  reviewCount: string;
  isFeatured: boolean;
  isActive: boolean;
}

type ProductFormErrors = Partial<Record<keyof ProductFormState, string>>;

function createEmptyForm(): ProductFormState {
  return {
    name: '',
    slug: '',
    category: '',
    description: '',
    price: '',
    compareAtPrice: '',
    stock: '',
    material: '',
    stone: '',
    sizesText: '',
    images: [],
    rating: '4.8',
    reviewCount: '0',
    isFeatured: false,
    isActive: true,
  };
}

function productToForm(product: Product): ProductFormState {
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    description: product.description,
    price: String(product.price),
    compareAtPrice:
      product.compareAtPrice === null || product.compareAtPrice === undefined
        ? ''
        : String(product.compareAtPrice),
    stock: String(product.stock),
    material: product.material,
    stone: product.stone,
    sizesText: product.sizes.join(', '),
    images: [...product.images],
    rating: String(product.rating),
    reviewCount: String(product.reviewCount),
    isFeatured: product.isFeatured,
    isActive: product.isActive,
  };
}

function validateForm(form: ProductFormState): ProductFormErrors {
  const errors: ProductFormErrors = {};

  if (form.name.trim().length < 2) {
    errors.name = 'Enter a product name (at least 2 characters).';
  }

  const slug = form.slug.trim();
  if (!slug) {
    errors.slug = 'A URL slug is required.';
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.slug = 'Use lowercase letters, numbers and single hyphens only.';
  }

  if (!form.category || !CATEGORIES.includes(form.category as Category)) {
    errors.category = 'Please choose a category.';
  }

  if (form.description.trim().length < 20) {
    errors.description = 'Write at least 20 characters describing the piece.';
  }

  const price = Number(form.price);
  if (form.price.trim() === '' || !Number.isFinite(price) || price <= 0) {
    errors.price = 'Enter a selling price greater than 0.';
  } else if (!Number.isInteger(price)) {
    errors.price = 'Use a whole rupee amount, without decimals.';
  }

  const compareRaw = form.compareAtPrice.trim();
  if (compareRaw !== '') {
    const compare = Number(compareRaw);
    if (!Number.isFinite(compare) || compare <= 0) {
      errors.compareAtPrice = 'Enter a valid compare-at price, or leave this blank.';
    } else if (!Number.isInteger(compare)) {
      errors.compareAtPrice = 'Use a whole rupee amount, or leave this blank.';
    } else if (Number.isFinite(price) && compare <= price) {
      errors.compareAtPrice = 'Compare-at price must be higher than the selling price.';
    }
  }

  const stock = Number(form.stock);
  if (form.stock.trim() === '' || !Number.isInteger(stock) || stock < 0) {
    errors.stock = 'Enter stock as a whole number, 0 or more.';
  }

  if (form.material.trim().length < 2) {
    errors.material = 'Enter the main material, e.g. 22K gold-plated brass.';
  }

  const rating = Number(form.rating);
  if (form.rating.trim() === '' || !Number.isFinite(rating) || rating < 0 || rating > 5) {
    errors.rating = 'Rating must be between 0 and 5.';
  }

  const reviewCount = Number(form.reviewCount);
  if (
    form.reviewCount.trim() === '' ||
    !Number.isInteger(reviewCount) ||
    reviewCount < 0
  ) {
    errors.reviewCount = 'Enter a whole review count, 0 or more.';
  }

  if (form.images.length === 0) {
    errors.images = 'Add at least one product image.';
  } else if (form.images.length > MAX_IMAGES) {
    errors.images = `You can keep up to ${MAX_IMAGES} images per product.`;
  }

  return errors;
}

export function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { refresh: refreshCatalog } = useProducts();
  const { notify } = useToast();

  const [form, setForm] = useState<ProductFormState>(createEmptyForm);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    if (!id) {
      setForm(createEmptyForm());
      setProduct(null);
      setLoading(false);
      setLoadError('');
      setNotFound(false);
      setErrors({});
      setSubmitError('');
      setSlugTouched(false);
      setImageUrl('');
      return;
    }
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    fetchProducts(true)
      .then((list) => {
        if (!active) return;
        const found = list.find((item) => item.id === id) ?? null;
        if (!found) {
          setProduct(null);
          setNotFound(true);
        } else {
          setProduct(found);
          setForm(productToForm(found));
          setErrors({});
          setSubmitError('');
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'We could not load this product. Please try again.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  function updateField<K extends keyof ProductFormState>(field: K, value: ProductFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  const handleNameChange = (value: string) => {
    const autoSlug = !editing && !slugTouched;
    setForm((current) => ({
      ...current,
      name: value,
      slug: autoSlug ? slugify(value) : current.slug,
    }));
    setErrors((current) => {
      const next = { ...current, name: undefined };
      if (autoSlug) next.slug = undefined;
      return next;
    });
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    updateField('slug', value);
  };

  const generateSlug = () => {
    setSlugTouched(true);
    updateField('slug', slugify(form.name));
  };

  const addImages = (urls: string[]) => {
    if (urls.length === 0) return;
    setForm((current) => ({
      ...current,
      images: [...current.images, ...urls].slice(0, MAX_IMAGES),
    }));
    setErrors((current) => ({ ...current, images: undefined }));
  };

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0 || uploading) return;

    if (form.images.length >= MAX_IMAGES) {
      setErrors((current) => ({
        ...current,
        images: `You can add up to ${MAX_IMAGES} images per product.`,
      }));
      return;
    }

    const room = MAX_IMAGES - form.images.length;
    const selected = files.slice(0, room);
    if (files.length > room) {
      notify({
        message: `You can add up to ${MAX_IMAGES} images per product — keeping the first ${room}.`,
        variant: 'info',
      });
    }

    setUploading(true);
    const added: string[] = [];
    let failed = 0;
    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        failed += 1;
        continue;
      }
      try {
        added.push(await uploadProductImage(file));
      } catch {
        failed += 1;
      }
    }
    setUploading(false);

    if (added.length > 0) {
      addImages(added);
      notify({
        message: `${added.length} ${added.length === 1 ? 'image' : 'images'} added.`,
        variant: 'success',
      });
    }
    if (failed > 0) {
      setErrors((current) => ({
        ...current,
        images: `${failed} ${failed === 1 ? 'file was' : 'files were'} not added. Use JPG, PNG or WebP images only.`,
      }));
      notify({
        message: `${failed} ${failed === 1 ? 'image' : 'images'} could not be uploaded.`,
        variant: 'error',
      });
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) {
      setErrors((current) => ({ ...current, images: 'Paste an image URL first.' }));
      return;
    }
    if (!/^(https?:\/\/|\/)/i.test(url)) {
      setErrors((current) => ({
        ...current,
        images: 'Image URLs must start with https:// or /.',
      }));
      return;
    }
    if (form.images.length >= MAX_IMAGES) {
      setErrors((current) => ({
        ...current,
        images: `You can add up to ${MAX_IMAGES} images per product.`,
      }));
      return;
    }
    if (form.images.includes(url)) {
      setErrors((current) => ({ ...current, images: 'That image has already been added.' }));
      return;
    }
    addImages([url]);
    setImageUrl('');
  };

  const removeImage = (index: number) => {
    setForm((current) => ({
      ...current,
      images: current.images.filter((_, imageIndex) => imageIndex !== index),
    }));
    setErrors((current) => ({ ...current, images: undefined }));
  };

  const makeCover = (index: number) => {
    if (index <= 0) return;
    setForm((current) => {
      const next = [...current.images];
      const [selected] = next.splice(index, 1);
      next.unshift(selected);
      return { ...current, images: next };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || uploading) return;
    const nextErrors = validateForm(form);
    const errorKeys = Object.keys(nextErrors) as Array<keyof ProductFormState>;
    if (errorKeys.length > 0) {
      setErrors(nextErrors);
      setSubmitError('Please review the highlighted fields before saving.');
      const firstKey = errorKeys[0];
      const fieldId = firstKey === 'images' ? 'product-images-section' : `product-${firstKey}`;
      const target = document.getElementById(fieldId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        (target as HTMLElement).focus({ preventScroll: true });
      }
      return;
    }

    setSubmitError('');
    const sizes = Array.from(
      new Set(
        form.sizesText
          .split(',')
          .map((size) => size.trim())
          .filter(Boolean),
      ),
    );
    const input: ProductInput = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      category: form.category as Category,
      description: form.description.trim(),
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice.trim() === '' ? null : Number(form.compareAtPrice),
      images: [...form.images],
      sizes,
      stock: Number(form.stock),
      material: form.material.trim(),
      stone: form.stone.trim(),
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      rating: Number(form.rating),
      reviewCount: Number(form.reviewCount),
    };

    setSaving(true);
    try {
      if (editing && id) {
        await updateProduct(id, input);
        notify({ message: `${input.name} has been updated.`, variant: 'success' });
      } else {
        await createProduct(input);
        notify({ message: `${input.name} has been added to the catalogue.`, variant: 'success' });
      }
      void refreshCatalog();
      navigate('/admin/products', { replace: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'We could not save this product. Please try again.';
      setSubmitError(message);
      notify({ message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-loading" role="status">
          <Loader2 size={22} className="spin" /> Loading product…
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="admin-page">
        <div className="error-panel" role="alert">
          <p className="eyebrow">A brief pause</p>
          <h3>We could not load this product.</h3>
          <p className="muted">{loadError}</p>
          <div className="error-panel__actions">
            <button
              type="button"
              className="btn btn--dark"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              <RefreshCw size={15} /> Try again
            </button>
            <Link to="/admin/products" className="btn btn--outline">
              Back to products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (editing && notFound) {
    return (
      <div className="admin-page">
        <div className="admin-notfound">
          <span className="admin-notfound__icon" aria-hidden="true">
            <Package size={26} strokeWidth={1.4} />
          </span>
          <p className="eyebrow">Not found</p>
          <h2>This piece could not be found.</h2>
          <p>It may have been deleted, or the link may be incorrect.</p>
          <div className="admin-notfound__actions">
            <Link to="/admin/products" className="btn btn--dark">
              <ChevronLeft size={16} /> Back to products
            </Link>
            <Link to="/admin/products/new" className="btn btn--outline">
              <Plus size={16} /> Add a new product
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canUploadMore = form.images.length < MAX_IMAGES;

  return (
    <div className="admin-page admin-product-form-page">
      <div className="admin-page__head">
        <div>
          <Link to="/admin/products" className="text-link admin-back-link">
            <ChevronLeft size={15} /> Back to products
          </Link>
          <p className="admin-page__lede">
            {editing
              ? `Update the details, pricing and imagery for ${product?.name ?? 'this piece'}.`
              : 'Add a new piece to your catalogue. Fields marked with an asterisk are required.'}
          </p>
        </div>
        <div className="admin-page__actions">
          {editing && product && form.isActive ? (
            <Link
              to={`/product/${product.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn--outline btn--sm"
            >
              <ExternalLink size={15} /> View on storefront
            </Link>
          ) : null}
          {editing && product && !form.isActive ? (
            <span className="admin-pill admin-pill--hidden">Hidden from storefront</span>
          ) : null}
        </div>
      </div>

      {submitError ? (
        <div className="form-alert" role="alert">
          {submitError}
        </div>
      ) : null}

      <form className="product-admin-form" onSubmit={handleSubmit} noValidate>
        <div className="product-admin-form__layout">
          <div className="product-admin-form__main">
            <section className="admin-card">
              <div className="admin-card__head">
                <div>
                  <p className="eyebrow">The essentials</p>
                  <h2>Product details</h2>
                </div>
              </div>
              <div className="form-grid">
                <div className="field field--full">
                  <label htmlFor="product-name">Product name *</label>
                  <input
                    id="product-name"
                    name="name"
                    type="text"
                    placeholder="e.g. Noor Crescent Necklace"
                    value={form.name}
                    onChange={(event) => handleNameChange(event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'product-error-name' : undefined}
                    className={cx(errors.name && 'is-invalid')}
                  />
                  {errors.name ? (
                    <p className="field__error" id="product-error-name">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div className="field field--full">
                  <label htmlFor="product-slug">URL slug *</label>
                  <div className="input-with-addon">
                    <span className="input-with-addon__prefix">/product/</span>
                    <input
                      id="product-slug"
                      name="slug"
                      type="text"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="noor-crescent-necklace"
                      value={form.slug}
                      onChange={(event) => handleSlugChange(event.target.value)}
                      aria-invalid={Boolean(errors.slug)}
                      aria-describedby={errors.slug ? 'product-error-slug' : 'product-slug-hint'}
                      className={cx(errors.slug && 'is-invalid')}
                    />
                    <button
                      type="button"
                      className="input-with-addon__btn"
                      onClick={generateSlug}
                    >
                      Generate
                    </button>
                  </div>
                  {errors.slug ? (
                    <p className="field__error" id="product-error-slug">
                      {errors.slug}
                    </p>
                  ) : (
                    <p className="field__hint" id="product-slug-hint">
                      {editing
                        ? 'Changing the slug changes the product URL. Keep it unique and lowercase.'
                        : 'Generated from the name — you can edit it. Lowercase letters, numbers and hyphens only.'}
                    </p>
                  )}
                </div>

                <div className="field field--full">
                  <label htmlFor="product-category">Category *</label>
                  <select
                    id="product-category"
                    name="category"
                    value={form.category}
                    onChange={(event) =>
                      updateField('category', event.target.value as Category | '')
                    }
                    aria-invalid={Boolean(errors.category)}
                    aria-describedby={errors.category ? 'product-error-category' : undefined}
                    className={cx(errors.category && 'is-invalid')}
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  {errors.category ? (
                    <p className="field__error" id="product-error-category">
                      {errors.category}
                    </p>
                  ) : null}
                </div>

                <div className="field field--full">
                  <label htmlFor="product-description">Description *</label>
                  <textarea
                    id="product-description"
                    name="description"
                    rows={6}
                    maxLength={2000}
                    placeholder="Describe the design, the occasion it suits, and how it feels to wear…"
                    value={form.description}
                    onChange={(event) => updateField('description', event.target.value)}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={
                      errors.description ? 'product-error-description' : 'product-description-hint'
                    }
                    className={cx(errors.description && 'is-invalid')}
                  />
                  {errors.description ? (
                    <p className="field__error" id="product-error-description">
                      {errors.description}
                    </p>
                  ) : (
                    <p className="field__hint" id="product-description-hint">
                      {form.description.length}/2000 characters · Shown on the product page and quick
                      view.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="admin-card">
              <div className="admin-card__head">
                <div>
                  <p className="eyebrow">Price &amp; specifications</p>
                  <h2>Pricing, stock and materials</h2>
                </div>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="product-price">Selling price (PKR) *</label>
                  <div className="input-with-prefix">
                    <span>PKR</span>
                    <input
                      id="product-price"
                      name="price"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      placeholder="e.g. 24500"
                      value={form.price}
                      onChange={(event) => updateField('price', event.target.value)}
                      aria-invalid={Boolean(errors.price)}
                      aria-describedby={errors.price ? 'product-error-price' : undefined}
                      className={cx(errors.price && 'is-invalid')}
                    />
                  </div>
                  {errors.price ? (
                    <p className="field__error" id="product-error-price">
                      {errors.price}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor="product-compareAtPrice">
                    Compare-at price (PKR){' '}
                    <span className="field__optional">(optional)</span>
                  </label>
                  <div className="input-with-prefix">
                    <span>PKR</span>
                    <input
                      id="product-compareAtPrice"
                      name="compareAtPrice"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      placeholder="Original price, if on sale"
                      value={form.compareAtPrice}
                      onChange={(event) => updateField('compareAtPrice', event.target.value)}
                      aria-invalid={Boolean(errors.compareAtPrice)}
                      aria-describedby={
                        errors.compareAtPrice ? 'product-error-compareAtPrice' : undefined
                      }
                      className={cx(errors.compareAtPrice && 'is-invalid')}
                    />
                  </div>
                  {errors.compareAtPrice ? (
                    <p className="field__error" id="product-error-compareAtPrice">
                      {errors.compareAtPrice}
                    </p>
                  ) : (
                    <p className="field__hint">
                      Shown struck through to highlight a saving. Leave blank if not on sale.
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="product-stock">Stock quantity *</label>
                  <input
                    id="product-stock"
                    name="stock"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    placeholder="e.g. 8"
                    value={form.stock}
                    onChange={(event) => updateField('stock', event.target.value)}
                    aria-invalid={Boolean(errors.stock)}
                    aria-describedby={errors.stock ? 'product-error-stock' : 'product-stock-hint'}
                    className={cx(errors.stock && 'is-invalid')}
                  />
                  {errors.stock ? (
                    <p className="field__error" id="product-error-stock">
                      {errors.stock}
                    </p>
                  ) : (
                    <p className="field__hint" id="product-stock-hint">
                      Set to 0 to show the piece as sold out.
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="product-sizesText">
                    Sizes <span className="field__optional">(optional)</span>
                  </label>
                  <input
                    id="product-sizesText"
                    name="sizesText"
                    type="text"
                    placeholder="e.g. 6, 7, 8, 9"
                    value={form.sizesText}
                    onChange={(event) => updateField('sizesText', event.target.value)}
                    aria-describedby="product-sizesText-hint"
                  />
                  <p className="field__hint" id="product-sizesText-hint">
                    Separate sizes with commas. Leave blank for one-size pieces.
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="product-material">Material *</label>
                  <input
                    id="product-material"
                    name="material"
                    type="text"
                    placeholder="e.g. 22K gold-plated brass"
                    value={form.material}
                    onChange={(event) => updateField('material', event.target.value)}
                    aria-invalid={Boolean(errors.material)}
                    aria-describedby={errors.material ? 'product-error-material' : undefined}
                    className={cx(errors.material && 'is-invalid')}
                  />
                  {errors.material ? (
                    <p className="field__error" id="product-error-material">
                      {errors.material}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor="product-stone">
                    Stone or finish <span className="field__optional">(optional)</span>
                  </label>
                  <input
                    id="product-stone"
                    name="stone"
                    type="text"
                    placeholder="e.g. Freshwater pearls, kundan"
                    value={form.stone}
                    onChange={(event) => updateField('stone', event.target.value)}
                  />
                </div>
              </div>
            </section>

            <section
              className="admin-card"
              id="product-images-section"
              tabIndex={-1}
              aria-labelledby="product-images-title"
            >
              <div className="admin-card__head">
                <div>
                  <p className="eyebrow">Imagery</p>
                  <h2 id="product-images-title">Product images *</h2>
                  <p className="admin-card__desc">
                    Upload photographs or paste image URLs. The first image is the cover shown on
                    product cards. Images are optimised automatically.
                  </p>
                </div>
              </div>

              <div className="image-upload-row">
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || !canUploadMore}
                >
                  {uploading ? (
                    <>
                      <Loader2 size={16} className="spin" /> Uploading…
                    </>
                  ) : (
                    <>
                      <Upload size={16} /> Upload images
                    </>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  id="product-image-files"
                  type="file"
                  accept="image/*"
                  multiple
                  tabIndex={-1}
                  className="sr-only"
                  onChange={(event) => void handleFiles(event)}
                />
                <span className="image-upload-row__hint">
                  JPG, PNG or WebP · {form.images.length} of {MAX_IMAGES} images
                </span>
              </div>

              <div className="field image-url-field">
                <label htmlFor="product-image-url">
                  Or paste an image URL <span className="field__optional">(optional)</span>
                </label>
                <div className="image-url-row">
                  <input
                    id="product-image-url"
                    type="url"
                    placeholder="https://… or /images/products/…"
                    value={imageUrl}
                    onChange={(event) => {
                      setImageUrl(event.target.value);
                      setErrors((current) => ({ ...current, images: undefined }));
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={handleAddImageUrl}
                    disabled={uploading || !canUploadMore}
                  >
                    <Plus size={15} /> Add URL
                  </button>
                </div>
              </div>

              {errors.images ? (
                <p className="field__error" role="alert">
                  {errors.images}
                </p>
              ) : null}

              {form.images.length === 0 ? (
                <div className="image-manager-empty">
                  <span aria-hidden="true">
                    <Upload size={22} strokeWidth={1.4} />
                  </span>
                  <p>
                    No images added yet. Upload a photograph or paste a URL to get started — the
                    first image becomes the cover.
                  </p>
                </div>
              ) : (
                <ul className="image-manager" aria-label="Product images">
                  {form.images.map((url, index) => (
                    <li key={`${url.slice(0, 60)}-${index}`} className="image-manager__item">
                      <img src={url} alt={`Product image ${index + 1}`} loading="lazy" />
                      {index === 0 ? (
                        <span className="image-manager__badge">Cover</span>
                      ) : (
                        <button
                          type="button"
                          className="image-manager__cover-btn"
                          onClick={() => makeCover(index)}
                          disabled={saving}
                        >
                          Make cover
                        </button>
                      )}
                      <button
                        type="button"
                        className="image-manager__remove"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove image ${index + 1}`}
                        title="Remove image"
                        disabled={saving}
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="product-admin-form__side">
            <section className="admin-card">
              <div className="admin-card__head">
                <div>
                  <p className="eyebrow">Storefront settings</p>
                  <h2>Visibility &amp; reviews</h2>
                </div>
              </div>

              <div className="switch-list">
                <label className="switch-row">
                  <span className="switch-row__copy">
                    <strong>Visible on storefront</strong>
                    <small>
                      Hidden pieces stay in the admin but cannot be browsed or purchased.
                    </small>
                  </span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={form.isActive}
                      onChange={(event) => updateField('isActive', event.target.checked)}
                    />
                    <span className="switch__track" aria-hidden="true">
                      <span className="switch__thumb" />
                    </span>
                  </span>
                </label>
                <label className="switch-row">
                  <span className="switch-row__copy">
                    <strong>Feature as a signature piece</strong>
                    <small>Signature pieces appear in the homepage edit and carry a gold badge.</small>
                  </span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={form.isFeatured}
                      onChange={(event) => updateField('isFeatured', event.target.checked)}
                    />
                    <span className="switch__track" aria-hidden="true">
                      <span className="switch__thumb" />
                    </span>
                  </span>
                </label>
              </div>

              <div className="form-grid product-admin-form__reviews">
                <div className="field">
                  <label htmlFor="product-rating">Average rating</label>
                  <input
                    id="product-rating"
                    name="rating"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={5}
                    step={0.1}
                    value={form.rating}
                    onChange={(event) => updateField('rating', event.target.value)}
                    aria-invalid={Boolean(errors.rating)}
                    aria-describedby={errors.rating ? 'product-error-rating' : 'product-rating-hint'}
                    className={cx(errors.rating && 'is-invalid')}
                  />
                  {errors.rating ? (
                    <p className="field__error" id="product-error-rating">
                      {errors.rating}
                    </p>
                  ) : (
                    <p className="field__hint" id="product-rating-hint">
                      0 to 5, one decimal.
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="product-reviewCount">Review count</label>
                  <input
                    id="product-reviewCount"
                    name="reviewCount"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={form.reviewCount}
                    onChange={(event) => updateField('reviewCount', event.target.value)}
                    aria-invalid={Boolean(errors.reviewCount)}
                    aria-describedby={
                      errors.reviewCount ? 'product-error-reviewCount' : 'product-reviewCount-hint'
                    }
                    className={cx(errors.reviewCount && 'is-invalid')}
                  />
                  {errors.reviewCount ? (
                    <p className="field__error" id="product-error-reviewCount">
                      {errors.reviewCount}
                    </p>
                  ) : (
                    <p className="field__hint" id="product-reviewCount-hint">
                      Shown beside the stars.
                    </p>
                  )}
                </div>
              </div>

              <div className="product-admin-form__actions">
                <button
                  type="submit"
                  className="btn btn--dark btn--lg btn--block"
                  disabled={saving || uploading}
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="spin" />{' '}
                      {editing ? 'Saving changes…' : 'Creating product…'}
                    </>
                  ) : editing ? (
                    'Save changes'
                  ) : (
                    'Create product'
                  )}
                </button>
                <Link to="/admin/products" className="btn btn--outline btn--block">
                  Cancel
                </Link>
                <p className="product-admin-form__note">
                  {editing
                    ? 'Changes go live as soon as you save.'
                    : 'Your new piece will appear on the storefront immediately when marked visible.'}
                </p>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </div>
  );
}
