-- GLI Gems — migration 003: admin resources (coupons, banners, reviews, CMS, blog, careers, dealers, support, delivery zones, site settings)

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text,
  discount_type text not null default 'percent',
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  min_order numeric(12,2),
  expires_at timestamptz,
  usage_limit integer,
  used_count integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  subtitle text,
  image_path text,
  link_url text,
  cta_label text,
  position text not null default 'home_hero',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  reviewer_name text,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  content text,
  seo_title text,
  seo_description text,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text,
  content text,
  cover_image text,
  author text,
  tags text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.careers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text,
  location text,
  employment_type text,
  description text,
  requirements text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.dealer_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text,
  business_name text,
  email text,
  phone text,
  city text,
  country text,
  message text,
  status text not null default 'new',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  name text,
  email text,
  subject text,
  message text,
  priority text not null default 'normal',
  status text not null default 'open',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  regions text,
  shipping_fee numeric(12,2) not null default 0,
  free_over numeric(12,2),
  estimated_days integer not null default 5,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- RLS
alter table public.coupons enable row level security;
alter table public.banners enable row level security;
alter table public.reviews enable row level security;
alter table public.cms_pages enable row level security;
alter table public.blog_posts enable row level security;
alter table public.careers enable row level security;
alter table public.dealer_inquiries enable row level security;
alter table public.support_tickets enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.site_settings enable row level security;

do $$ begin
  drop policy if exists "admin coupons" on public.coupons;
  drop policy if exists "public banners readable" on public.banners;
  drop policy if exists "admin banners" on public.banners;
  drop policy if exists "public reviews readable" on public.reviews;
  drop policy if exists "customer review insert" on public.reviews;
  drop policy if exists "admin reviews" on public.reviews;
  drop policy if exists "public cms readable" on public.cms_pages;
  drop policy if exists "admin cms" on public.cms_pages;
  drop policy if exists "public blog readable" on public.blog_posts;
  drop policy if exists "admin blog" on public.blog_posts;
  drop policy if exists "public careers readable" on public.careers;
  drop policy if exists "admin careers" on public.careers;
  drop policy if exists "dealer create" on public.dealer_inquiries;
  drop policy if exists "admin dealer" on public.dealer_inquiries;
  drop policy if exists "support customer own" on public.support_tickets;
  drop policy if exists "support customer insert" on public.support_tickets;
  drop policy if exists "admin support" on public.support_tickets;
  drop policy if exists "public delivery zones" on public.delivery_zones;
  drop policy if exists "admin delivery" on public.delivery_zones;
  drop policy if exists "public site settings" on public.site_settings;
  drop policy if exists "admin site settings" on public.site_settings;
end $$;

create policy "admin coupons" on public.coupons for all using (public.is_admin()) with check (public.is_admin());
create policy "public banners readable" on public.banners for select using (active = true or public.is_admin());
create policy "admin banners" on public.banners for all using (public.is_admin()) with check (public.is_admin());
create policy "public reviews readable" on public.reviews for select using (approved = true or public.is_admin());
create policy "customer review insert" on public.reviews for insert with check (profile_id = auth.uid() or public.is_admin());
create policy "admin reviews" on public.reviews for update using (public.is_admin()) with check (public.is_admin());
create policy "public cms readable" on public.cms_pages for select using (published = true or public.is_admin());
create policy "admin cms" on public.cms_pages for all using (public.is_admin()) with check (public.is_admin());
create policy "public blog readable" on public.blog_posts for select using (published = true or public.is_admin());
create policy "admin blog" on public.blog_posts for all using (public.is_admin()) with check (public.is_admin());
create policy "public careers readable" on public.careers for select using (active = true or public.is_admin());
create policy "admin careers" on public.careers for all using (public.is_admin()) with check (public.is_admin());
create policy "dealer create" on public.dealer_inquiries for insert with check (true);
create policy "admin dealer" on public.dealer_inquiries for all using (public.is_admin()) with check (public.is_admin());
create policy "support customer own" on public.support_tickets for select using (profile_id = auth.uid() or public.is_admin());
create policy "support customer insert" on public.support_tickets for insert with check (profile_id = auth.uid() or profile_id is null or public.is_admin());
create policy "admin support" on public.support_tickets for update using (public.is_admin()) with check (public.is_admin());
create policy "public delivery zones" on public.delivery_zones for select using (active = true or public.is_admin());
create policy "admin delivery" on public.delivery_zones for all using (public.is_admin()) with check (public.is_admin());
create policy "public site settings" on public.site_settings for select using (true);
create policy "admin site settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

create index if not exists reviews_product_idx on public.reviews(product_id, approved, created_at desc);
create index if not exists banners_position_idx on public.banners(position, sort_order);
create index if not exists blog_published_idx on public.blog_posts(published, published_at desc);
create index if not exists coupons_code_idx on public.coupons(code);
