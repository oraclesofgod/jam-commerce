-- JAM initial commerce schema
-- Apply through Supabase SQL Editor. No demo products or customer records are seeded.
-- Monetary values are integer kobo (NGN minor units).

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.customer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  postal_code text,
  country_code text not null default 'NG',
  delivery_note text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists customer_addresses_one_default
  on public.customer_addresses(customer_id) where is_default = true;
create index if not exists customer_addresses_customer_idx
  on public.customer_addresses(customer_id);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  sku text unique,
  slug text not null unique,
  name text not null,
  short_description text,
  description text,
  price_kobo bigint not null check (price_kobo >= 0),
  compare_at_price_kobo bigint check (compare_at_price_kobo is null or compare_at_price_kobo >= price_kobo),
  currency_code text not null default 'NGN' check (currency_code = 'NGN'),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_published_idx on public.products(is_published, created_at desc);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique(product_id, storage_path)
);
create index if not exists product_images_product_idx on public.product_images(product_id, sort_order);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'manager', 'fulfillment', 'support', 'marketing')),
  created_at timestamptz not null default now()
);

create or replace function public.is_jam_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

create or replace function public.handle_new_customer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.customer_profiles (id, display_name, phone)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.phone, '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_jam on auth.users;
create trigger on_auth_user_created_jam
  after insert on auth.users
  for each row execute procedure public.handle_new_customer();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customer_profiles(id) on delete set null,
  customer_email text,
  customer_name text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  delivery_note text,
  subtotal_kobo bigint not null check (subtotal_kobo >= 0),
  delivery_fee_kobo bigint not null default 0 check (delivery_fee_kobo >= 0),
  discount_kobo bigint not null default 0 check (discount_kobo >= 0),
  total_kobo bigint not null check (total_kobo >= 0),
  currency_code text not null default 'NGN' check (currency_code = 'NGN'),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  payment_reference text unique,
  placed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_customer_idx on public.orders(customer_id, placed_at desc);
create index if not exists orders_status_idx on public.orders(status, placed_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  quantity integer not null check (quantity > 0),
  unit_price_kobo bigint not null check (unit_price_kobo >= 0),
  line_total_kobo bigint not null check (line_total_kobo >= 0),
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.wishlist_items (
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, product_id)
);

create table if not exists public.marketing_consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  channel text not null check (channel in ('email', 'sms', 'whatsapp')),
  is_subscribed boolean not null default false,
  consent_source text,
  consented_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(customer_id, channel)
);

create table if not exists public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customer_profiles(id) on delete set null,
  channel text not null check (channel in ('email', 'sms', 'whatsapp', 'phone', 'internal')),
  direction text not null check (direction in ('inbound', 'outbound', 'internal')),
  subject text,
  summary text not null,
  provider_reference text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists communication_logs_customer_idx
  on public.communication_logs(customer_id, created_at desc);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs(created_at desc);

-- updated_at maintenance
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'customer_profiles', 'customer_addresses', 'categories', 'products',
    'orders', 'marketing_consents'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute procedure public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

-- RLS is enabled on every table before any browser access is granted.
alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.admin_users enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.marketing_consents enable row level security;
alter table public.communication_logs enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Customer profiles: users see/update their own profile; JAM admins can manage profiles.
drop policy if exists "Customers read own profile" on public.customer_profiles;
create policy "Customers read own profile" on public.customer_profiles
  for select to authenticated using (id = (select auth.uid()) or public.is_jam_admin());
drop policy if exists "Customers update own profile" on public.customer_profiles;
create policy "Customers update own profile" on public.customer_profiles
  for update to authenticated using (id = (select auth.uid()) or public.is_jam_admin())
  with check (id = (select auth.uid()) or public.is_jam_admin());

-- Addresses and wishlists are private to their owner and authorized JAM admins.
drop policy if exists "Manage own addresses" on public.customer_addresses;
create policy "Manage own addresses" on public.customer_addresses
  for all to authenticated using (customer_id = (select auth.uid()) or public.is_jam_admin())
  with check (customer_id = (select auth.uid()) or public.is_jam_admin());

drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories" on public.categories
  for select to anon, authenticated using (is_active or public.is_jam_admin());
drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Public can read published products" on public.products;
create policy "Public can read published products" on public.products
  for select to anon, authenticated using (is_published or public.is_jam_admin());
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Public can read images of published products" on public.product_images;
create policy "Public can read images of published products" on public.product_images
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.is_published)
    or public.is_jam_admin()
  );
drop policy if exists "Admins manage product images" on public.product_images;
create policy "Admins manage product images" on public.product_images
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

-- Admin membership is provisioned by a trusted operator, never by a customer browser.
drop policy if exists "Admins can view own admin membership" on public.admin_users;
create policy "Admins can view own admin membership" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()) or public.is_jam_admin());

-- Orders are created/updated by a trusted checkout/payment function, not directly by clients.
drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders" on public.orders
  for select to authenticated using (customer_id = (select auth.uid()) or public.is_jam_admin());
drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders" on public.orders
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Customers read own order items" on public.order_items;
create policy "Customers read own order items" on public.order_items
  for select to authenticated using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.customer_id = (select auth.uid()) or public.is_jam_admin())
    )
  );
drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items" on public.order_items
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Manage own wishlist" on public.wishlist_items;
create policy "Manage own wishlist" on public.wishlist_items
  for all to authenticated using (customer_id = (select auth.uid()) or public.is_jam_admin())
  with check (customer_id = (select auth.uid()) or public.is_jam_admin());

drop policy if exists "Manage own marketing consents" on public.marketing_consents;
create policy "Manage own marketing consents" on public.marketing_consents
  for all to authenticated using (customer_id = (select auth.uid()) or public.is_jam_admin())
  with check (customer_id = (select auth.uid()) or public.is_jam_admin());

-- Communication and audit records are restricted to JAM admins.
drop policy if exists "Admins manage communication logs" on public.communication_logs;
create policy "Admins manage communication logs" on public.communication_logs
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());
drop policy if exists "Admins read audit logs" on public.admin_audit_logs;
create policy "Admins read audit logs" on public.admin_audit_logs
  for select to authenticated using (public.is_jam_admin());

-- Explicit grants: RLS remains the row-level authorization boundary.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_images to anon, authenticated;
grant select, update on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses, public.wishlist_items, public.marketing_consents to authenticated;
grant select on public.admin_users, public.orders, public.order_items to authenticated;
grant select, insert, update, delete on public.categories, public.products, public.product_images, public.orders, public.order_items, public.communication_logs to authenticated;
grant select on public.admin_audit_logs to authenticated;
grant execute on function public.is_jam_admin() to authenticated;
