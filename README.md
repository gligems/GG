# GLI Gems (GG)

A premium gemstone & jewellery e-commerce storefront + admin, built on **Next.js 15 App Router**, **Supabase** (Postgres + Auth + Storage + RLS), Tailwind CSS and shadcn/ui. Ready to deploy to **Vercel**.

## Features

- Editorial luxury storefront (hero, catalog, filters, product detail w/ gallery + zoom, wishlist, cart, checkout)
- Live product feed from Supabase (with graceful demo fallback)
- Advanced filters: type, origin, price/carat range, treatment, natural/synthetic
- **Admin dashboard** (`/admin`) — Supabase Auth, role-gated, product CRUD (with image upload), certificate upload/replace, order management
- **Customer account** (`/account`) — sign up / sign in, order history, wishlist, addresses
- **Certificates** — private Supabase Storage bucket + short-lived signed URLs on the public "View Certificate" button
- Row-Level Security across all customer-owned tables
- Payment-gateway-ready checkout (no gateway wired yet)

---

## 1. Prerequisites

- **Node** 20+ (or 22+)
- **Yarn**
- A **Supabase** project
- A **Vercel** account (for deploy)
- A **GitHub** repo to host this code

## 2. Local setup

```bash
git clone https://github.com/<you>/gli-gems.git
cd gli-gems
yarn install --ignore-engines
cp .env.example .env
# Fill in the Supabase values in .env
yarn dev
```

Open http://localhost:3000

## 3. Supabase — one-time database setup

1. Create a project at [supabase.com](https://supabase.com) and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - **Secret key** (`sb_secret_…`) → `SUPABASE_SECRET_KEY` (server-only!)

2. Open the Supabase **SQL Editor** and run, in order:
   - `supabase/schema.sql`
   - `supabase/migrations/002_ecommerce_v2.sql`

3. Buckets are auto-created by the app on first upload:
   - `product-images` (public)
   - `certificates` (private, signed URLs)

## 4. Bootstrap your first admin

With the app running (locally or on Vercel), call:

```bash
curl -X POST https://YOUR_DOMAIN/api/admin/bootstrap \
  -H "x-admin-token: $SUPABASE_SECRET_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"a-long-strong-password","full_name":"GG Admin"}'
```

Then sign in at `/admin`.

## 5. Deploy to Vercel

1. Push this repo to GitHub.
2. On Vercel → **New Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected).
4. Add these **Environment Variables** for Production (and Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
5. Click **Deploy**.

After deploy:
- In Supabase → **Authentication → URL configuration**, add your Vercel URL and `https://your-domain.vercel.app/auth/callback` to the allow-list.

## 6. Key routes

| Route | Description |
|---|---|
| `/` | Storefront |
| `/account` | Customer sign-in / sign-up / orders / wishlist |
| `/admin` | Admin dashboard (Supabase Auth + `app_metadata.role = admin`) |
| `GET /api/health` | Supabase connectivity check |
| `GET /api/products` | Public product feed with media & certificate flag |
| `GET /api/certificate/[id]` | Signed URL for a product certificate |
| `POST /api/orders` | Create an order (attaches to logged-in user via RLS) |
| `POST /api/admin/products` | Admin: create product |
| `PUT /api/admin/products?id=…` | Admin: update product |
| `DELETE /api/admin/products?id=…` | Admin: delete product |
| `POST /api/admin/media?id=…` | Admin: upload product image(s) |
| `DELETE /api/admin/media?media_id=…` | Admin: remove image |
| `POST /api/admin/certificate?id=…` | Admin: upload certificate |
| `POST /api/admin/bootstrap` | Create the first admin user (service-role token) |

## 7. Security notes

- The **service role key** (`SUPABASE_SECRET_KEY`) must NEVER be prefixed with `NEXT_PUBLIC_` and NEVER used in client code.
- All customer-owned tables enforce RLS via `auth.uid()`.
- Admin routes check `app_metadata.role === 'admin'` server-side.
- Certificates live in a **private** Storage bucket; the storefront only ever gets a 5-minute signed URL.

## 8. Tech stack

- Next.js 15, React 18, Tailwind CSS
- Supabase JS 2.45 + `@supabase/ssr`
- lucide-react icons
- shadcn/ui component primitives

---

© 2026 GLI Gems.
