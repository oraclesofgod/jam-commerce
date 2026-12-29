-- Atomic, optimistic-concurrency-safe stock adjustments for JAM Control Room.
-- SECURITY INVOKER preserves products RLS: only admins with existing UPDATE
-- permission can adjust stock. The existing inventory trigger writes the audit row.
create or replace function public.admin_adjust_inventory(
  p_product_id uuid,
  p_expected_quantity integer,
  p_new_quantity integer
)
returns table (product_id uuid, stock_quantity integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_product_id uuid;
  v_stock_quantity integer;
begin
  if p_product_id is null then
    raise exception 'A product is required.';
  end if;
  if p_expected_quantity is null or p_expected_quantity < 0
     or p_new_quantity is null or p_new_quantity < 0 then
    raise exception 'Stock quantities must be whole numbers of zero or more.';
  end if;

  perform set_config('jam.inventory_reason', 'stock_adjustment', true);

  update public.products p
     set stock_quantity = p_new_quantity
   where p.id = p_product_id
     and p.stock_quantity = p_expected_quantity
   returning p.id, p.stock_quantity
        into v_product_id, v_stock_quantity;

  if v_product_id is null then
    if exists (select 1 from public.products p where p.id = p_product_id) then
      raise exception 'Stock changed since this record was loaded. Refresh inventory and try again.';
    end if;
    raise exception 'Product not found or access denied.';
  end if;

  return query select v_product_id, v_stock_quantity;
end;
$$;

revoke all on function public.admin_adjust_inventory(uuid, integer, integer) from public;
grant execute on function public.admin_adjust_inventory(uuid, integer, integer) to authenticated;

comment on function public.admin_adjust_inventory(uuid, integer, integer) is
  'Atomically adjusts JAM stock only when the expected prior quantity still matches. Uses caller RLS and the inventory movement trigger for audit logging.';
