alter table public.admin_users drop constraint if exists admin_users_role_check;
update public.admin_users set role='staff' where role<>'owner';
alter table public.admin_users
  add constraint admin_users_role_check check (role in ('owner','staff'));
