-- Full per-customer JAM Rewards balances for the Control Room.
-- SECURITY INVOKER is deliberate: the rewards_ledger RLS policies ensure
-- admins see all customers while ordinary customers can only see their own.
create or replace function public.get_rewards_balance_summary()
returns table (customer_id uuid, points_balance bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select rl.customer_id, coalesce(sum(rl.points_delta), 0)::bigint as points_balance
  from public.rewards_ledger rl
  group by rl.customer_id;
$$;

revoke all on function public.get_rewards_balance_summary() from public;
grant execute on function public.get_rewards_balance_summary() to authenticated;

comment on function public.get_rewards_balance_summary() is
  'Returns per-customer JAM Rewards ledger balances, respecting caller RLS. JAM admins see all customers; customers see only their own ledger balance.';
