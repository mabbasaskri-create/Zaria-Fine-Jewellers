export const CATEGORIES = [
  'Necklaces',
  'Rings',
  'Earrings',
  'Bracelets & Bangles',
  'Bridal Sets',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Role = 'customer' | 'admin';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  description: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  sizes: string[];
  stock: number;
  material: string;
  stone: string;
  isFeatured: boolean;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  sortOrder: number;
  createdAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'sortOrder' | 'updatedAt'>;

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: Role;
}

export interface CartItem {
  productId: string;
  size: string;
  quantity: number;
}

export interface CartLine {
  product: Product;
  size: string;
  quantity: number;
  lineTotal: number;
}

export interface OrderItem {
  id?: string;
  productId: string | null;
  productName: string;
  productImage: string;
  size: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface ShippingDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string;
  paymentMethod: 'cod';
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface OrderDraft {
  customer: ShippingDetails;
  items: CartItem[];
}

export interface Profile {
  id: string;
  fullName: string;
  phone: string;
  role: Role;
  createdAt?: string;
}
