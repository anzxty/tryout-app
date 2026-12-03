-- APPLY ONLY AFTER the app version with submit_attempt() is live on Vercel.
-- The older app finished attempts by writing the score from the browser; this blocks that,
-- so a score can only come from submit_attempt() in the database.

drop policy "Users can update their own open attempt" on public.attempts;

create policy "Users can update their own open attempt"
  on public.attempts for update to authenticated
  using ((select auth.uid()) = user_id and status = 'in_progress')
  with check ((select auth.uid()) = user_id and status = 'in_progress' and total is null and subtests is null);
