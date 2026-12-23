-- Fixes from the December 2026 stress test. Works with both the previous and the new app code:
-- new parameters have defaults.

-- 1. Orders: one at a time per user, reuse of the open payment page, and an hourly limit.
--    p_reuse: a refresh or second tab gets the same order back, so it cannot be paid twice.
drop function public.create_order(text, text);
create function public.create_order(p_item text, p_plan text default null, p_reuse boolean default false)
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
  max_per_hour constant integer := 20;
  v_amount integer;
  o public.orders;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  perform public.require_active_session();
  -- Requests of the same user wait for each other.
  perform pg_advisory_xact_lock(hashtextextended('create_order:' || uid::text, 0));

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

  if p_reuse then
    select * into o from public.orders x
    where x.user_id = uid and x.provider = 'midtrans' and x.status = 'pending'
      and x.item = p_item and x.plan is not distinct from p_plan and x.amount = v_amount
      and ((x.qr_url is not null and x.expires_at > now() + interval '10 minutes')
           -- Another tab is creating the payment page right now.
           or (x.qr_url is null and x.created_at > now() - interval '30 seconds'))
    order by x.created_at desc limit 1;
    if found then
      return jsonb_build_object('id', o.id, 'amount', o.amount, 'item', o.item, 'plan', o.plan,
                                'reused', true, 'pay_url', o.qr_url, 'expires_at', o.expires_at);
    end if;
  end if;

  if (select count(*) from public.orders x
      where x.user_id = uid and x.provider = 'midtrans' and x.created_at > now() - interval '1 hour') >= max_per_hour then
    raise exception 'too_many_orders' using errcode = 'P0001';
  end if;

  -- Older unpaid orders of this user are abandoned once a new one is made (a late payment still counts).
  update public.orders set status = 'expired'
  where user_id = uid and status = 'pending' and provider = 'midtrans';

  insert into public.orders (user_id, item, plan, amount, status, provider)
  values (uid, p_item, p_plan, v_amount, 'pending', 'midtrans')
  returning * into o;

  return jsonb_build_object('id', o.id, 'amount', v_amount, 'item', p_item, 'plan', p_plan, 'reused', false);
end;
$$;
revoke execute on function public.create_order(text, text, boolean) from public, anon;
grant execute on function public.create_order(text, text, boolean) to authenticated;

-- 2. Settling: the paid amount must cover the order, and money Midtrans received always counts,
--    also on an order we had marked failed. provider_status 'amount_mismatch' and 'paid_duplicate'
--    mark orders that need a look (a refund) in the Midtrans dashboard.
drop function public.fulfil_order(uuid, text, text, text);
create function public.fulfil_order(p_order uuid, p_ref text, p_status text, p_provider_status text, p_amount numeric default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  v_duplicate boolean := false;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'order not found' using errcode = 'P0002';
  end if;
  if o.status = 'paid' then
    return 'paid'; -- already settled (a repeated or late notification changes nothing)
  end if;

  if p_status = 'paid' then
    if p_amount is not null and p_amount < o.amount then
      update public.orders set provider_status = 'amount_mismatch' where id = o.id;
      return o.status;
    end if;
    if o.item = 'plan' then
      v_duplicate := exists (select 1 from public.user_plans up
                             where up.user_id = o.user_id and public.plan_rank(up.plan) >= public.plan_rank(o.plan));
      insert into public.user_plans (user_id, plan, activated_at, updated_at)
      values (o.user_id, o.plan, now(), now())
      on conflict (user_id) do update
        set plan = excluded.plan, activated_at = excluded.activated_at, updated_at = now()
        where public.plan_rank(public.user_plans.plan) < public.plan_rank(excluded.plan);
    end if;
    update public.orders
    set status = 'paid', paid_at = now(), provider_ref = coalesce(p_ref, provider_ref),
        provider_status = case when v_duplicate then 'paid_duplicate' else p_provider_status end
    where id = o.id;
    return 'paid';
  end if;

  update public.orders
  set provider_status = p_provider_status,
      status = case when o.status = 'pending' and p_status in ('expired', 'failed') then p_status else o.status end
  where id = o.id
  returning status into o.status;
  return o.status;
end;
$$;
revoke execute on function public.fulfil_order(uuid, text, text, text, numeric) from public, anon, authenticated;
grant execute on function public.fulfil_order(uuid, text, text, text, numeric) to service_role;

-- 3. One device: only the newest login counts, also when its browser never called end_other_sessions().
create or replace function public.require_active_session()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.is_admin() or exists (
    select 1 from auth.sessions s
    where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid and s.user_id = auth.uid()
      and not exists (select 1 from auth.sessions n where n.user_id = s.user_id and n.created_at > s.created_at)
  ) then
    return true;
  end if;
  raise exception 'session_ended' using errcode = 'P0001',
    hint = 'Akun ini masuk di perangkat lain.';
end;
$$;

-- Practice needs a live session too, like the exam.
create or replace function public.get_practice_answer(p_question text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  perform public.require_active_session();
  if public.plan_rank(public.my_plan()) < public.plan_rank('lengkap') then
    raise exception 'plan required: lengkap' using errcode = '42501';
  end if;

  select jsonb_build_object('id', q.id, 'options', q.options, 'correct', q.correct,
                            'explanation', q.explanation, 'quick_tip', q.quick_tip)
  into r
  from public.questions q
  join public.tryouts t on t.id = q.tryout_id and t.status = 'published' and t.min_plan <> 'tambahan'
  where q.id = p_question;
  return r;
end;
$$;

create or replace function public.get_practice_questions(p_subtes text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  perform public.require_active_session();
  if public.plan_rank(public.my_plan()) < public.plan_rank('lengkap') then
    raise exception 'plan required: lengkap' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', q.id, 'subtes', q.subtes, 'subtopic', q.subtopic, 'stem', q.stem, 'image_url', q.image_url,
      'tryout_number', t.number,
      'options', (select jsonb_agg(jsonb_build_object('label', o ->> 'label', 'text', o ->> 'text') order by o ->> 'label')
                  from jsonb_array_elements(q.options) o)
    ) order by t.number, q.position)
    from public.questions q
    join public.tryouts t on t.id = q.tryout_id and t.status = 'published' and t.min_plan <> 'tambahan'
    where q.subtes = upper(p_subtes)
  ), '[]'::jsonb);
end;
$$;

-- 4. Second lock behind row level security: browsers keep only the table rights the app uses.
revoke all on public.admins, public.orders, public.questions, public.tryouts, public.user_plans, public.profiles, public.attempts from anon;
grant select on public.tryouts to anon;
revoke insert, update, delete, truncate, references, trigger
  on public.admins, public.orders, public.questions, public.tryouts, public.user_plans, public.profiles from authenticated;
grant delete on public.questions to authenticated; -- admins delete unused questions (RLS checks is_admin)
-- Not insert/update here: that would also remove the column rights from migration 0015.
revoke delete, truncate, references, trigger on public.attempts from authenticated;
