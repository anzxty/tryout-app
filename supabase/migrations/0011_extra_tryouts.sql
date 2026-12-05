-- Tryout tambahan: Tryout SKD #14 and up, sold one by one (Rp 15.000 each) to any plan.
-- They are marked min_plan = 'tambahan' and open only for users who bought them (and admins).
-- They are not part of any plan and not part of Latihan per Kategori.

alter table public.tryouts drop constraint tryouts_min_plan_check;
alter table public.tryouts add constraint tryouts_min_plan_check
  check (min_plan in ('gratis', 'persiapan', 'lengkap', 'tambahan'));

-- An order is either a plan or one extra tryout.
alter table public.orders alter column plan drop not null;
alter table public.orders drop constraint orders_plan_check;
alter table public.orders add constraint orders_plan_check check (plan in ('persiapan', 'lengkap'));
alter table public.orders add column tryout_id text references public.tryouts (id);
alter table public.orders add constraint orders_item_check check ((plan is null) <> (tryout_id is null));

create table public.tryout_purchases (
  user_id uuid not null references auth.users (id) on delete cascade,
  tryout_id text not null references public.tryouts (id),
  order_id uuid not null references public.orders (id),
  created_at timestamptz not null default now(),
  primary key (user_id, tryout_id)
);
create index tryout_purchases_tryout_id_idx on public.tryout_purchases (tryout_id);
create index tryout_purchases_order_id_idx on public.tryout_purchases (order_id);
create index orders_tryout_id_idx on public.orders (tryout_id);

alter table public.tryout_purchases enable row level security;
create policy "Users can read their own tryout purchases"
  on public.tryout_purchases for select to authenticated
  using ((select auth.uid()) = user_id);
-- No insert/update/delete policies: purchases are only written by demo_buy_tryout (later: the payment webhook).

-- Whether the caller may open a tryout: admins always; extra tryouts when bought; others by plan.
create function public.can_open_tryout(p_tryout text)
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
        or (t.min_plan = 'tambahan'
            and exists (select 1 from public.tryout_purchases p
                        where p.tryout_id = t.id and p.user_id = (select auth.uid())))
        or (t.min_plan <> 'tambahan'
            and public.plan_rank(public.my_plan()) >= public.plan_rank(t.min_plan))
      )
  );
$$;
revoke execute on function public.can_open_tryout(text) from public, anon;
grant execute on function public.can_open_tryout(text) to authenticated;

create or replace function public.get_tryout(p_tryout text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t public.tryouts;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into t from public.tryouts where id = p_tryout and status = 'published';
  if not found then
    return null;
  end if;
  if not public.can_open_tryout(t.id) then
    raise exception 'plan required: %', t.min_plan using errcode = '42501';
  end if;

  return jsonb_build_object(
    'id', t.id, 'number', t.number, 'title', t.title, 'min_plan', t.min_plan,
    'duration_minutes', t.duration_minutes, 'thresholds', t.thresholds, 'correct_points', t.correct_points,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'subtes', q.subtes, 'subtopic', q.subtopic, 'stem', q.stem, 'image_url', q.image_url,
        'options', (select jsonb_agg(jsonb_build_object('label', o ->> 'label', 'text', o ->> 'text') order by o ->> 'label')
                    from jsonb_array_elements(q.options) o)
      ) order by q.position)
      from public.questions q where q.tryout_id = t.id
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.attempts_set_clock()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  t public.tryouts;
begin
  select * into t from public.tryouts where id = new.tryout_id and status = 'published';
  if not found then
    raise exception 'tryout % is not available', new.tryout_id using errcode = '42501';
  end if;
  if not public.can_open_tryout(t.id) then
    raise exception 'plan required: %', t.min_plan using errcode = '42501';
  end if;
  new.started_at := now();
  new.deadline := now() + make_interval(mins => t.duration_minutes);
  new.title := t.title;
  return new;
end;
$$;

