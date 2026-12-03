-- Tryout attempts: the in-progress exam, the latest result and the history all come from this table,
-- so they are the same on every browser/device.

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tryout_id text not null,
  title text not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'finished')),
  answers jsonb not null default '{}'::jsonb,
  current_index integer not null default 0 check (current_index >= 0),
  started_at timestamptz not null default now(),
  deadline timestamptz not null,
  finished_at timestamptz,
  total integer,
  max_total integer,
  passed boolean,
  subtests jsonb,
  updated_at timestamptz not null default now(),
  constraint finished_has_score check (
    status = 'in_progress'
    or (finished_at is not null and total is not null and max_total is not null and passed is not null and subtests is not null)
  )
);

-- At most one open attempt per user per tryout.
create unique index attempts_one_in_progress on public.attempts (user_id, tryout_id) where status = 'in_progress';
create index attempts_user_finished_idx on public.attempts (user_id, finished_at desc) where status = 'finished';

alter table public.attempts enable row level security;

create policy "Users can read their own attempts"
  on public.attempts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can start their own attempt"
  on public.attempts for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'in_progress');

-- Only open attempts can change; a finished attempt is locked.
create policy "Users can update their own open attempt"
  on public.attempts for update to authenticated
  using ((select auth.uid()) = user_id and status = 'in_progress')
  with check ((select auth.uid()) = user_id);

-- No delete policy: history cannot be removed from the app.

-- Keep updated_at current.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger attempts_touch_updated_at
  before update on public.attempts
  for each row execute function public.touch_updated_at();
