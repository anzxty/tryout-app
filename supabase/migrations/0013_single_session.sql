-- One device per account (admins exempt): the newest login wins.
-- After every sign-in the app calls end_other_sessions(), which deletes the account's other
-- auth sessions (their refresh tokens go with them). The old device is signed out on its next
-- request: the middleware's getUser() gets session_not_found, and database writes for an exam
-- check require_active_session(), because PostgREST only checks the token's signature.

-- Deletes the caller's other sessions. Returns how many were removed. Admins keep all sessions.
create function public.end_other_sessions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  removed integer;
begin
  if uid is null or sid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if public.is_admin() then
    return 0;
  end if;
  delete from auth.sessions s where s.user_id = uid and s.id <> sid;
  get diagnostics removed = row_count;
  return removed;
end;
$$;
revoke execute on function public.end_other_sessions() from public, anon;
grant execute on function public.end_other_sessions() to authenticated;

-- True while the caller's session still exists; raises 'session_ended' once another login ended it.
-- Raises instead of returning false so a blocked UPDATE fails loudly instead of changing 0 rows.
create function public.require_active_session()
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
  ) then
    return true;
  end if;
  raise exception 'session_ended' using errcode = 'P0001',
    hint = 'Akun ini masuk di perangkat lain.';
end;
$$;
revoke execute on function public.require_active_session() from public, anon;
grant execute on function public.require_active_session() to authenticated;

-- Exam writes need a live session.
drop policy "Users can start their own attempt" on public.attempts;
create policy "Users can start their own attempt"
  on public.attempts for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'in_progress' and public.require_active_session());

drop policy "Users can update their own open attempt" on public.attempts;
create policy "Users can update their own open attempt"
  on public.attempts for update to authenticated
  using ((select auth.uid()) = user_id and status = 'in_progress' and public.require_active_session())
  with check ((select auth.uid()) = user_id and status = 'in_progress' and total is null and subtests is null);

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
  perform public.require_active_session();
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

create or replace function public.submit_attempt(p_attempt uuid, p_answers jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.attempts;
  t public.tryouts;
  v_answers jsonb;
  v_sub jsonb;
  v_total integer;
  v_max integer;
  v_passed boolean;
begin
  perform public.require_active_session();
  select * into a from public.attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then
    raise exception 'attempt not found' using errcode = 'P0002';
  end if;
  if a.status = 'finished' then
    return jsonb_build_object('id', a.id, 'total', a.total);
  end if;
  select * into t from public.tryouts where id = a.tryout_id;
  if not found then
    raise exception 'tryout % not found', a.tryout_id;
  end if;

  v_answers := case
    when p_answers is not null and jsonb_typeof(p_answers) = 'object' and now() <= a.deadline + interval '1 minute'
      then p_answers
    else a.answers
  end;

  with scored as (
    select q.subtes,
           v_answers -> q.id ->> 'choice' as choice,
           case when q.subtes = 'TKP'
                then (select max((o ->> 'points')::int) from jsonb_array_elements(q.options) o)
                else t.correct_points end as maxp,
           case when (v_answers -> q.id ->> 'choice') is null then 0
                when q.subtes = 'TKP'
                  then coalesce((select (o ->> 'points')::int from jsonb_array_elements(q.options) o
                                 where o ->> 'label' = v_answers -> q.id ->> 'choice'), 0)
                when v_answers -> q.id ->> 'choice' = q.correct then t.correct_points
                else 0 end as pts
    from public.questions q
    where q.tryout_id = t.id
  ), agg as (
    select subtes,
           sum(pts)::int score, sum(maxp)::int max,
           count(*) filter (where choice is null)::int blank,
           count(*) filter (where choice is not null and pts = maxp)::int correct,
           count(*) filter (where choice is not null and pts < maxp)::int wrong
    from scored group by subtes
  ), rows as (
    select s.subtes, coalesce(agg.score, 0) score, coalesce(agg.max, 0) max,
           (t.thresholds ->> s.subtes)::int threshold,
           coalesce(agg.correct, 0) correct, coalesce(agg.wrong, 0) wrong, coalesce(agg.blank, 0) blank
    from (values ('TWK'), ('TIU'), ('TKP')) s(subtes) left join agg using (subtes)
  )
  select jsonb_object_agg(subtes, jsonb_build_object(
           'subtes', subtes, 'score', score, 'max', max, 'threshold', threshold,
           'passed', score >= threshold, 'correct', correct, 'wrong', wrong, 'blank', blank)),
         sum(score)::int, sum(max)::int, bool_and(score >= threshold)
  into v_sub, v_total, v_max, v_passed
  from rows;

  update public.attempts
  set status = 'finished', answers = v_answers, finished_at = least(now(), a.deadline),
      total = v_total, max_total = v_max, passed = v_passed, subtests = v_sub
  where id = a.id;

  return jsonb_build_object('id', a.id, 'total', v_total);
end;
$$;
