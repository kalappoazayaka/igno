-- Difficulty and skipping a task.
--
-- ws_sessions.difficulty: how strict the pass line is ('easy' | 'normal' | 'hard'). The
-- candidate picks it and can change it at any time; only the igno-workday function writes it
-- (the client still has no write privilege on ws_sessions). It moves only what counts as a
-- pass: the competency scores are worked out the same way in every mode.
--
-- ws_skips: a task the candidate moved past without a pass, after at least one REVISE. The
-- task is closed there and counts on the certificate with the grading of the submission
-- named in submission_id (the last one before the skip). The lead's advice is kept with it.
-- Same rules as the other ws_* tables: RLS on, owner-only SELECT, explicit deny policies for
-- writes, backed by revoked privileges; only the function writes, with the service role.

alter table public.ws_sessions
  add column difficulty text not null default 'normal' check (difficulty in ('easy', 'normal', 'hard'));

-- The process log gains two kinds of entry: a skipped task and a changed setting
alter table public.ws_events drop constraint if exists ws_events_category_check;
alter table public.ws_events add constraint ws_events_category_check check (
  category in ('CLOCK_IN', 'BRIEF', 'QUESTION', 'SUBMIT', 'REVIEW', 'TWIST', 'IGNIUM', 'SKIP', 'SETTING')
);

create table public.ws_skips (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.ws_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id text not null,
  submission_id uuid not null references public.ws_submissions (id) on delete cascade,
  attempt smallint not null check (attempt between 1 and 50),
  virtual_time text not null check (virtual_time ~ '^\d{2}:\d{2}$'),
  advice jsonb not null,
  created_at timestamptz not null default now(),
  unique (session_id, task_id)
);
create index ws_skips_session_idx on public.ws_skips (session_id, created_at);
create index ws_skips_user_idx on public.ws_skips (user_id);

alter table public.ws_skips enable row level security;

create policy "ws_skips owner select" on public.ws_skips
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_skips no client insert" on public.ws_skips
  for insert to authenticated with check (false);
create policy "ws_skips no client update" on public.ws_skips
  for update to authenticated using (false) with check (false);
create policy "ws_skips no client delete" on public.ws_skips
  for delete to authenticated using (false);

revoke all on public.ws_skips from anon, authenticated;
grant select on public.ws_skips to authenticated;
grant all on public.ws_skips to service_role;
