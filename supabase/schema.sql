-- Zaria Fine Jewellery — Supabase database schema
-- Run this entire file in the Supabase SQL Editor of a fresh project.

create extension if not exists pgcrypto;

/* ---------- Profiles ---------- */

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

/* ---------- Products ---------- */

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (
    category in ('Necklaces', 'Rings', 'Earrings', 'Bracelets & Bangles', 'Bridal Sets')
  ),
  description text not null default '',
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price > 0),
  images text[] not null default '{}',
  sizes text[] not null default '{}',
  stock integer not null default 0 check (stock >= 0),
  material text not null default '',
  stone text not null default '',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  rating numeric(2, 1) not null default 4.8 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  sort_order bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_active_sort_idx
  on public.products (is_active, sort_order, created_at desc);

/* ---------- Orders ---------- */

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  customer_name text not null,
  email text not null,
  phone text not null,
  address text not null,
  city text not null,
  province text not null,
  postal_code text not null,
  notes text not null default '',
  payment_method text not null default 'cod',
  subtotal integer not null check (subtotal >= 0),
  shipping integer not null check (shipping >= 0),
  total integer not null check (total >= 0),
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_created_idx
  on public.orders (user_id, created_at desc);
create index if not exists orders_created_idx
  on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_image text not null default '',
  size text not null default '',
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total integer not null check (line_total >= 0)
);

create index if not exists order_items_order_idx
  on public.order_items (order_id);

/* ---------- create_order RPC ---------- */

create or replace function public.create_order(p_order jsonb, p_items jsonb)
returns setof public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_size text;
  v_subtotal integer := 0;
  v_shipping integer;
  v_number text;
  v_rows jsonb := '[]'::jsonb;
  v_order public.orders%rowtype;
begin
  if v_user is null then
    raise exception 'You must be signed in to place an order.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your bag is empty.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty < 1 then
      raise exception 'Invalid quantity in your bag.';
    end if;

    select * into v_product
      from public.products
      where id = (v_item->>'product_id')::uuid and is_active = true
      for update;

    if not found then
      raise exception 'One of the pieces in your bag is no longer available.';
    end if;
    if v_product.stock < v_qty then
      raise exception 'Only % of % available in stock.', v_product.stock, v_product.name;
    end if;

    v_size := coalesce(nullif(v_item->>'size', ''), v_product.sizes[1], 'One Size');
    v_subtotal := v_subtotal + v_product.price * v_qty;

    update public.products
      set stock = stock - v_qty, updated_at = now()
      where id = v_product.id;

    v_rows := v_rows || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name,
      'product_image', coalesce(v_product.images[1], ''),
      'size', v_size,
      'unit_price', v_product.price,
      'quantity', v_qty,
      'line_total', v_product.price * v_qty
    ));
  end loop;

  v_shipping := case when v_subtotal >= 15000 then 0 else 350 end;

  loop
    v_number := 'ZR-' || to_char(now(), 'YYMMDD') || '-' ||
      upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));
    exit when not exists (select 1 from public.orders where order_number = v_number);
  end loop;

  insert into public.orders (
    order_number, user_id, customer_name, email, phone, address, city, province,
    postal_code, notes, payment_method, subtotal, shipping, total, status
  ) values (
    v_number, v_user,
    trim(coalesce(p_order->>'customer_name', '')),
    lower(trim(coalesce(p_order->>'email', ''))),
    trim(coalesce(p_order->>'phone', '')),
    trim(coalesce(p_order->>'address', '')),
    trim(coalesce(p_order->>'city', '')),
    trim(coalesce(p_order->>'province', '')),
    trim(coalesce(p_order->>'postal_code', '')),
    trim(coalesce(p_order->>'notes', '')),
    'cod', v_subtotal, v_shipping, v_subtotal + v_shipping, 'pending'
  )
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, product_name, product_image, size, unit_price, quantity, line_total
  )
  select
    v_order.id,
    (e->>'product_id')::uuid,
    e->>'product_name',
    e->>'product_image',
    e->>'size',
    (e->>'unit_price')::integer,
    (e->>'quantity')::integer,
    (e->>'line_total')::integer
  from jsonb_array_elements(v_rows) as e;

  return query select * from public.orders where id = v_order.id;
end;
$$;

/* ---------- track_order RPC ---------- */

create or replace function public.track_order(p_order_number text, p_contact text)
returns table (
  id uuid,
  order_number text,
  user_id uuid,
  customer_name text,
  email text,
  phone text,
  address text,
  city text,
  province text,
  postal_code text,
  notes text,
  payment_method text,
  subtotal integer,
  shipping integer,
  total integer,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  order_items jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_contact text := trim(coalesce(p_contact, ''));
  v_input_digits text := regexp_replace(v_contact, '\D', '', 'g');
  v_stored_digits text;
begin
  select * into v_order
    from public.orders
    where upper(order_number) = upper(trim(coalesce(p_order_number, '')));

  if not found then
    return;
  end if;

  if lower(v_order.email) = lower(v_contact) then
    null;
  else
    v_stored_digits := regexp_replace(v_order.phone, '\D', '', 'g');
    if length(v_input_digits) < 7 or length(v_stored_digits) < 7
      or not (
        right(v_stored_digits, 10) = right(v_input_digits, 10)
        or v_stored_digits like '%' || v_input_digits
        or v_input_digits like '%' || v_stored_digits
      ) then
      return;
    end if;
  end if;

  return query
    select
      o.id, o.order_number, o.user_id, o.customer_name, o.email, o.phone,
      o.address, o.city, o.province, o.postal_code, o.notes, o.payment_method,
      o.subtotal, o.shipping, o.total, o.status, o.created_at, o.updated_at,
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', oi.id,
          'product_id', oi.product_id,
          'product_name', oi.product_name,
          'product_image', oi.product_image,
          'size', oi.size,
          'unit_price', oi.unit_price,
          'quantity', oi.quantity,
          'line_total', oi.line_total
        ) order by oi.id)
        from public.order_items oi
        where oi.order_id = o.id
      ), '[]'::jsonb)
    from public.orders o
    where o.id = v_order.id;
end;
$$;

/* ---------- Row Level Security ---------- */

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert" on public.products
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update" on public.products
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete" on public.products
  for delete to authenticated
  using (public.is_admin());

drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update" on public.orders
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );

/* ---------- Grants ---------- */

grant usage on schema public to anon, authenticated;

grant select on public.products to anon, authenticated;
grant select, update (full_name, phone) on public.profiles to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant insert, update, delete on public.products to authenticated;
grant update on public.orders to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb) to authenticated;
grant execute on function public.track_order(text, text) to anon, authenticated;

/* ---------- Storage ---------- */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
  for select to public
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_upload" on storage.objects;
create policy "product_images_admin_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
