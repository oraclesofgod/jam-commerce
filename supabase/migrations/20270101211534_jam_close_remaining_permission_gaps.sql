alter policy "JAM admins can read all rewards ledger" on public.rewards_ledger
using (private.has_jam_permission('rewards'));

alter policy "JAM admins delete product media" on storage.objects
using (bucket_id='jam-product-media' and private.has_jam_permission('inventory'));
alter policy "JAM admins update product media" on storage.objects
using (bucket_id='jam-product-media' and private.has_jam_permission('inventory'))
with check (bucket_id='jam-product-media' and private.has_jam_permission('inventory'));
alter policy "JAM admins upload product media" on storage.objects
with check (bucket_id='jam-product-media' and private.has_jam_permission('inventory'));
alter policy "JAM admins read customer profile photos" on storage.objects
using (bucket_id='jam-customer-media' and private.has_jam_permission('customers'));

do $$
declare v_definition text;
begin
 select pg_get_functiondef(p.oid) into v_definition
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname='refresh_jam_operations_alerts';
 v_definition:=replace(v_definition,'public.is_jam_admin()','private.has_jam_permission(''operations'')');
 execute v_definition;
end;
$$;
