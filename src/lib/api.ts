import { seedProducts } from '../data/seedProducts';
import {
  demoCreateOrder,
  demoCreateProduct,
  demoDeleteProduct,
  demoFindOrder,
  demoListOrders,
  demoListProducts,
  demoListUserOrders,
  demoUpdateOrderStatus,
  demoUpdateProduct,
  demoTrackOrder,
  readDemoSession,
  demoUpdateProfile,
} from './demoStore';
import { randomCode } from './format';
import { compressImage } from './image';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  AppUser,
  Order,
  OrderDraft,
  OrderItem,
  OrderStatus,
  Product,
  ProductInput,
  Profile,
  Role,
} from './types';

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function mapProductRow(row: any): Product {
  return {
    id: String(row.id),
    slug: String(row.slug ?? ''),
    name: String(row.name ?? ''),
    category: row.category,
    description: String(row.description ?? ''),
    price: Number(row.price ?? 0),
    compareAtPrice:
      row.compare_at_price === null || row.compare_at_price === undefined
        ? null
        : Number(row.compare_at_price),
    images: Array.isArray(row.images) ? row.images : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    stock: Number(row.stock ?? 0),
    material: String(row.material ?? ''),
    stone: String(row.stone ?? ''),
    isFeatured: Boolean(row.is_featured),
    isActive: row.is_active !== false,
    rating: Number(row.rating ?? 4.8),
    reviewCount: Number(row.review_count ?? 0),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function productInputToRow(input: ProductInput) {
  return {
    name: input.name.trim(),
    slug: input.slug.trim(),
    category: input.category,
    description: input.description.trim(),
    price: Math.round(input.price),
    compare_at_price:
      input.compareAtPrice && input.compareAtPrice > input.price
        ? Math.round(input.compareAtPrice)
        : null,
    images: input.images,
    sizes: input.sizes,
    stock: Math.round(input.stock),
    material: input.material.trim(),
    stone: input.stone.trim(),
    is_featured: input.isFeatured,
    is_active: input.isActive,
    rating: input.rating,
    review_count: input.reviewCount,
  };
}

function mapOrderItemRow(row: any): OrderItem {
  return {
    id: row.id !== undefined && row.id !== null ? String(row.id) : undefined,
    productId: row.product_id ?? null,
    productName: String(row.product_name ?? ''),
    productImage: String(row.product_image ?? ''),
    size: String(row.size ?? ''),
    unitPrice: Number(row.unit_price ?? 0),
    quantity: Number(row.quantity ?? 0),
    lineTotal: Number(row.line_total ?? 0),
  };
}

function mapOrderRow(row: any): Order {
  const rawItems = Array.isArray(row.order_items)
    ? row.order_items
    : Array.isArray(row.items)
      ? row.items
      : [];
  return {
    id: String(row.id ?? ''),
    orderNumber: String(row.order_number ?? ''),
    userId: row.user_id ?? null,
    customerName: String(row.customer_name ?? ''),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    city: String(row.city ?? ''),
    province: String(row.province ?? ''),
    postalCode: String(row.postal_code ?? ''),
    notes: String(row.notes ?? ''),
    paymentMethod: 'cod',
    subtotal: Number(row.subtotal ?? 0),
    shipping: Number(row.shipping ?? 0),
    total: Number(row.total ?? 0),
    status: row.status ?? 'pending',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
    items: rawItems.map(mapOrderItemRow),
  };
}

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  if (!isSupabaseConfigured) {
    return demoListProducts(includeInactive);
  }
  let query = client().from('products').select('*');
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapProductRow);
}

