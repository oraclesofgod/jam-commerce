alter table public.operations_alerts
  add column if not exists assigned_to uuid references auth.users(id) on delete set null,
  add column if not exists assigned_at timestamptz,
  add column if not exists escalation_level integer not null default 0 check (escalation_level between 0 and 3),
  add column if not exists escalated_at timestamptz;
create index if not exists operations_alerts_assigned_status_idx on public.operations_alerts(assigned_to,status,last_seen_at desc);
create table if not exists public.admin_notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 alert_id uuid references public.operations_alerts(id) on delete cascade,
 notification_type text not null check (notification_type in ('alert_assigned','alert_escalated')),
 title text not null, body text not null, read_at timestamptz, created_at timestamptz not null default now()
);
alter table public.admin_notifications enable row level security;
drop policy if exists "JAM admins can read their notifications" on public.admin_notifications;
create policy "JAM admins can read their notifications" on public.admin_notifications for select to authenticated
 using (user_id=(select auth.uid()) and (select public.is_jam_admin()));
drop policy if exists "JAM admins can update their notifications" on public.admin_notifications;
create policy "JAM admins can update their notifications" on public.admin_notifications for update to authenticated
 using (user_id=(select auth.uid()) and (select public.is_jam_admin()))
 with check (user_id=(select auth.uid()) and (select public.is_jam_admin()));
grant select,update on public.admin_notifications to authenticated;
create or replace function public.admin_list_operations_assignees()
returns table(user_id uuid,email text,role text) language plpgsql security definer set search_path=''
as $$
begin
 if not public.is_jam_admin() then raise exception 'JAM administrator access required' using errcode='42501'; end if;
 return query select a.user_id,coalesce(u.email,'JAM team member'),a.role from public.admin_users a
 join auth.users u on u.id=a.user_id order by case when a.role='owner' then 0 else 1 end,lower(coalesce(u.email,''));
end; $$;
revoke all on function public.admin_list_operations_assignees() from public,anon;
grant execute on function public.admin_list_operations_assignees() to authenticated;
create or replace function public.admin_assign_operations_alert(p_alert_id uuid,p_assignee uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid(); v_email text;
begin
 if not public.is_jam_admin() then raise exception 'JAM administrator access required' using errcode='42501'; end if;
 if p_assignee is not null and not exists(select 1 from public.admin_users where user_id=p_assignee) then
  raise exception 'Assignee must be an authorised JAM administrator' using errcode='22023'; end if;
 update public.operations_alerts set assigned_to=p_assignee,assigned_at=case when p_assignee is null then null else now() end,updated_at=now()
 where id=p_alert_id and status<>'resolved';
 if not found then raise exception 'Active operations alert not found' using errcode='P0002'; end if;
 if p_assignee is not null then
  select email into v_email from auth.users where id=p_assignee;
  insert into public.admin_notifications(user_id,alert_id,notification_type,title,body)
  values(p_assignee,p_alert_id,'alert_assigned','Operations alert assigned','A JAM operations alert has been assigned to you.');
 end if;
 insert into public.admin_audit_logs(actor_id,action,entity_type,entity_id,details)
 values(v_actor,'operations_alert_assigned','operations_alert',p_alert_id::text,jsonb_build_object('assigned_to',p_assignee,'assignee_email',v_email));
end; $$;
revoke all on function public.admin_assign_operations_alert(uuid,uuid) from public,anon;
grant execute on function public.admin_assign_operations_alert(uuid,uuid) to authenticated;
create or replace function private.escalate_jam_operations_alerts_internal()
returns integer language plpgsql security definer set search_path=''
as $$
declare v_count integer:=0;
begin
 with escalations as (
  update public.operations_alerts a set escalation_level=1,escalated_at=now(),updated_at=now()
  where a.status<>'resolved' and a.escalation_level=0
   and ((a.severity='critical' and now()-a.first_seen_at>=interval '30 minutes')
     or (a.severity='warning' and now()-a.first_seen_at>=interval '2 hours')
     or (a.severity='info' and now()-a.first_seen_at>=interval '8 hours'))
  returning a.id,a.title,a.assigned_to
 ), recipients as (
  select e.id,e.title,coalesce(e.assigned_to,au.user_id) user_id from escalations e
  cross join public.admin_users au where e.assigned_to is null or au.user_id=e.assigned_to
 ), inserted as (
  insert into public.admin_notifications(user_id,alert_id,notification_type,title,body)
  select user_id,id,'alert_escalated','Operations alert escalated',title || ' requires attention.' from recipients
  returning id
 ) select count(*) into v_count from inserted;
 return v_count;
end; $$;
revoke all on function private.escalate_jam_operations_alerts_internal() from public,anon,authenticated;
do $$ begin
 if not exists(select 1 from cron.job where jobname='jam-operations-alert-escalation') then
  perform cron.schedule('jam-operations-alert-escalation','*/5 * * * *','select private.escalate_jam_operations_alerts_internal();');
 end if;
end $$;
comment on table public.admin_notifications is 'Private in-app Control Room notifications for JAM administrators; no external messages are sent.';
