-- GLI Gems — migration 002: wishlists, certificate & media RLS
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.wishlist_items (
  wishlist_id uuid references public.wishlists(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (wishlist_id, product_id)
);
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
drop policy if exists "own wishlist" on public.wishlists;
create policy "own wishlist" on public.wishlists for all
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());
drop policy if exists "own wishlist items" on public.wishlist_items;
create policy "own wishlist items" on public.wishlist_items for all
  using (exists(select 1 from public.wishlists w where w.id = wishlist_id and (w.profile_id = auth.uid() or public.is_admin())))
  with check (exists(select 1 from public.wishlists w where w.id = wishlist_id and (w.profile_id = auth.uid() or public.is_admin())));

-- Certificate: read allowed when product published (customer can request signed url), admin all
drop policy if exists "certificate readable" on public.certificates;
create policy "certificate readable" on public.certificates for select
  using (exists(select 1 from public.products p where p.id = product_id and (p.published = true or public.is_admin())));
drop policy if exists "admin certificate writes" on public.certificates;
create policy "admin certificate writes" on public.certificates for all
  using (public.is_admin()) with check (public.is_admin());

-- Product media admin writes
drop policy if exists "admin media writes" on public.product_media;
create policy "admin media writes" on public.product_media for all
  using (public.is_admin()) with check (public.is_admin());

-- Allow authenticated customer to see their own audit rows (optional)
-- (nothing needed here for now)
