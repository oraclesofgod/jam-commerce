create or replace function public.admin_bulk_update_order_tracking(
  p_order_ids uuid[], p_status text, p_title text,
  p_message text default null, p_visible_to_customer boolean default true
)
returns integer language plpgsql set search_path = ''
as $$
declare v_order_id uuid; v_updated integer := 0; v_requested integer; v_found integer;
begin
  if not private.is_jam_admin() then raise exception 'JAM admin access required'; end if;
  v_requested := coalesce(cardinality(p_order_ids), 0);
  if v_requested < 1 or v_requested > 250 then raise exception 'Select between 1 and 250 orders'; end if;
  if nullif(trim(p_title), '') is null then raise exception 'An update title is required'; end if;
  if p_status not in ('pending','confirmed','processing','ready_for_dispatch','shipped','out_for_delivery','delivered','cancelled','refunded') then raise exception 'Unsupported order status'; end if;
  select count(distinct id) into v_found from public.orders where id = any(p_order_ids);
  if v_found <> v_requested then raise exception 'One or more selected orders no longer exist, or the selection contains duplicates'; end if;
  for v_order_id in select distinct unnest(p_order_ids) order by 1 loop
    perform public.admin_update_order_tracking(
      v_order_id,p_status,trim(p_title),p_message,
      (select fulfillment_location from public.orders where id=v_order_id),
      (select estimated_delivery_at from public.orders where id=v_order_id),
      (select tracking_carrier from public.orders where id=v_order_id),
      (select tracking_number from public.orders where id=v_order_id),
      (select tracking_url from public.orders where id=v_order_id),
      coalesce(p_visible_to_customer,true),
      (select payment_status from public.orders where id=v_order_id)
    );
    v_updated := v_updated + 1;
  end loop;
  return v_updated;
end;
$$;
revoke all on function public.admin_bulk_update_order_tracking(uuid[],text,text,text,boolean) from public, anon;
grant execute on function public.admin_bulk_update_order_tracking(uuid[],text,text,text,boolean) to authenticated;
