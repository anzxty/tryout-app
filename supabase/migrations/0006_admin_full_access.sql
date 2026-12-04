-- Admins get every plan without a user_plans row.
-- my_plan() is the caller's effective plan; the tryout checks use it instead of reading user_plans.
-- Admin status is never written into user_plans: removing someone from admins takes the access away
-- again, and a plan they really bought is still there.

create function public.my_plan()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_admin() then 'lengkap'
    else coalesce((select up.plan from public.user_plans up where up.user_id = (select auth.uid())), 'gratis')
  end;
$$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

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
  if public.plan_rank(public.my_plan()) < public.plan_rank(t.min_plan) then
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

-- The insert policy already requires new.user_id = auth.uid(), so my_plan() is the inserting user's plan.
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
  if public.plan_rank(public.my_plan()) < public.plan_rank(t.min_plan) then
    raise exception 'plan required: %', t.min_plan using errcode = '42501';
  end if;
  new.started_at := now();
  new.deadline := now() + make_interval(mins => t.duration_minutes);
  new.title := t.title;
  return new;
end;
$$;
