-- JAM Rewards: auditable, append-only ledger foundation.
-- Earning and redemption deliberately remain disabled until programme terms are approved.
create table if not exists public.rewards_program_settings (
  id boolean primary key default true check (id = true),
  program_name text not null default 'JAM Rewards',
  program_active boolean not null default false,
  earning_enabled boolean not null default false,
  redemption_enabled boolean not null default false,
  terms_version text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

insert into public.rewards_program_settings (id, program_name, program_active, earning_enabled, redemption_enabled)
values (true, 'JAM Rewards', false, false, false)
on conflict (id) do nothing;

create table if not exists public.rewards_ledger (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(id) on delete restrict,
  points_delta bigint not null check (points_delta <> 0),
  event_type text not null check (event_type in ('earn','redeem','adjustment','expiry','reversal')),
  description text not null,
  reference_type text,
  reference_id text,
  idempotency_key text not null unique,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint rewards_ledger_event_sign check (
    (event_type in ('earn','adjustment') and points_delta > 0)
    or (event_type in ('redeem','expiry') and points_delta < 0)
    or event_type = 'reversal'
  )
);

create index if not exists rewards_ledger_customer_created_idx
  on public.rewards_ledger (customer_id, created_at desc);

alter table public.rewards_program_settings enable row level security;
alter table public.rewards_ledger enable row level security;

drop policy if exists "Customers can read own rewards ledger" on public.rewards_ledger;
create policy "Customers can read own rewards ledger"
  on public.rewards_ledger for select to authenticated
  using (customer_id = (select auth.uid()));

drop policy if exists "JAM admins can read all rewards ledger" on public.rewards_ledger;
create policy "JAM admins can read all rewards ledger"
  on public.rewards_ledger for select to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "Authenticated users can read rewards programme status" on public.rewards_program_settings;
create policy "Authenticated users can read rewards programme status"
  on public.rewards_program_settings for select to authenticated
  using (true);

-- No client-side writes: ledger entries are created only by trusted server-side operations.
revoke insert, update, delete, truncate, references, trigger on public.rewards_ledger from anon, authenticated;
revoke insert, update, delete on public.rewards_program_settings from anon, authenticated;
grant select on public.rewards_ledger, public.rewards_program_settings to authenticated;

create or replace function public.get_my_rewards_balance()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(sum(rl.points_delta), 0)::bigint
  from public.rewards_ledger rl
  where rl.customer_id = (select auth.uid());
$$;

revoke all on function public.get_my_rewards_balance() from public;
grant execute on function public.get_my_rewards_balance() to authenticated;

create or replace function public.prevent_rewards_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'JAM Rewards ledger entries are immutable';
end;
$$;

drop trigger if exists rewards_ledger_immutable on public.rewards_ledger;
create trigger rewards_ledger_immutable
before update or delete on public.rewards_ledger
for each row execute function public.prevent_rewards_ledger_mutation();

comment on table public.rewards_ledger is 'Append-only JAM Rewards points ledger. Client-side mutations are intentionally prohibited.';
comment on table public.rewards_program_settings is 'JAM Rewards programme controls. All earning and redemption switches default to disabled.';
