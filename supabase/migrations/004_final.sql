-- Migration 004: production hardening (optional; keep for reference)
-- Admin orders/order_items management via RLS (we also route through service role
-- from /api/admin/orders so this is defence-in-depth, not required).
alter table public.orders enable row level security;
drop policy if exists "admin manage orders" on public.orders;
create policy "admin manage orders" on public.orders for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.order_items enable row level security;
drop policy if exists "admin manage order items" on public.order_items;
create policy "admin manage order items" on public.order_items for all
  using (public.is_admin()) with check (public.is_admin());

-- CMS pages will be seeded via /api/admin/seed-cms.
