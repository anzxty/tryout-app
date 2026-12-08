-- Pre-launch hardening, found by the stress test.
--
-- 1. Attempts: after an attempt starts, the player may change only its answers and current question,
--    and only until the deadline (plus one minute for the last save). Before this, a user could point
--    an open attempt at a paid tryout (then read its answer key in the review) or move the deadline.
-- 2. Answers are capped in size.
-- 3. The demo "payment" functions are gone: they granted plans and tryout slots without paying.

-- 1. Column privileges: insert only what the app sends (the clock and title are set by attempts_set_clock),
--    update only the answers and the current question.
revoke insert, update on public.attempts from anon, authenticated;
grant insert (tryout_id, title, started_at, deadline, answers, current_index) on public.attempts to authenticated;
grant update (answers, current_index) on public.attempts to authenticated;

drop policy if exists "Users can update their own open attempt" on public.attempts;
create policy "Users can update their own open attempt" on public.attempts
  for update to authenticated
  using (
    (select auth.uid()) = user_id
    and status = 'in_progress'
    and now() <= deadline + interval '1 minute'
    and public.require_active_session()
  )
  with check (
    (select auth.uid()) = user_id
    and status = 'in_progress'
    and total is null
    and subtests is null
  );

-- 2. A full tryout's answers are a few kilobytes; 32 KB leaves plenty of room.
alter table public.attempts
  add constraint attempts_answers_size check (octet_length(answers::text) <= 32768);

-- 3. Payments are granted only by fulfil_order (service role, after Midtrans confirms).
drop function if exists public.demo_activate_plan(text);
drop function if exists public.demo_buy_tryout();
