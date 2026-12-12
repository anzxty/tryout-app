-- The free plan gets one attempt at its tryout (Tryout SKD #1).
-- An unfinished attempt is continued (one open attempt per tryout is already enforced by the
-- attempts_one_in_progress index); once it is finished, a free user cannot start the tryout again.
-- Paid plans retake any of their tryouts, including #1. Admins have no limit.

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
  if public.my_plan() = 'gratis' and not public.is_admin()
     and exists (select 1 from public.attempts a
                 where a.user_id = new.user_id and a.tryout_id = t.id and a.status = 'finished') then
    raise exception 'free_attempt_used' using errcode = 'P0001',
      hint = 'The free plan includes one attempt. Upgrade to retake this tryout.';
  end if;
  new.started_at := now();
  new.deadline := now() + make_interval(mins => t.duration_minutes);
  new.title := t.title;
  return new;
end;
$$;
