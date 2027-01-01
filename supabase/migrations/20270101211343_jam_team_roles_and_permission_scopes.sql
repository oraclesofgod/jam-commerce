alter table public.admin_users
  add column if not exists permissions jsonb not null default '[]'::jsonb;

update public.admin_users set role='staff' where role='admin';

create or replace function private.has_jam_permission(p_permission text)
returns boolean language sql stable security definer set search_path=''
as $$
  select exists(select 1 from public.admin_users a where a.user_id=(select auth.uid())
    and (a.role='owner' or (jsonb_typeof(a.permissions)='array' and a.permissions ? p_permission)));
$$;
grant execute on function private.has_jam_permission(text) to authenticated;

drop function if exists public.admin_list_team_members();
create function public.admin_list_team_members()
returns table(user_id uuid,email text,role text,permissions jsonb,created_at timestamptz)
language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.admin_users where user_id=(select auth.uid()) and role='owner') then
  raise exception 'JAM owner access required' using errcode='42501';
 end if;
 return query select a.user_id,u.email::text,a.role::text,a.permissions,a.created_at
 from public.admin_users a join auth.users u on u.id=a.user_id
 order by case when a.role='owner' then 0 else 1 end,lower(u.email);
end;
$$;

drop function if exists public.admin_grant_team_access(text,text);
create function public.admin_grant_team_access(p_email text,p_role text,p_permissions jsonb default '[]'::jsonb)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid());v_actor_email text;v_target uuid;v_target_email text;v_old_role text;
 v_allowed text[]:=array['overview','inventory','orders','customers','marketing','operations','rewards','storefront','settings'];
begin
 select lower(email) into v_actor_email from auth.users where id=v_actor;
 if not exists(select 1 from public.admin_users where user_id=v_actor and role='owner') then raise exception 'JAM owner access required' using errcode='42501'; end if;
 if p_role not in ('owner','staff') then raise exception 'Choose Owner or Staff access' using errcode='22023'; end if;
 if p_email is null or length(trim(p_email))<3 then raise exception 'Enter a valid existing JAM account email' using errcode='22023'; end if;
 if jsonb_typeof(coalesce(p_permissions,'[]'::jsonb))<>'array'
   or exists(select 1 from jsonb_array_elements_text(coalesce(p_permissions,'[]'::jsonb)) x where not(x=any(v_allowed))) then
   raise exception 'One or more staff permissions are invalid' using errcode='22023';
 end if;
 select id,lower(email) into v_target,v_target_email from auth.users where lower(email)=lower(trim(p_email)) limit 1;
 if v_target is null then raise exception 'No existing JAM account found for that email. The person must create an account first.' using errcode='P0002'; end if;
 if v_target_email='aduraogungbe2021@gmail.com' and p_role<>'owner' then raise exception 'The primary JAM owner cannot be downgraded' using errcode='42501'; end if;
 if p_role='owner' and v_actor_email<>'aduraogungbe2021@gmail.com' then raise exception 'Only the primary JAM owner can appoint another owner' using errcode='42501'; end if;
 select role into v_old_role from public.admin_users where user_id=v_target;
 insert into public.admin_users(user_id,role,permissions)
 values(v_target,p_role,case when p_role='owner' then '[]'::jsonb else coalesce(p_permissions,'[]'::jsonb) end)
 on conflict(user_id) do update set role=excluded.role,permissions=excluded.permissions;
 insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
 values(v_actor,'team_access_granted','admin_user',v_target::text,
 jsonb_build_object('email',v_target_email,'previous_role',v_old_role,'new_role',p_role,'permissions',coalesce(p_permissions,'[]'::jsonb)));
 return v_target;
end;
$$;

create or replace function public.admin_update_team_access(p_user_id uuid,p_role text,p_permissions jsonb default '[]'::jsonb)
returns void language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid());v_actor_email text;v_target_email text;v_old_role text;
 v_allowed text[]:=array['overview','inventory','orders','customers','marketing','operations','rewards','storefront','settings'];
begin
 select lower(email) into v_actor_email from auth.users where id=v_actor;
 if not exists(select 1 from public.admin_users where user_id=v_actor and role='owner') then raise exception 'JAM owner access required' using errcode='42501'; end if;
 if p_role not in ('owner','staff') then raise exception 'Choose Owner or Staff access' using errcode='22023'; end if;
 if jsonb_typeof(coalesce(p_permissions,'[]'::jsonb))<>'array'
  or exists(select 1 from jsonb_array_elements_text(coalesce(p_permissions,'[]'::jsonb)) x where not(x=any(v_allowed))) then
  raise exception 'One or more staff permissions are invalid' using errcode='22023';
 end if;
 select lower(u.email),a.role into v_target_email,v_old_role from public.admin_users a join auth.users u on u.id=a.user_id where a.user_id=p_user_id;
 if v_target_email is null then raise exception 'Team member not found' using errcode='P0002'; end if;
 if v_target_email='aduraogungbe2021@gmail.com' and p_role<>'owner' then raise exception 'The primary JAM owner cannot be downgraded' using errcode='42501'; end if;
 if (p_role='owner' or v_old_role='owner') and v_actor_email<>'aduraogungbe2021@gmail.com' then raise exception 'Only the primary JAM owner can change owner-level access' using errcode='42501'; end if;
 update public.admin_users set role=p_role,permissions=case when p_role='owner' then '[]'::jsonb else coalesce(p_permissions,'[]'::jsonb) end where user_id=p_user_id;
 insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
 values(v_actor,'team_access_updated','admin_user',p_user_id::text,
 jsonb_build_object('email',v_target_email,'previous_role',v_old_role,'new_role',p_role,'permissions',coalesce(p_permissions,'[]'::jsonb)));
