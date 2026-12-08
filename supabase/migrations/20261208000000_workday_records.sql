-- Workday records: the server's own copy of a simulated workday.
--
-- The igno-workday Edge Function is the only writer. It verifies the caller's JWT, grades
-- with fixed rules and writes with the service role (which bypasses RLS). The page can read
-- its own rows and nothing else; it cannot insert, change or delete any of them, so the
-- process log, verdicts, scores, XP and certificates cannot be edited from the browser.
--
-- Every table has RLS on with a policy for each of SELECT, INSERT, UPDATE and DELETE:
-- owner-only reads (auth.uid() = user_id) and explicit "false" policies for writes, backed by
-- revoked write privileges. Guests use Supabase anonymous sign-in, so they are
-- `authenticated` with their own auth.uid() like everyone else.

-- ---------- Sessions ----------
create table public.ws_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id text not null check (track_id in ('uiux', 'brand', 'content', 'sales-b2b', 'sales-retail')),
  candidate_name text not null check (char_length(candidate_name) between 1 and 20),
  exam jsonb not null,
  starting_level smallint not null check (starting_level between 1 and 4),
  starting_xp integer not null check (starting_xp between 0 and 1000),
  twist_after_step smallint not null check (twist_after_step between 1 and 3),
  twist_minute smallint not null check (twist_minute between 0 and 540),
  twist_unlocked boolean not null default false,
  twist_acknowledged boolean not null default false,
  virtual_minute smallint not null default 2 check (virtual_minute between 0 and 540),
  status text not null default 'active' check (status in ('active', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index ws_sessions_user_idx on public.ws_sessions (user_id, created_at desc);

-- ---------- Process log ----------
create table public.ws_events (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.ws_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  category text not null check (category in ('CLOCK_IN', 'BRIEF', 'QUESTION', 'SUBMIT', 'REVIEW', 'TWIST', 'IGNIUM')),
  task_id text,
  virtual_time text not null check (virtual_time ~ '^\d{2}:\d{2}$'),
  stage_label text not null check (char_length(stage_label) <= 120),
  title text not null check (char_length(title) <= 300),
  detail text not null default '' check (char_length(detail) <= 2000),
  status text check (status in ('PASS', 'PENDING', 'REVISE')),
  -- 'server': recorded by the function as it happened; 'candidate': a note the candidate wrote
  source text not null default 'server' check (source in ('server', 'candidate'))
);
create index ws_events_session_idx on public.ws_events (session_id, id);

-- ---------- Submissions and their grading ----------
create table public.ws_submissions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.ws_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id text not null,
  attempt smallint not null check (attempt between 1 and 50),
  level smallint not null check (level between 1 and 4),
  virtual_time text not null,
  answer jsonb not null,
  grading jsonb not null,
  review jsonb not null,
  verdict text not null check (verdict in ('PASS', 'REVISE')),
  created_at timestamptz not null default now(),
  unique (session_id, task_id, attempt)
);
create index ws_submissions_session_idx on public.ws_submissions (session_id, created_at);

-- ---------- Questions to the lead ----------
create table public.ws_messages (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.ws_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id text not null,
  role text not null check (role in ('candidate', 'lead')),
  content text not null check (char_length(content) <= 2000),
  tagged_hint text,
  virtual_time text not null,
  model_used text,
  created_at timestamptz not null default now()
);
create index ws_messages_session_idx on public.ws_messages (session_id, id);

-- ---------- Certificates (one per session, looked up by code through the function) ----------
create table public.ws_certificates (
  code text primary key check (code ~ '^IGN(-[0-9A-HJKMNP-TV-Z]{4}){4}$'),
  session_id uuid not null unique references public.ws_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  candidate_name text not null,
  track_id text not null,
  overall_grade text not null check (overall_grade in ('S', 'A+', 'A', 'B+')),
  average_scores jsonb not null,
  report jsonb not null,
  issued_at timestamptz not null default now()
);
create index ws_certificates_user_idx on public.ws_certificates (user_id);

-- ---------- Rate limits (function only) ----------
create table public.ws_rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, window_start)
);

