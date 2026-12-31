import { seedProducts } from '../data/seedProducts';
import {
  DEMO_CREDENTIALS,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from './constants';
import {
  clamp,
  normalizePhone,
  orderDateCode,
  randomCode,
  slugify,
} from './format';
import type {
  AppUser,
  Category,
  Order,
  OrderDraft,
  OrderItem,
  OrderStatus,
  Product,
  ProductInput,
  Role,
} from './types';

const KEYS = {
  products: 'zaria_demo_products_v1',
  orders: 'zaria_demo_orders_v1',
  users: 'zaria_demo_users_v1',
  session: 'zaria_demo_session_v1',
} as const;

interface DemoUserRecord extends AppUser {
  passwordHash: string;
  createdAt: string;
}

function storageAvailable(): boolean {
  try {
    const probe = '__zaria_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

function readJSON<T>(key: string, fallback: T): T {
  if (!storageAvailable()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (!storageAvailable()) {
    throw new Error('Browser storage is unavailable. Please enable cookies and site storage.');
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error(
      'Demo storage is full. Remove some uploaded images or connect Supabase for unlimited storage.',
    );
  }
}

function uuid(prefix: string): string {
  const raw =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${raw}`;
}

function seedToProduct(seed: (typeof seedProducts)[number]): Product {
  return {
    id: `seed-${seed.slug}`,
    slug: seed.slug,
    name: seed.name,
    category: seed.category,
    description: seed.description,
    price: seed.price,
    compareAtPrice: seed.compareAtPrice,
    images: [...seed.images],
    sizes: [...seed.sizes],
    stock: seed.stock,
    material: seed.material,
    stone: seed.stone,
    isFeatured: seed.isFeatured,
    isActive: seed.isActive,
    rating: seed.rating,
    reviewCount: seed.reviewCount,
    sortOrder: seed.sortOrder,
    createdAt: seed.createdAt,
  };
}

function ensureSeedProducts(): void {
  const stored = readJSON<Product[] | null>(KEYS.products, null);
  if (stored === null) {
    writeJSON(KEYS.products, seedProducts.map(seedToProduct));
  }
}

function normalizeProduct(raw: Partial<Product>): Product {
  const category = (raw.category ?? 'Necklaces') as Category;
  return {
    id: String(raw.id ?? uuid('p')),
    slug: String(raw.slug ?? 'product'),
    name: String(raw.name ?? 'Untitled piece'),
    category,
    description: String(raw.description ?? ''),
    price: Number(raw.price ?? 0),
    compareAtPrice:
      raw.compareAtPrice === null || raw.compareAtPrice === undefined
        ? null
        : Number(raw.compareAtPrice),
    images: Array.isArray(raw.images) ? raw.images.filter((item) => typeof item === 'string') : [],
    sizes: Array.isArray(raw.sizes) ? raw.sizes.filter((item) => typeof item === 'string') : [],
    stock: Number(raw.stock ?? 0),
    material: String(raw.material ?? ''),
    stone: String(raw.stone ?? ''),
    isFeatured: Boolean(raw.isFeatured),
    isActive: raw.isActive !== false,
    rating: Number(raw.rating ?? 4.8),
    reviewCount: Number(raw.reviewCount ?? 0),
    sortOrder: Number(raw.sortOrder ?? 0),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function normalizeOrder(raw: Partial<Order>): Order {
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => ({
        id: item.id,
        productId: item.productId ?? null,
        productName: String(item.productName ?? ''),
        productImage: String(item.productImage ?? ''),
        size: String(item.size ?? ''),
        unitPrice: Number(item.unitPrice ?? 0),
        quantity: Number(item.quantity ?? 0),
        lineTotal: Number(item.lineTotal ?? 0),
      }))
    : [];
  return {
    id: String(raw.id ?? ''),
    orderNumber: String(raw.orderNumber ?? ''),
    userId: raw.userId ?? null,
    customerName: String(raw.customerName ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    address: String(raw.address ?? ''),
    city: String(raw.city ?? ''),
    province: String(raw.province ?? ''),
    postalCode: String(raw.postalCode ?? ''),
    notes: String(raw.notes ?? ''),
    paymentMethod: 'cod',
    subtotal: Number(raw.subtotal ?? 0),
    shipping: Number(raw.shipping ?? 0),
    total: Number(raw.total ?? 0),
    status: (raw.status ?? 'pending') as OrderStatus,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? raw.createdAt ?? new Date().toISOString()),
    items,
  };
}

function readProductsRaw(): Product[] {
  ensureSeedProducts();
  const stored = readJSON<Product[]>(KEYS.products, []);
  return Array.isArray(stored) ? stored.map(normalizeProduct) : [];
}

function writeProducts(products: Product[]): void {
  writeJSON(KEYS.products, products);
}

function readOrdersRaw(): Order[] {
  const stored = readJSON<Order[]>(KEYS.orders, []);
  return Array.isArray(stored) ? stored.map(normalizeOrder) : [];
}

function validateProductInput(input: ProductInput): ProductInput {
  const name = input.name.trim();
  if (name.length < 2) throw new Error('Please enter a product name.');
  if (!input.images || input.images.length === 0) throw new Error('Add at least one product image.');
  if (!Number.isFinite(input.price) || input.price < 0) throw new Error('Enter a valid price.');
  if (!Number.isFinite(input.stock) || input.stock < 0) throw new Error('Enter a valid stock quantity.');
  return {
    ...input,
    name,
    slug: slugify(input.slug || input.name),
    description: input.description.trim(),
    price: Math.round(input.price),
    compareAtPrice:
      input.compareAtPrice && input.compareAtPrice > input.price
        ? Math.round(input.compareAtPrice)
        : null,
    images: input.images.map((item) => item.trim()).filter(Boolean),
    sizes: input.sizes.map((item) => item.trim()).filter(Boolean),
    stock: Math.round(input.stock),
    material: input.material.trim(),
    stone: input.stone.trim(),
    rating: clamp(Number(input.rating) || 4.8, 0, 5),
    reviewCount: Math.max(0, Math.round(Number(input.reviewCount) || 0)),
  };
}

function uniqueSlug(base: string, products: Product[], ignoreId?: string): string {
  const root = slugify(base) || 'product';
  let candidate = root;
  let suffix = 2;
  while (products.some((product) => product.slug === candidate && product.id !== ignoreId)) {
    candidate = `${root}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function demoListProducts(includeInactive = false): Product[] {
  return readProductsRaw()
    .filter((product) => includeInactive || product.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function demoCreateProduct(input: ProductInput): Product {
  const products = readProductsRaw();
  const clean = validateProductInput(input);
  const product: Product = {
    ...clean,
    id: uuid('p'),
    slug: uniqueSlug(clean.slug || clean.name, products),
    createdAt: new Date().toISOString(),
    sortOrder: -Date.now(),
  };
  writeProducts([product, ...products]);
  return product;
}

export function demoUpdateProduct(id: string, input: ProductInput): Product {
  const products = readProductsRaw();
  const existing = products.find((product) => product.id === id);
  if (!existing) throw new Error('Product not found.');
  const clean = validateProductInput(input);
  const updated: Product = {
    ...existing,
    ...clean,
    slug: uniqueSlug(clean.slug || clean.name, products, id),
  };
  writeProducts(products.map((product) => (product.id === id ? updated : product)));
  return updated;
}

export function demoDeleteProduct(id: string): void {
  const products = readProductsRaw();
  writeProducts(products.filter((product) => product.id !== id));
}

async function simpleHash(text: string): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(`${text}::zaria-local-demo`);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

async function ensureDemoUsers(): Promise<DemoUserRecord[]> {
  const stored = readJSON<DemoUserRecord[]>(KEYS.users, []);
  const users = Array.isArray(stored) ? [...stored] : [];
  const defaults: Array<Omit<DemoUserRecord, 'passwordHash' | 'createdAt'> & { password: string }> = [
    {
      id: 'demo-admin',
      email: DEMO_CREDENTIALS.admin.email,
      fullName: 'Zaria Admin',
      phone: '+92 300 000 0000',
      role: 'admin',
      password: DEMO_CREDENTIALS.admin.password,
    },
    {
      id: 'demo-customer',
      email: DEMO_CREDENTIALS.customer.email,
      fullName: 'Ayesha Khan',
      phone: '+92 300 1234567',
      role: 'customer',
      password: DEMO_CREDENTIALS.customer.password,
    },
  ];
  let changed = false;
  for (const entry of defaults) {
    if (!users.some((user) => user.email.toLowerCase() === entry.email.toLowerCase())) {
      const { password, ...rest } = entry;
      users.push({
        ...rest,
        passwordHash: await simpleHash(password),
        createdAt: new Date().toISOString(),
      });
      changed = true;
    }
  }
  if (changed) writeJSON(KEYS.users, users);
  return users;
}

function toAppUser(record: DemoUserRecord): AppUser {
  return {
    id: record.id,
    email: record.email,
    fullName: record.fullName,
    phone: record.phone,
    role: record.role,
  };
}

export function readDemoSession(): AppUser | null {
  const session = readJSON<AppUser | null>(KEYS.session, null);
  if (!session || typeof session.id !== 'string' || typeof session.email !== 'string') return null;
  return {
    id: session.id,
    email: session.email,
    fullName: session.fullName ?? '',
    phone: session.phone ?? '',
    role: (session.role === 'admin' ? 'admin' : 'customer') as Role,
  };
}

function writeDemoSession(user: AppUser): void {
  writeJSON(KEYS.session, user);
}

export async function demoSignIn(email: string, password: string): Promise<AppUser> {
  const users = await ensureDemoUsers();
  const record = users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase());
  const hash = await simpleHash(password);
  if (!record || record.passwordHash !== hash) {
    throw new Error('The email or password you entered is incorrect.');
  }
  const user = toAppUser(record);
  writeDemoSession(user);
  return user;
}

export async function demoSignUp(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AppUser> {
  const users = await ensureDemoUsers();
  const email = input.email.trim().toLowerCase();
  if (users.some((user) => user.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists. Try signing in instead.');
  }
  const record: DemoUserRecord = {
    id: uuid('user'),
    email,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    role: 'customer',
    passwordHash: await simpleHash(input.password),
    createdAt: new Date().toISOString(),
  };
  writeJSON(KEYS.users, [...users, record]);
  const user = toAppUser(record);
  writeDemoSession(user);
  return user;
}

export function demoSignOut(): void {
  if (!storageAvailable()) return;
  try {
    localStorage.removeItem(KEYS.session);
  } catch {
    return;
  }
}

export async function demoUpdateProfile(
  userId: string,
  patch: { fullName: string; phone: string },
): Promise<AppUser> {
  const users = await ensureDemoUsers();
  const index = users.findIndex((user) => user.id === userId);
  if (index === -1) throw new Error('Your account could not be found.');
  users[index] = {
    ...users[index],
    fullName: patch.fullName.trim(),
    phone: patch.phone.trim(),
  };
  writeJSON(KEYS.users, users);
  const user = toAppUser(users[index]);
  writeDemoSession(user);
  return user;
}

function generateOrderNumber(orders: Order[]): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `ZR-${orderDateCode()}-${randomCode(5)}`;
    if (!orders.some((order) => order.orderNumber === candidate)) return candidate;
  }
  return `ZR-${orderDateCode()}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export function demoCreateOrder(draft: OrderDraft, user: AppUser): Order {
  if (!draft.items.length) throw new Error('Your bag is empty.');
  const products = readProductsRaw();
  const decremented = new Map<string, number>();
  const items: OrderItem[] = [];

  for (const item of draft.items) {
    const product = products.find((entry) => entry.id === item.productId);
    if (!product || !product.isActive) {
      throw new Error('One of the pieces in your bag is no longer available.');
    }
    const alreadyUsed = decremented.get(product.id) ?? 0;
    if (item.quantity < 1 || alreadyUsed + item.quantity > product.stock) {
      throw new Error(`Only ${product.stock} of ${product.name} available in stock.`);
    }
    const quantity = Math.round(item.quantity);
    decremented.set(product.id, alreadyUsed + quantity);
    items.push({
      id: uuid('oi'),
      productId: product.id,
      productName: product.name,
      productImage: product.images[0] ?? '',
      size: item.size || product.sizes[0] || 'One Size',
      unitPrice: product.price,
      quantity,
      lineTotal: product.price * quantity,
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const orders = readOrdersRaw();
  const now = new Date().toISOString();

  for (const item of items) {
    const product = products.find((entry) => entry.id === item.productId);
    if (product) product.stock = Math.max(0, product.stock - item.quantity);
  }
  writeProducts(products);

  const order: Order = {
    id: uuid('ord'),
    orderNumber: generateOrderNumber(orders),
    userId: user.id,
    customerName: draft.customer.fullName.trim(),
    email: draft.customer.email.trim().toLowerCase(),
    phone: draft.customer.phone.trim(),
    address: draft.customer.address.trim(),
    city: draft.customer.city.trim(),
    province: draft.customer.province.trim(),
    postalCode: draft.customer.postalCode.trim(),
    notes: draft.customer.notes.trim(),
    paymentMethod: 'cod',
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    items,
  };
  writeJSON(KEYS.orders, [order, ...orders]);
  return order;
}

export function demoListOrders(): Order[] {
  return readOrdersRaw().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function demoListUserOrders(userId: string): Order[] {
  return demoListOrders().filter((order) => order.userId === userId);
}

export function demoFindOrder(orderNumber: string, userId?: string): Order | null {
  const order = readOrdersRaw().find(
    (entry) => entry.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase(),
  );
  if (!order) return null;
  if (userId && order.userId !== userId) return null;
  return order;
}

function phonesMatch(stored: string, input: string): boolean {
  const a = normalizePhone(stored);
  const b = normalizePhone(input);
  if (a.length < 7 || b.length < 7) return false;
  if (a === b) return true;
  const tailA = a.slice(-10);
  const tailB = b.slice(-10);
  return tailA === tailB || a.endsWith(tailB) || b.endsWith(tailA);
}

export function demoTrackOrder(orderNumber: string, contact: string): Order | null {
  const order = demoFindOrder(orderNumber);
  if (!order) return null;
  const query = contact.trim().toLowerCase();
  if (order.email.toLowerCase() !== query && !phonesMatch(order.phone, contact)) return null;
  return order;
}

export function demoUpdateOrderStatus(orderId: string, status: OrderStatus): Order {
  const orders = readOrdersRaw();
  const index = orders.findIndex((order) => order.id === orderId);
  if (index === -1) throw new Error('Order not found.');
  orders[index] = { ...orders[index], status, updatedAt: new Date().toISOString() };
  writeJSON(KEYS.orders, orders);
  return orders[index];
}
