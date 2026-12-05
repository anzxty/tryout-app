-- Tryout tambahan are bought as slots: "Beli soal" pays Rp 15.000 for one extra tryout without choosing one.
-- A user with N paid slots can open the first N published Tryout tambahan, in publish order
-- (published_at, then number). A slot bought before any extra tryout is published opens the next one
-- as soon as it is published. Published tryouts are never unpublished, so ownership never moves.
-- Replaces the per-tryout purchases from 0011 (which held no data).

drop function public.demo_buy_tryout(text);
drop table public.tryout_purchases;

alter table public.orders drop constraint orders_item_check;
alter table public.orders drop column tryout_id;
alter table public.orders add column item text not null default 'plan' check (item in ('plan', 'tryout_tambahan'));
alter table public.orders add constraint orders_item_plan_check check ((item = 'plan') = (plan is not null));

-- Paid Tryout tambahan slots of the caller.
create function public.my_extra_slots()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.orders o
  where o.user_id = (select auth.uid()) and o.item = 'tryout_tambahan' and o.status = 'paid';
$$;
revoke execute on function public.my_extra_slots() from public, anon;
grant execute on function public.my_extra_slots() to authenticated;

create or replace function public.can_open_tryout(p_tryout text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tryouts t
    where t.id = p_tryout
      and (
        public.is_admin()
        or (t.min_plan = 'tambahan' and t.status = 'published'
            and (select count(*) from public.tryouts t2
                 where t2.min_plan = 'tambahan' and t2.status = 'published'
                   and (t2.published_at, t2.number) <= (t.published_at, t.number)) <= public.my_extra_slots())
        or (t.min_plan <> 'tambahan'
            and public.plan_rank(public.my_plan()) >= public.plan_rank(t.min_plan))
      )
  );
$$;

-- Published Tryout tambahan in unlock order, which of them the caller can open, and their slot count.
create function public.get_extra_tryouts()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with list as (
    select t.id, t.number, t.title,
           row_number() over (order by t.published_at, t.number) as rank
    from public.tryouts t
    where t.min_plan = 'tambahan' and t.status = 'published'
  )
  select jsonb_build_object(
    'slots', public.my_extra_slots(),
    'admin', public.is_admin(),
    'tryouts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', l.id, 'number', l.number, 'title', l.title,
        'owned', public.is_admin() or l.rank <= public.my_extra_slots()
      ) order by l.rank)
      from list l
    ), '[]'::jsonb)
  );
$$;
revoke execute on function public.get_extra_tryouts() from public, anon;
grant execute on function public.get_extra_tryouts() to authenticated;

-- DEMO ONLY: one Tryout tambahan slot after the simulated payment. Returns the caller's slot count.
-- Replace with the payment-gateway webhook when real payments go live, then drop this function.
create function public.demo_buy_tryout()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  insert into public.orders (user_id, item, amount, status, provider, paid_at)
  values (uid, 'tryout_tambahan', 15000, 'paid', 'demo', now());
  return public.my_extra_slots();
end;
$$;
revoke execute on function public.demo_buy_tryout() from public, anon;
grant execute on function public.demo_buy_tryout() to authenticated;