export async function createProduct(input: ProductInput): Promise<Product> {
  if (!isSupabaseConfigured) {
    return demoCreateProduct(input);
  }
  const { data, error } = await client()
    .from('products')
    .insert({ ...productInputToRow(input), sort_order: -Date.now() })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapProductRow(data);
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  if (!isSupabaseConfigured) {
    return demoUpdateProduct(id, input);
  }
  const { data, error } = await client()
    .from('products')
    .update({ ...productInputToRow(input), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapProductRow(data);
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    demoDeleteProduct(id);
    return;
  }
  const { error } = await client().from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function importStarterProducts(): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const rows = seedProducts.map((product) => ({
    ...productInputToRow(product),
    sort_order: product.sortOrder,
    created_at: product.createdAt,
  }));
  const { data, error } = await client().from('products').insert(rows).select('id');
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export async function uploadProductImage(file: File): Promise<string> {
  if (!isSupabaseConfigured) {
    const compressed = await compressImage(file, 900, 0.78);
    return compressed.dataUrl;
  }
  const compressed = await compressImage(file, 1600, 0.86);
  const path = `catalogue/${Date.now()}-${randomCode(6)}.jpg`;
  const { error } = await client()
    .storage.from('product-images')
    .upload(path, compressed.blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) throw new Error(error.message);
  return client().storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

export async function createOrder(draft: OrderDraft, user: AppUser): Promise<Order> {
  if (!isSupabaseConfigured) {
    return demoCreateOrder(draft, user);
  }
  const { data, error } = await client().rpc('create_order', {
    p_order: {
      customer_name: draft.customer.fullName,
      email: draft.customer.email,
      phone: draft.customer.phone,
      address: draft.customer.address,
      city: draft.customer.city,
      province: draft.customer.province,
      postal_code: draft.customer.postalCode,
      notes: draft.customer.notes,
      payment_method: 'cod',
    },
    p_items: draft.items.map((item) => ({
      product_id: item.productId,
      size: item.size,
      quantity: item.quantity,
    })),
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.id) throw new Error('The order could not be created. Please try again.');
  const { data: full, error: fetchError } = await client()
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', row.id)
    .single();
  if (fetchError) throw new Error(fetchError.message);
  return mapOrderRow(full);
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  if (!isSupabaseConfigured) {
    return demoListUserOrders(userId);
  }
  const { data, error } = await client()
    .from('orders')
    .select('*, order_items(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrderRow);
}

export async function fetchOrderByNumber(orderNumber: string, userId?: string): Promise<Order | null> {
  if (!isSupabaseConfigured) {
    return demoFindOrder(orderNumber, userId);
  }
  const { data, error } = await client()
    .from('orders')
    .select('*, order_items(*)')
    .eq('order_number', orderNumber)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapOrderRow(data) : null;
}

export async function trackOrder(orderNumber: string, contact: string): Promise<Order | null> {
  if (!isSupabaseConfigured) {
    return demoTrackOrder(orderNumber, contact);
  }
  const { data, error } = await client().rpc('track_order', {
    p_order_number: orderNumber,
    p_contact: contact,
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return mapOrderRow(row);
}

export async function fetchAllOrders(): Promise<Order[]> {
  if (!isSupabaseConfigured) {
    return demoListOrders();
  }
  const { data, error } = await client()
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrderRow);
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
  if (!isSupabaseConfigured) {
    return demoUpdateOrderStatus(orderId, status);
  }
  const { data, error } = await client()
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .select('*, order_items(*)')
    .single();
  if (error) throw new Error(error.message);
  return mapOrderRow(data);
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!isSupabaseConfigured) {
    const session = readDemoSession();
    if (!session || session.id !== userId) return null;
    return {
      id: session.id,
      fullName: session.fullName,
      phone: session.phone,
      role: session.role as Role,
    };
  }
  const { data, error } = await client().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: String(data.id),
    fullName: String(data.full_name ?? ''),
    phone: String(data.phone ?? ''),
    role: data.role === 'admin' ? 'admin' : 'customer',
    createdAt: data.created_at,
  };
}

export async function updateProfile(
  userId: string,
  patch: { fullName: string; phone: string },
): Promise<Profile> {
  if (!isSupabaseConfigured) {
    const user = await demoUpdateProfile(userId, patch);
    return { id: user.id, fullName: user.fullName, phone: user.phone, role: user.role };
  }
  const { data, error } = await client()
    .from('profiles')
    .update({ full_name: patch.fullName.trim(), phone: patch.phone.trim() })
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return {
    id: String(data.id),
    fullName: String(data.full_name ?? ''),
    phone: String(data.phone ?? ''),
    role: data.role === 'admin' ? 'admin' : 'customer',
    createdAt: data.created_at,
  };
}
