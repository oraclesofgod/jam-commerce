create or replace function public.admin_list_team_members()
returns table(user_id uuid,email text,role text,permissions jsonb,created_at timestamptz)
language plpgsql security definer set search_path=''
as $$
begin
  if not exists(
    select 1 from public.admin_users as current_admin
    where current_admin.user_id=(select auth.uid())
      and current_admin.role='owner'
  ) then
    raise exception 'JAM owner access required' using errcode='42501';
  end if;
  return query
    select team_member.user_id,auth_user.email::text,team_member.role::text,
           team_member.permissions,team_member.created_at
    from public.admin_users as team_member
    join auth.users as auth_user on auth_user.id=team_member.user_id
    order by case when team_member.role='owner' then 0 else 1 end,
             lower(auth_user.email);
end;
$$;
revoke all on function public.admin_list_team_members() from public,anon;
grant execute on function public.admin_list_team_members() to authenticated;
