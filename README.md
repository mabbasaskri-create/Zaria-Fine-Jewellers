# Zaria Fine Jewellery

A luxury jewellery storefront and admin dashboard built with React, TypeScript, Vite, React Router and Supabase (with a full localStorage demo mode).

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:5173/app.html` (Vite dev entry).

### Standalone preview
`index.html` is a self-contained build (all JS, CSS and fonts inlined, hash routing, relative `public/` asset paths) — double-click it to view the entire site directly in a browser without running a server. `npm run build` regenerates it from `app.html`.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check and production build |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | TypeScript check only |

## Demo mode (default)

Without Supabase environment variables, all data (catalogue of 28 pieces, accounts, orders, cart, wishlist) is stored in browser `localStorage`, including compressed image uploads.

- Customer: `ayesha@example.com` / `Zaria@2026`
- Admin: `admin@zaria.pk` / `Zaria@2026`

Shortcuts are available on the sign-in page when demo mode is active. Demo data can be reset by clearing site storage.

## Supabase mode

1. Create a Supabase project and copy `.env.example` to `.env.local`, then set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Run `supabase/schema.sql` in the Supabase SQL Editor. It creates `profiles`, `products`, `orders`, `order_items`, triggers, RLS policies, the `create_order` and `track_order` RPCs, and the public `product-images` storage bucket.
3. Sign up in the app (a `profiles` row is created automatically), then promote your admin account in the SQL Editor:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
4. Sign in again and open `/admin`. A fresh project starts with an empty catalogue — use **Import starter catalogue** on the admin dashboard or products page to load the 28 seed products.

Email confirmation is handled by Supabase Auth; configure your preferred email provider and redirect URLs in the Supabase dashboard.

## Features

- Storefront: home, shop (search, category/price/stock filters, sorting, pagination), categories, product detail with gallery/quick view, wishlist, cart with free-shipping progress, cash-on-delivery checkout, order confirmation, guest order tracking, about, contact, account and 404.
- Admin: dashboard with stats/status breakdown/inventory watch, product CRUD with multi-image upload and URL import, visibility/feature switches, order list and status management.
- PKR pricing, free insured delivery over PKR 15,000 (otherwise PKR 350), 3–5 working day estimate.

## Deployment

Static SPA (Netlify `_redirects` included: `/* /index.html 200`). Set the two `VITE_SUPABASE_*` variables in your host's build environment for Supabase mode; configure the corresponding Site URL / redirect URLs in Supabase Auth.