end;
$$;

create or replace function public.admin_revoke_team_access(p_user_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid());v_actor_email text;v_email text;v_role text;
begin
 select lower(email) into v_actor_email from auth.users where id=v_actor;
 if not exists(select 1 from public.admin_users where user_id=v_actor and role='owner') then raise exception 'JAM owner access required' using errcode='42501'; end if;
 if p_user_id=v_actor then raise exception 'You cannot revoke your own access' using errcode='42501'; end if;
 select lower(u.email),a.role into v_email,v_role from public.admin_users a join auth.users u on u.id=a.user_id where a.user_id=p_user_id;
 if v_role is null then raise exception 'Team member not found' using errcode='P0002'; end if;
 if v_email='aduraogungbe2021@gmail.com' then raise exception 'The primary JAM owner cannot be removed' using errcode='42501'; end if;
 if v_role='owner' and v_actor_email<>'aduraogungbe2021@gmail.com' then raise exception 'Only the primary JAM owner can revoke another owner' using errcode='42501'; end if;
 delete from public.admin_users where user_id=p_user_id;
 insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
 values(v_actor,'team_access_revoked','admin_user',p_user_id::text,jsonb_build_object('email',v_email,'previous_role',v_role));
end;
$$;

do $$
declare r record;v_permission text;v_using text;v_check text;
begin
 for r in select schemaname,tablename,policyname,qual,with_check from pg_policies
  where schemaname='public' and (coalesce(qual,'') ilike '%is_jam_admin%' or coalesce(with_check,'') ilike '%is_jam_admin%')
  and tablename<>'admin_notifications'
 loop
  v_permission:=case r.tablename
   when 'admin_audit_logs' then 'settings' when 'admin_users' then 'team'
   when 'categories' then 'inventory' when 'communication_logs' then 'marketing'
   when 'customer_addresses' then 'customers' when 'customer_notes' then 'customers'
   when 'customer_profiles' then 'customers' when 'delivery_zones' then 'operations'
   when 'inventory_movements' then 'inventory' when 'marketing_campaigns' then 'marketing'
   when 'marketing_consents' then 'marketing' when 'operations_alerts' then 'operations'
   when 'order_items' then 'orders' when 'order_status_events' then 'orders'
   when 'orders' then 'orders' when 'product_images' then 'inventory'
   when 'products' then 'inventory' when 'storefront_settings' then 'storefront'
   when 'wishlist_items' then 'customers' else null end;
  if v_permission is not null then
   v_using:=replace(replace(replace(coalesce(r.qual,''),'private.is_jam_admin()','private.has_jam_permission('''||v_permission||''')'),'public.is_jam_admin()','private.has_jam_permission('''||v_permission||''')'),'is_jam_admin()','private.has_jam_permission('''||v_permission||''')');
   v_check:=replace(replace(replace(coalesce(r.with_check,''),'private.is_jam_admin()','private.has_jam_permission('''||v_permission||''')'),'public.is_jam_admin()','private.has_jam_permission('''||v_permission||''')'),'is_jam_admin()','private.has_jam_permission('''||v_permission||''')');
   if r.qual is not null and r.with_check is not null then execute format('alter policy %I on %I.%I using (%s) with check (%s)',r.policyname,r.schemaname,r.tablename,v_using,v_check);
   elsif r.qual is not null then execute format('alter policy %I on %I.%I using (%s)',r.policyname,r.schemaname,r.tablename,v_using);
   elsif r.with_check is not null then execute format('alter policy %I on %I.%I with check (%s)',r.policyname,r.schemaname,r.tablename,v_check); end if;
  end if;
 end loop;
end;
$$;

do $$
declare r record;v_definition text;
begin
 for r in select pg_get_functiondef(p.oid) definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname in ('admin_acknowledge_operations_alert','admin_assign_operations_alert','admin_list_operations_assignees')
 loop
  v_definition:=replace(r.definition,'public.is_jam_admin()','private.has_jam_permission(''operations'')');execute v_definition;
 end loop;
 for r in select pg_get_functiondef(p.oid) definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname in ('admin_update_order_tracking','admin_bulk_update_order_tracking','admin_import_order_tracking')
 loop
  v_definition:=replace(r.definition,'private.is_jam_admin()','private.has_jam_permission(''orders'')');execute v_definition;
 end loop;
 for r in select pg_get_functiondef(p.oid) definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='admin_import_inventory_csv'
 loop
  v_definition:=replace(r.definition,'private.is_jam_admin()','private.has_jam_permission(''inventory'')');execute v_definition;
 end loop;
end;
$$;

grant execute on function public.admin_list_team_members() to authenticated;
grant execute on function public.admin_grant_team_access(text,text,jsonb) to authenticated;
grant execute on function public.admin_update_team_access(uuid,text,jsonb) to authenticated;
grant execute on function public.admin_revoke_team_access(uuid) to authenticated;
