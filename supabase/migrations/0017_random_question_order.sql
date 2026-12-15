-- Every attempt gets its own random question order, so two people taking the same tryout side by
-- side see different questions at the same number. The order keeps the subtest blocks of the real
-- CAT (TWK, then TIU, then TKP) and shuffles the questions inside each block. It is chosen by the
-- database when the attempt starts and stored on it, so a reload or another device shows the same
-- order, and the review numbers questions the way the player saw them.

alter table public.attempts add column if not exists question_order text[];

-- Set by attempts_set_clock only: it is not in the columns users may insert or update (migration 0015).

-- security definer: the shuffle reads the question ids, which users cannot read (questions RLS).
-- A trigger function cannot be called on its own, only when an attempt is inserted.
create or replace function public.attempts_set_clock()
returns trigger
language plpgsql
security definer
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
  if public.my_plan() = 'gratis' and not public.is_admin()
     and exists (select 1 from public.attempts a
                 where a.user_id = new.user_id and a.tryout_id = t.id and a.status = 'finished') then
    raise exception 'free_attempt_used' using errcode = 'P0001',
      hint = 'The free plan includes one attempt. Upgrade to retake this tryout.';
  end if;
  new.started_at := now();
  new.deadline := now() + make_interval(mins => t.duration_minutes);
  new.title := t.title;
  new.question_order := array(
    select q.id from public.questions q
    where q.tryout_id = t.id
    order by case q.subtes when 'TWK' then 1 when 'TIU' then 2 else 3 end, random()
  );
  return new;
end;
$$;

revoke execute on function public.attempts_set_clock() from public, anon, authenticated;

-- The review lists questions in the attempt's order (older attempts without one keep the tryout's order).
create or replace function public.get_attempt_review(p_attempt uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', q.id, 'subtes', q.subtes, 'subtopic', q.subtopic, 'stem', q.stem, 'image_url', q.image_url,
    'options', q.options, 'correct', q.correct, 'explanation', q.explanation, 'quick_tip', q.quick_tip
  ) order by array_position(a.question_order, q.id) nulls last, q.position), '[]'::jsonb)
  from public.attempts a
  join public.questions q on q.tryout_id = a.tryout_id
  where a.id = p_attempt and a.user_id = (select auth.uid()) and a.status = 'finished';
$$;
