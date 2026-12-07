-- Real QRIS payments through Midtrans (Core API). The browser never marks an order paid:
-- create_order (signed-in user) only makes a pending order with a price computed here;
-- the server (service_role) records the Midtrans charge and settles the order after asking
-- Midtrans itself (status API) or receiving a signed notification. fulfil_order is idempotent.

alter table public.orders
  add column provider_ref text,
  add column qr_url text,
  add column expires_at timestamptz,
  add column provider_status text;

-- One Midtrans transaction never settles two orders.
create unique index orders_provider_ref_key on public.orders (provider, provider_ref) where provider_ref is not null;

-- A pending order for a plan upgrade or one Tryout tambahan slot. Returns {id, amount, item, plan}.
create function public.create_order(p_item text, p_plan text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_plan text;
  prices constant jsonb := '{"gratis": 0, "persiapan": 50000, "lengkap": 100000}';
  extra_price constant integer := 15000;
  v_amount integer;
  v_id uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_item = 'plan' then
    if p_plan is null or p_plan not in ('persiapan', 'lengkap') then
      raise exception 'invalid plan: %', p_plan;
    end if;
    select up.plan into current_plan from public.user_plans up where up.user_id = uid;
    current_plan := coalesce(current_plan, 'gratis');
    if public.plan_rank(current_plan) >= public.plan_rank(p_plan) then
      raise exception 'Paket % sudah aktif', current_plan using errcode = 'P0001';
    end if;
    v_amount := (prices ->> p_plan)::int - (prices ->> current_plan)::int;
  elsif p_item = 'tryout_tambahan' then
    p_plan := null;
    v_amount := extra_price;
  else
    raise exception 'invalid item: %', p_item;
  end if;

  -- Older unpaid orders of this user are abandoned once a new one is made.
  update public.orders set status = 'expired'
  where user_id = uid and status = 'pending' and provider = 'midtrans';

  insert into public.orders (user_id, item, plan, amount, status, provider)
  values (uid, p_item, p_plan, v_amount, 'pending', 'midtrans')
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'amount', v_amount, 'item', p_item, 'plan', p_plan);
end;
$$;
revoke execute on function public.create_order(text, text) from public, anon;
grant execute on function public.create_order(text, text) to authenticated;

-- Server only: stores the Midtrans charge on a pending order.
create function public.attach_charge(p_order uuid, p_ref text, p_qr_url text, p_expires timestamptz)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.orders
  set provider_ref = p_ref, qr_url = p_qr_url, expires_at = p_expires, provider_status = 'pending'
  where id = p_order and status = 'pending';
$$;
revoke execute on function public.attach_charge(uuid, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.attach_charge(uuid, text, text, timestamptz) to service_role;

-- Server only: applies a Midtrans status to an order. p_status is our own mapping:
-- 'paid', 'expired', 'failed' or 'pending'. Paying grants the plan (only upward) or, for a
-- Tryout tambahan, nothing more (my_extra_slots counts paid orders). Returns the order's status.
create function public.fulfil_order(p_order uuid, p_ref text, p_status text, p_provider_status text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'order not found' using errcode = 'P0002';
  end if;

  update public.orders set provider_status = p_provider_status where id = o.id;
  if o.status <> 'pending' and not (o.status = 'expired' and p_status = 'paid') then
    return o.status; -- already settled (a repeated notification changes nothing)
  end if;

  if p_status = 'paid' then
    update public.orders
    set status = 'paid', paid_at = now(), provider_ref = coalesce(p_ref, provider_ref)
    where id = o.id;
    if o.item = 'plan' then
      insert into public.user_plans (user_id, plan, activated_at, updated_at)
      values (o.user_id, o.plan, now(), now())
      on conflict (user_id) do update
        set plan = excluded.plan, activated_at = excluded.activated_at, updated_at = now()
        where public.plan_rank(public.user_plans.plan) < public.plan_rank(excluded.plan);
    end if;
    return 'paid';
  elsif p_status in ('expired', 'failed') and o.status = 'pending' then
    update public.orders set status = p_status where id = o.id;
    return p_status;
  end if;
  return o.status;
end;
$$;
revoke execute on function public.fulfil_order(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.fulfil_order(uuid, text, text, text) to service_role;
