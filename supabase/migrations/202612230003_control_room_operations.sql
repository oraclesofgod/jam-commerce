-- JAM Control Room operations layer (additive migration)
-- Adds customer service, inventory history, fulfilment tracking and storefront controls.
-- Existing customer, product, address and order records are preserved.

begin;

alter table public.customer_profiles add column if not exists email text;
update public.customer_profiles cp set email=u.email
from auth.users u where u.id=cp.id and cp.email is null;

create or replace function public.handle_new_customer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.customer_profiles (id, display_name, phone, email)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.phone, '')), ''),
    new.email
  )
  on conflict (id) do update set email=excluded.email;
  return new;
end;
$$;

alter table public.products
  add column if not exists brand_name text,
  add column if not exists barcode text,
  add column if not exists low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  add column if not exists attributes jsonb not null default '{}'::jsonb,
  add column if not exists archived_at timestamptz;

alter table public.orders
  add column if not exists estimated_delivery_at date,
  add column if not exists tracking_carrier text,
  add column if not exists tracking_number text,
  add column if not exists tracking_url text,
  add column if not exists fulfillment_location text;

-- Expand the operational order lifecycle without conflating payment and delivery.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending','confirmed','processing','ready_for_dispatch','shipped','out_for_delivery','delivered','cancelled','refunded'));

create index if not exists products_active_catalogue_idx
  on public.products(is_published, archived_at, created_at desc);
create index if not exists products_low_stock_idx
  on public.products(stock_quantity, low_stock_threshold) where archived_at is null;

create table if not exists public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  title text not null,
  message text,
  location text,
  estimated_delivery_at date,
  visible_to_customer boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_status_events_order_idx
  on public.order_status_events(order_id, created_at desc);

create table if not exists public.customer_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  note text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists customer_notes_customer_idx
  on public.customer_notes(customer_id, created_at desc);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  quantity_before integer not null,
  quantity_change integer not null,
  quantity_after integer not null,
  reason text not null,
  reference text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists inventory_movements_product_idx
  on public.inventory_movements(product_id, created_at desc);

create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel text not null default 'email' check (channel in ('email','sms','whatsapp')),
  subject text,
  preview_text text,
  body_content text not null default '',
  audience_filter jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','scheduled','sending','sent','paused','failed')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  provider_reference text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketing_campaigns_status_idx
  on public.marketing_campaigns(status, scheduled_at);

create table if not exists public.storefront_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Automatically record every stock change, including changes made outside the Control Room.
create or replace function public.record_inventory_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.stock_quantity <> 0 then
      insert into public.inventory_movements(product_id,product_name,sku,quantity_before,quantity_change,quantity_after,reason,created_by)
      values(new.id,new.name,new.sku,0,new.stock_quantity,new.stock_quantity,'opening_balance',(select auth.uid()));
    end if;
    return new;
  end if;
  if new.stock_quantity is distinct from old.stock_quantity then
    insert into public.inventory_movements(product_id,product_name,sku,quantity_before,quantity_change,quantity_after,reason,created_by)
    values(new.id,new.name,new.sku,old.stock_quantity,new.stock_quantity-old.stock_quantity,new.stock_quantity,'stock_adjustment',(select auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists products_inventory_movement on public.products;
create trigger products_inventory_movement
  after insert or update of stock_quantity on public.products
  for each row execute procedure public.record_inventory_movement();

-- Only authenticated JAM staff can read internal customer notes or stock history.
alter table public.order_status_events enable row level security;
alter table public.customer_notes enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.marketing_campaigns enable row level security;
alter table public.storefront_settings enable row level security;

drop policy if exists "Customers read visible order updates" on public.order_status_events;
create policy "Customers read visible order updates" on public.order_status_events
  for select to authenticated using (
    visible_to_customer = true and exists (
      select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid())
    )
  );
drop policy if exists "Admins manage order updates" on public.order_status_events;
create policy "Admins manage order updates" on public.order_status_events
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Admins manage customer notes" on public.customer_notes;
create policy "Admins manage customer notes" on public.customer_notes
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Admins read inventory movements" on public.inventory_movements;
create policy "Admins read inventory movements" on public.inventory_movements
  for select to authenticated using (public.is_jam_admin());
drop policy if exists "Admins insert inventory movements" on public.inventory_movements;
create policy "Admins insert inventory movements" on public.inventory_movements
  for insert to authenticated with check (public.is_jam_admin());

drop policy if exists "Admins manage marketing campaigns" on public.marketing_campaigns;
create policy "Admins manage marketing campaigns" on public.marketing_campaigns
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Public read public storefront settings" on public.storefront_settings;
create policy "Public read public storefront settings" on public.storefront_settings
  for select to anon,authenticated using (is_public = true or public.is_jam_admin());
drop policy if exists "Admins manage storefront settings" on public.storefront_settings;
create policy "Admins manage storefront settings" on public.storefront_settings
  for all to authenticated using (public.is_jam_admin()) with check (public.is_jam_admin());

drop policy if exists "Admins insert audit logs" on public.admin_audit_logs;
create policy "Admins insert audit logs" on public.admin_audit_logs
  for insert to authenticated with check (public.is_jam_admin());

grant select,insert,update,delete on public.order_status_events, public.customer_notes, public.marketing_campaigns, public.storefront_settings to authenticated;
grant select,insert on public.inventory_movements to authenticated;
grant select on public.order_status_events to authenticated;
grant select on public.storefront_settings to anon;

-- Atomic fulfilment update: the order record and customer-facing timeline cannot drift apart.
create or replace function public.admin_update_order_tracking(
  p_order_id uuid,
  p_status text,
  p_title text,
  p_message text default null,
  p_location text default null,
  p_estimated_delivery_at date default null,
  p_tracking_carrier text default null,
  p_tracking_number text default null,
  p_tracking_url text default null,
  p_visible_to_customer boolean default true,
  p_payment_status text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
begin
  if not public.is_jam_admin() then
    raise exception 'JAM admin access required';
  end if;
  if p_status not in ('pending','confirmed','processing','ready_for_dispatch','shipped','out_for_delivery','delivered','cancelled','refunded') then
    raise exception 'Unsupported order status';
  end if;
  if p_payment_status is not null and p_payment_status not in ('unpaid','pending','paid','failed','refunded') then
    raise exception 'Unsupported payment status';
  end if;
  update public.orders
    set status=p_status,
        payment_status=coalesce(p_payment_status,payment_status),
        fulfillment_location=nullif(trim(p_location),''),
        estimated_delivery_at=p_estimated_delivery_at,
        tracking_carrier=nullif(trim(p_tracking_carrier),''),
        tracking_number=nullif(trim(p_tracking_number),''),
        tracking_url=nullif(trim(p_tracking_url),'')
    where id=p_order_id;
  if not found then raise exception 'Order not found'; end if;
  insert into public.order_status_events(order_id,status,title,message,location,estimated_delivery_at,visible_to_customer,created_by)
  values(p_order_id,p_status,trim(p_title),nullif(trim(p_message),''),nullif(trim(p_location),''),p_estimated_delivery_at,p_visible_to_customer,(select auth.uid()))
  returning id into v_event_id;
  insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
  values((select auth.uid()),'order_tracking_updated','order',p_order_id::text,jsonb_build_object('status',p_status,'visible_to_customer',p_visible_to_customer));
  return v_event_id;
end;
$$;
revoke all on function public.admin_update_order_tracking(uuid,text,text,text,text,date,text,text,text,boolean,text) from public, anon;
grant execute on function public.admin_update_order_tracking(uuid,text,text,text,text,date,text,text,text,boolean,text) to authenticated;

commit;
