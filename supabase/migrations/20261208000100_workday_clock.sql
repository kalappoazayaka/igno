-- The workday clock runs on the server: one virtual minute per 45 real seconds from
-- clock_at, on top of virtual_minute. Both are reset together whenever the function moves
-- the clock, so log times never come from the page.
alter table public.ws_sessions add column clock_at timestamptz not null default now();
