create or replace function public.admin_import_inventory_csv(p_rows jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_row jsonb;
  v_product public.products%rowtype;
  v_sku text;
  v_quantity integer;
  v_count integer := 0;
  v_seen text[] := array[]::text[];
begin
  if not private.is_jam_admin() then raise exception 'JAM admin access required'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) < 1 or jsonb_array_length(p_rows) > 250 then
    raise exception 'Import must contain between 1 and 250 product rows';
  end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_sku := nullif(trim(v_row->>'sku'),'');
    if v_sku is null then raise exception 'Every row must include a SKU'; end if;
    if v_sku = any(v_seen) then raise exception 'Duplicate SKU in import: %',v_sku; end if;
    v_seen := array_append(v_seen,v_sku);
    if coalesce(v_row->>'new_quantity','') !~ '^(0|[1-9][0-9]*)$' then
      raise exception 'Invalid new_quantity for SKU %',v_sku;
    end if;
    v_quantity := (v_row->>'new_quantity')::integer;
    select * into v_product from public.products where sku=v_sku and archived_at is null for update;
    if not found then raise exception 'Active product not found for SKU %',v_sku; end if;
    if v_product.stock_quantity <> v_quantity then
      perform public.admin_adjust_inventory(v_product.id,v_product.stock_quantity,v_quantity);
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.admin_import_inventory_csv(jsonb) from public, anon;
grant execute on function public.admin_import_inventory_csv(jsonb) to authenticated;
