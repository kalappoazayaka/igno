-- 마케팅·광고 직무군: four more tracks a workday can run on.
-- Only the list of accepted track ids changes; no table, column or policy is added, so RLS
-- stays as it is (owner-only SELECT, writes only through igno-workday with the service role).

alter table public.ws_sessions drop constraint if exists ws_sessions_track_id_check;

alter table public.ws_sessions
  add constraint ws_sessions_track_id_check check (
    track_id in (
      'uiux', 'brand', 'content',
      'sales-b2b', 'sales-retail',
      'admin-finance', 'admin-fpa', 'admin-hr', 'admin-ga',
      'mkt-performance', 'mkt-brand', 'mkt-crm', 'mkt-agency'
    )
  );