-- ---------- RLS: owner reads, no client writes ----------
alter table public.ws_sessions enable row level security;
alter table public.ws_events enable row level security;
alter table public.ws_submissions enable row level security;
alter table public.ws_messages enable row level security;
alter table public.ws_certificates enable row level security;
alter table public.ws_rate_limits enable row level security;

create policy "ws_sessions owner select" on public.ws_sessions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_sessions no client insert" on public.ws_sessions
  for insert to authenticated with check (false);
create policy "ws_sessions no client update" on public.ws_sessions
  for update to authenticated using (false) with check (false);
create policy "ws_sessions no client delete" on public.ws_sessions
  for delete to authenticated using (false);

create policy "ws_events owner select" on public.ws_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_events no client insert" on public.ws_events
  for insert to authenticated with check (false);
create policy "ws_events no client update" on public.ws_events
  for update to authenticated using (false) with check (false);
create policy "ws_events no client delete" on public.ws_events
  for delete to authenticated using (false);

create policy "ws_submissions owner select" on public.ws_submissions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_submissions no client insert" on public.ws_submissions
  for insert to authenticated with check (false);
create policy "ws_submissions no client update" on public.ws_submissions
  for update to authenticated using (false) with check (false);
create policy "ws_submissions no client delete" on public.ws_submissions
  for delete to authenticated using (false);

create policy "ws_messages owner select" on public.ws_messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_messages no client insert" on public.ws_messages
  for insert to authenticated with check (false);
create policy "ws_messages no client update" on public.ws_messages
  for update to authenticated using (false) with check (false);
create policy "ws_messages no client delete" on public.ws_messages
  for delete to authenticated using (false);

create policy "ws_certificates owner select" on public.ws_certificates
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_certificates no client insert" on public.ws_certificates
  for insert to authenticated with check (false);
create policy "ws_certificates no client update" on public.ws_certificates
  for update to authenticated using (false) with check (false);
create policy "ws_certificates no client delete" on public.ws_certificates
  for delete to authenticated using (false);

-- Rate-limit counters are nobody's to read: every operation is denied to clients
create policy "ws_rate_limits no client select" on public.ws_rate_limits
  for select to anon, authenticated using (false);
create policy "ws_rate_limits no client insert" on public.ws_rate_limits
  for insert to anon, authenticated with check (false);
create policy "ws_rate_limits no client update" on public.ws_rate_limits
  for update to anon, authenticated using (false) with check (false);
create policy "ws_rate_limits no client delete" on public.ws_rate_limits
  for delete to anon, authenticated using (false);

-- Privileges back the policies up: clients keep SELECT on their own rows and nothing else
revoke all on public.ws_sessions, public.ws_events, public.ws_submissions, public.ws_messages,
  public.ws_certificates, public.ws_rate_limits from anon, authenticated;
grant select on public.ws_sessions, public.ws_events, public.ws_submissions, public.ws_messages,
  public.ws_certificates to authenticated;
grant all on public.ws_sessions, public.ws_events, public.ws_submissions, public.ws_messages,
  public.ws_certificates, public.ws_rate_limits to service_role;

-- ---------- Rate limiting ----------
-- One fixed window per bucket. Returns true while the bucket is within p_max for the window.
create or replace function public.ws_take_rate_limit(p_bucket text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.ws_rate_limits as r (bucket, window_start, hits)
  values (p_bucket, v_start, 1)
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  -- Old windows are cleared now and then, so the table stays small
  if random() < 0.02 then
    delete from public.ws_rate_limits where window_start < now() - interval '2 days';
  end if;
  return v_hits <= p_max;
end;
$$;

revoke all on function public.ws_take_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.ws_take_rate_limit(text, integer, integer) to service_role;