-- DEMO ONLY: buys one extra tryout after the simulated payment and records a 'demo' order.
-- Replace with the payment-gateway webhook when real payments go live, then drop this function.
create function public.demo_buy_tryout(p_tryout text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  price constant integer := 15000;
  v_order uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.tryouts where id = p_tryout and status = 'published' and min_plan = 'tambahan') then
    raise exception 'Tryout tambahan % tidak tersedia', p_tryout;
  end if;
  -- Serialise per user so a double click cannot pay twice.
  perform pg_advisory_xact_lock(hashtext(uid::text || p_tryout));
  if exists (select 1 from public.tryout_purchases where user_id = uid and tryout_id = p_tryout) then
    return p_tryout;
  end if;

  insert into public.orders (user_id, tryout_id, amount, status, provider, paid_at)
  values (uid, p_tryout, price, 'paid', 'demo', now())
  returning id into v_order;
  insert into public.tryout_purchases (user_id, tryout_id, order_id) values (uid, p_tryout, v_order);
  return p_tryout;
end;
$$;
revoke execute on function public.demo_buy_tryout(text) from public, anon;
grant execute on function public.demo_buy_tryout(text) to authenticated;

-- Uploads: #1 Gratis, #2–#6 Persiapan, #7–#13 Lengkap, #14 and up Tryout tambahan.
create or replace function public.import_tryout(
  p_number integer, p_rows jsonb, p_twk integer, p_tiu integer, p_tkp integer,
  p_minutes integer, p_thresholds jsonb, p_correct_points integer default 5
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text := 'skd-' || p_number;
  have record;
  dupes jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_number < 1 then
    raise exception 'Nomor tryout tidak valid';
  end if;
  if exists (select 1 from public.tryouts where number = p_number) then
    raise exception 'Tryout SKD #% sudah ada. Batalkan drafnya dulu untuk mengunggah ulang.', p_number;
  end if;

  select count(*) filter (where x ->> 'subtes' = 'TWK') twk,
         count(*) filter (where x ->> 'subtes' = 'TIU') tiu,
         count(*) filter (where x ->> 'subtes' = 'TKP') tkp,
         count(*) total
  into have
  from jsonb_array_elements(p_rows) x;
  if have.twk <> p_twk or have.tiu <> p_tiu or have.tkp <> p_tkp or have.total <> p_twk + p_tiu + p_tkp then
    raise exception 'Satu tryout harus berisi % TWK, % TIU, % TKP (file: % TWK, % TIU, % TKP)',
      p_twk, p_tiu, p_tkp, have.twk, have.tiu, have.tkp;
  end if;

  with r as (
    select x, public.question_fingerprint(x ->> 'stem', x -> 'options', x ->> 'image_url') fp
    from jsonb_array_elements(p_rows) x
  )
  select jsonb_agg((x ->> 'row')::int order by (x ->> 'row')::int) into dupes
  from r
  where exists (select 1 from public.questions q where q.fingerprint = r.fp)
     or (select count(*) from r r2 where r2.fp = r.fp) > 1;
  if dupes is not null then
    return jsonb_build_object('duplicates', dupes);
  end if;

  insert into public.tryouts (id, number, title, min_plan, status, duration_minutes, thresholds, correct_points)
  values (v_id, p_number, 'Tryout SKD #' || p_number,
          case when p_number = 1 then 'gratis' when p_number <= 6 then 'persiapan'
               when p_number <= 13 then 'lengkap' else 'tambahan' end,
          'draft', p_minutes, p_thresholds, p_correct_points);

  insert into public.questions (subtes, subtopic, stem, options, correct, explanation, quick_tip, image_url, fingerprint, tryout_id, position)
  select x ->> 'subtes', x ->> 'subtopic', x ->> 'stem', x -> 'options', nullif(x ->> 'correct', ''),
         coalesce(x ->> 'explanation', ''), coalesce(x ->> 'quick_tip', ''), nullif(x ->> 'image_url', ''),
         public.question_fingerprint(x ->> 'stem', x -> 'options', x ->> 'image_url'), v_id,
         row_number() over (order by case x ->> 'subtes' when 'TWK' then 1 when 'TIU' then 2 else 3 end, (x ->> 'row')::int)
  from jsonb_array_elements(p_rows) x;

  return jsonb_build_object('id', v_id);
end;
$$;

-- Latihan per Kategori: only questions from plan tryouts (#1–#13), not from bought extra tryouts.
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
