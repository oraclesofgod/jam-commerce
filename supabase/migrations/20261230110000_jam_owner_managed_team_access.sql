create or replace function public.admin_list_team_members()
returns table(user_id uuid,email text,role text,created_at timestamptz)
language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.admin_users where user_id=auth.uid() and role='owner') then raise exception 'JAM owner access required' using errcode='42501'; end if;
 return query select a.user_id,u.email,a.role,a.created_at from public.admin_users a join auth.users u on u.id=a.user_id order by case when a.role='owner' then 0 else 1 end,lower(u.email);
end; $$;
revoke all on function public.admin_list_team_members() from public,anon;
grant execute on function public.admin_list_team_members() to authenticated;
create or replace function public.admin_grant_team_access(p_email text,p_role text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid();v_target uuid;v_old_role text;
begin
 if not exists(select 1 from public.admin_users where user_id=v_actor and role='owner') then raise exception 'JAM owner access required' using errcode='42501'; end if;
 if p_role is null or p_role not in ('admin','manager','fulfillment','support','marketing') then raise exception 'Choose a valid non-owner team role' using errcode='22023'; end if;
 if p_email is null or length(trim(p_email))<3 then raise exception 'Enter a valid existing JAM account email' using errcode='22023'; end if;
 select id into v_target from auth.users where lower(email)=lower(trim(p_email)) limit 1;
 if v_target is null then raise exception 'No existing JAM account found for that email. The person must create an account before access can be granted.' using errcode='P0002'; end if;
 select role into v_old_role from public.admin_users where user_id=v_target;
 if v_old_role='owner' then raise exception 'Owner access cannot be changed here' using errcode='42501'; end if;
 insert into public.admin_users(user_id,role) values(v_target,p_role) on conflict(user_id) do update set role=excluded.role;
 insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) values(v_actor,'team_access_granted','admin_user',v_target::text,jsonb_build_object('email',lower(trim(p_email)),'previous_role',v_old_role,'new_role',p_role));
 return v_target;
end; $$;
revoke all on function public.admin_grant_team_access(text,text) from public,anon;
grant execute on function public.admin_grant_team_access(text,text) to authenticated;
create or replace function public.admin_revoke_team_access(p_user_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid();v_email text;v_role text;
begin
 if not exists(select 1 from public.admin_users where user_id=v_actor and role='owner') then raise exception 'JAM owner access required' using errcode='42501'; end if;
 if p_user_id=v_actor then raise exception 'You cannot remove your own owner access here' using errcode='42501'; end if;
 select u.email,a.role into v_email,v_role from public.admin_users a join auth.users u on u.id=a.user_id where a.user_id=p_user_id;
 if v_role is null then raise exception 'Team member not found' using errcode='P0002'; end if;
 if v_role='owner' then raise exception 'The owner account cannot be removed' using errcode='42501'; end if;
 delete from public.admin_users where user_id=p_user_id;
 insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details) values(v_actor,'team_access_revoked','admin_user',p_user_id::text,jsonb_build_object('email',v_email,'previous_role',v_role));
end; $$;
revoke all on function public.admin_revoke_team_access(uuid) from public,anon;
grant execute on function public.admin_revoke_team_access(uuid) to authenticated;
