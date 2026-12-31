import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from '../lib/constants';
import type { CartItem, CartLine, Product } from '../lib/types';
import { useProducts } from './ProductsContext';
import { useToast } from './ToastContext';

const CART_KEY = 'zaria_cart_v1';
const WISHLIST_KEY = 'zaria_wishlist_v1';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadCart(): CartItem[] {
  const raw = readStored<CartItem[]>(CART_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item) =>
        item &&
        typeof item.productId === 'string' &&
        typeof item.size === 'string' &&
        Number.isFinite(Number(item.quantity)) &&
        Number(item.quantity) > 0,
    )
    .map((item) => ({
      productId: item.productId,
      size: item.size || 'One Size',
      quantity: Math.round(Number(item.quantity)),
    }));
}

function loadWishlist(): string[] {
  const raw = readStored<string[]>(WISHLIST_KEY, []);
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((item) => typeof item === 'string')));
}

interface AddToCartOptions {
  quantity?: number;
  size?: string;
}

interface StoreContextValue {
  cartItems: CartItem[];
  cartLines: CartLine[];
  cartCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  freeShippingRemaining: number;
  wishlistIds: string[];
  wishlistProducts: Product[];
  wishlistCount: number;
  quickViewProduct: Product | null;
  addToCart: (product: Product, options?: AddToCartOptions) => boolean;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: string) => boolean;
  moveToBag: (product: Product) => void;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { products } = useProducts();
  const { notify } = useToast();
  const [cartItems, setCartItems] = useState<CartItem[]>(loadCart);
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadWishlist);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cartItems));
    } catch {
      return;
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      return;
    }
  }, [wishlistIds]);

  const addToCart = useCallback(
    (product: Product, options?: AddToCartOptions): boolean => {
      if (!product.isActive || product.stock <= 0) {
        notify({ message: `${product.name} is currently out of stock.`, variant: 'error' });
        return false;
      }
      const quantity = Math.max(1, Math.round(options?.quantity ?? 1));
      const size = options?.size || product.sizes[0] || 'One Size';
      const existing = cartItems.find(
        (item) => item.productId === product.id && item.size === size,
      );
      const nextQuantity = (existing?.quantity ?? 0) + quantity;
      if (nextQuantity > product.stock) {
        notify({
          message: `Only ${product.stock} ${product.stock === 1 ? 'piece is' : 'pieces are'} available in this size.`,
          variant: 'error',
        });
        return false;
      }
      setCartItems((current) => {
        const match = current.find((item) => item.productId === product.id && item.size === size);
        if (match) {
          return current.map((item) =>
            item.productId === product.id && item.size === size
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }
        return [...current, { productId: product.id, size, quantity }];
      });
      notify({
        message: `${product.name} added to your bag`,
        variant: 'success',
        action: { label: 'View bag', to: '/cart' },
      });
      return true;
    },
    [cartItems, notify],
  );

  const removeFromCart = useCallback(
    (productId: string, size: string) => {
      setCartItems((current) =>
        current.filter((item) => !(item.productId === productId && item.size === size)),
      );
      notify({ message: 'Removed from your bag.', variant: 'info' });
    },
    [notify],
  );

  const updateQuantity = useCallback(
    (productId: string, size: string, quantity: number) => {
      if (quantity <= 0) {
        setCartItems((current) =>
          current.filter((item) => !(item.productId === productId && item.size === size)),
        );
        return;
      }
      const product = products.find((entry) => entry.id === productId);
      const maxStock = product?.stock ?? quantity;
      const next = Math.max(1, Math.round(quantity));
      if (next > maxStock) {
        notify({
          message: `Only ${maxStock} ${maxStock === 1 ? 'piece is' : 'pieces are'} available.`,
          variant: 'error',
        });
      }
      setCartItems((current) =>
        current.map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: Math.min(next, Math.max(1, maxStock)) }
            : item,
        ),
      );
    },
    [notify, products],
  );

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const toggleWishlist = useCallback(
    (product: Product) => {
      const exists = wishlistIds.includes(product.id);
      setWishlistIds((current) =>
        exists ? current.filter((id) => id !== product.id) : [...current, product.id],
      );
      if (exists) {
        notify({ message: `${product.name} removed from your wishlist.`, variant: 'info' });
      } else {
        notify({
          message: `${product.name} saved to your wishlist.`,
          variant: 'success',
          action: { label: 'View wishlist', to: '/wishlist' },
        });
      }
    },
    [notify, wishlistIds],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const moveToBag = useCallback(
    (product: Product) => {
      const added = addToCart(product, { quantity: 1 });
      if (added) {
        setWishlistIds((current) => current.filter((id) => id !== product.id));
      }
    },
    [addToCart],
  );

  const openQuickView = useCallback((product: Product) => setQuickViewProduct(product), []);
  const closeQuickView = useCallback(() => setQuickViewProduct(null), []);

  const cartLines = useMemo<CartLine[]>(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    const lines: CartLine[] = [];
    for (const item of cartItems) {
      const product = byId.get(item.productId);
      if (!product || !product.isActive) continue;
      lines.push({
        product,
        size: item.size,
        quantity: item.quantity,
        lineTotal: product.price * item.quantity,
      });
    }
    return lines;
  }, [cartItems, products]);

  const wishlistProducts = useMemo(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return wishlistIds
      .map((id) => byId.get(id))
      .filter((product): product is Product => Boolean(product && product.isActive));
  }, [products, wishlistIds]);

  const subtotal = cartLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const shipping =
    subtotal <= 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal + shipping;
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const value = useMemo<StoreContextValue>(
    () => ({
      cartItems,
      cartLines,
      cartCount,
      subtotal,
      shipping,
      total,
      freeShippingRemaining,
      wishlistIds,
      wishlistProducts,
      wishlistCount: wishlistProducts.length,
      quickViewProduct,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      moveToBag,
      openQuickView,
      closeQuickView,
    }),
    [
      cartItems,
      cartLines,
      cartCount,
      subtotal,
      shipping,
      total,
      freeShippingRemaining,
      wishlistIds,
      wishlistProducts,
      quickViewProduct,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      moveToBag,
      openQuickView,
      closeQuickView,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
