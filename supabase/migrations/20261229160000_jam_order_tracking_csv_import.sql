create or replace function public.admin_import_order_tracking(p_rows jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_row jsonb;
  v_order public.orders%rowtype;
  v_order_number text;
  v_status text;
  v_count integer := 0;
  v_seen text[] := array[]::text[];
begin
  if not private.is_jam_admin() then raise exception 'JAM admin access required'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) < 1 or jsonb_array_length(p_rows) > 250 then
    raise exception 'Import must contain between 1 and 250 rows';
  end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_order_number := nullif(trim(v_row->>'order_number'),'');
    if v_order_number is null then raise exception 'Every row must include an order_number'; end if;
    if v_order_number = any(v_seen) then raise exception 'Duplicate order number in import: %',v_order_number; end if;
    v_seen := array_append(v_seen,v_order_number);
    select * into v_order from public.orders where order_number=v_order_number for update;
    if not found then raise exception 'Order not found: %',v_order_number; end if;
    v_status := coalesce(nullif(trim(v_row->>'status'),''),v_order.status);
    if v_status not in ('pending','confirmed','processing','ready_for_dispatch','shipped','out_for_delivery','delivered','cancelled','refunded') then
      raise exception 'Unsupported status for order %',v_order_number;
    end if;
    if nullif(trim(v_row->>'tracking_url'),'') is not null and trim(v_row->>'tracking_url') !~ '^https://[^[:space:]]+$' then
      raise exception 'Tracking link for order % must be a valid HTTPS URL',v_order_number;
    end if;
    perform public.admin_update_order_tracking(
      v_order.id,
      v_status,
      coalesce(nullif(trim(v_row->>'title'),''),'Tracking information updated'),
      nullif(trim(v_row->>'message'),''),
      coalesce(nullif(trim(v_row->>'location'),''),v_order.fulfillment_location),
      coalesce(nullif(trim(v_row->>'estimated_delivery_at'),'')::date,v_order.estimated_delivery_at),
      coalesce(nullif(trim(v_row->>'carrier'),''),v_order.tracking_carrier),
      coalesce(nullif(trim(v_row->>'tracking_number'),''),v_order.tracking_number),
      coalesce(nullif(trim(v_row->>'tracking_url'),''),v_order.tracking_url),
      coalesce((v_row->>'visible_to_customer')::boolean,true),
      v_order.payment_status
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.admin_import_order_tracking(jsonb) from public, anon;
grant execute on function public.admin_import_order_tracking(jsonb) to authenticated;
