-- Plans and orders live in the database so an account has the same plan on every browser/device.

-- 1. Backfill profiles for any auth user that is missing one.
insert into public.profiles (id, full_name)
select u.id, u.raw_user_meta_data ->> 'full_name'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- 2. One row per user with their current plan. No row = 'gratis'.
create table public.user_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'gratis' check (plan in ('gratis', 'persiapan', 'lengkap')),
  activated_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.user_plans enable row level security;

create policy "Users can read their own plan"
  on public.user_plans for select to authenticated
  using ((select auth.uid()) = user_id);
-- No insert/update/delete policies: users cannot change their plan directly.

-- 3. Payment history. provider = 'demo' for the simulated QRIS checkout.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null check (plan in ('persiapan', 'lengkap')),
  amount integer not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  provider text not null default 'demo',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index orders_user_id_idx on public.orders (user_id);

alter table public.orders enable row level security;

create policy "Users can read their own orders"
  on public.orders for select to authenticated
  using ((select auth.uid()) = user_id);

-- 4. DEMO ONLY: activates a plan after the simulated payment.
--    Only upgrades, charges the difference from the current plan, and records a 'demo' order.
--    Replace with a payment-gateway webhook (service role) when real payments go live,
--    then drop this function.
create function public.demo_activate_plan(p_plan text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_plan text;
  prices constant jsonb := '{"gratis": 0, "persiapan": 50000, "lengkap": 100000}';
  ranks constant jsonb := '{"gratis": 0, "persiapan": 1, "lengkap": 2}';
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if p_plan is null or p_plan not in ('persiapan', 'lengkap') then
    raise exception 'invalid plan: %', p_plan;
  end if;

  select up.plan into current_plan from public.user_plans up where up.user_id = uid for update;
  current_plan := coalesce(current_plan, 'gratis');

  if (ranks ->> current_plan)::int >= (ranks ->> p_plan)::int then
    return current_plan;
  end if;

  insert into public.orders (user_id, plan, amount, status, provider, paid_at)
  values (uid, p_plan, (prices ->> p_plan)::int - (prices ->> current_plan)::int, 'paid', 'demo', now());

  insert into public.user_plans (user_id, plan, activated_at, updated_at)
  values (uid, p_plan, now(), now())
  on conflict (user_id) do update
    set plan = excluded.plan, activated_at = excluded.activated_at, updated_at = now();

  return p_plan;
end;
$$;

revoke execute on function public.demo_activate_plan(text) from public, anon;
grant execute on function public.demo_activate_plan(text) to authenticated;
