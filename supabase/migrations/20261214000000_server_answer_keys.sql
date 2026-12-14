-- Answers stay on the server.
--
-- ws_exam_attempts: the entrance exam, answered one question at a time through igno-workday
-- (POST exam/answer). The answer key never reaches the page: each reply carries the feedback
-- for the question just answered, and the attempt keeps the picks so session/start can take
-- the score from here instead of from the page. An attempt is used by at most one session.
-- Same rules as the other ws_* tables: RLS on, owner-only SELECT, explicit deny policies for
-- writes, backed by revoked privileges; only the function writes, with the service role.
--
-- ws_sessions.lowest_difficulty: the easiest difficulty the session has been set to. Easy
-- shows helpers (a trap option taken out, the sales tables' marked-up views), so a session
-- that was ever on easy cannot be certified as harder than that. Written only by the function.
--
-- ws_submissions: gradings of submissions that were sent back (REVISE) lose the answer they
-- carried (rows to pick, the expected figure), the way igno-workday now stores them.

create table public.ws_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id text not null check (
    track_id in (
      'uiux', 'brand', 'content',
      'sales-b2b', 'sales-retail',
      'admin-finance', 'admin-fpa', 'admin-hr', 'admin-ga',
      'mkt-performance', 'mkt-brand', 'mkt-crm', 'mkt-agency'
    )
  ),
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  -- How many questions are answered: the function only appends from the count it read
  answered smallint not null default 0 check (answered between 0 and 20),
  used_session_id uuid references public.ws_sessions (id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index ws_exam_attempts_user_idx on public.ws_exam_attempts (user_id, created_at);
create unique index ws_exam_attempts_session_idx on public.ws_exam_attempts (used_session_id)
  where used_session_id is not null;

alter table public.ws_exam_attempts enable row level security;

create policy "ws_exam_attempts owner select" on public.ws_exam_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "ws_exam_attempts no client insert" on public.ws_exam_attempts
  for insert to authenticated with check (false);
create policy "ws_exam_attempts no client update" on public.ws_exam_attempts
  for update to authenticated using (false) with check (false);
create policy "ws_exam_attempts no client delete" on public.ws_exam_attempts
  for delete to authenticated using (false);

revoke all on public.ws_exam_attempts from anon, authenticated;
grant select on public.ws_exam_attempts to authenticated;
grant all on public.ws_exam_attempts to service_role;

alter table public.ws_sessions
  add column lowest_difficulty text check (lowest_difficulty in ('easy', 'normal', 'hard'));
update public.ws_sessions set lowest_difficulty = difficulty where lowest_difficulty is null;

update public.ws_submissions
set grading = jsonb_set(
  grading,
  '{salesEval}',
  ((grading -> 'salesEval')
    - 'groundTruthTargetIds' - 'targetHits' - 'targetMissed' - 'targetFalsePositives'
    - 'expectedRoiPct' - 'expectedValue' - 'formulaNote')
  || jsonb_build_object(
    'summaryLine',
    regexp_replace(coalesce(grading -> 'salesEval' ->> 'summaryLine', ''), '\s*\(정답[^)]*\)|정답 [+-]?[0-9.,]+%?', '', 'g')
  )
)
where verdict = 'REVISE' and grading ? 'salesEval' and jsonb_typeof(grading -> 'salesEval') = 'object';

-- The ROI line used to name the expected figure ("정답 +52.0%"): take it out of the checks
-- of sent-back submissions and of the process log's submit entries
update public.ws_submissions
set grading = jsonb_set(
  grading,
  '{checks}',
  (
    select coalesce(jsonb_agg(
      case
        when c ->> 'code' = 'roi'
          then jsonb_set(c, '{message}', to_jsonb(regexp_replace(c ->> 'message', '\s*\(정답[^)]*\)', '', 'g')))
        else c
      end
      order by ord
    ), '[]'::jsonb)
    from jsonb_array_elements(grading -> 'checks') with ordinality as t(c, ord)
  )
)
where verdict = 'REVISE' and jsonb_typeof(grading -> 'checks') = 'array' and grading -> 'checks' @> '[{"code": "roi"}]';

update public.ws_events
set detail = regexp_replace(detail, '\s*\(정답[^)]*\)', '', 'g')
where category = 'SUBMIT' and detail ~ '\(정답 [+-]?[0-9]';
