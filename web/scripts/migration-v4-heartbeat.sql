-- V4 Migration: Keep-alive heartbeat
-- Applied 2026-12-28 to project qcnzmklnascmhivsjyqz (AI_DEV).
--
-- A daily GitHub Actions job (.github/workflows/supabase-heartbeat.yml) calls
-- ping_heartbeat() so the free-tier Supabase project registers write activity
-- and is not paused for inactivity. Do not drop these objects.

-- 1. Heartbeat table (single row, id = 1)
create table if not exists public.heartbeat (
  id        integer primary key,
  last_ping timestamptz not null default now()
);

-- 2. RLS on, deliberately with no policies.
--    The table is therefore unreachable through PostgREST; the only way
--    to touch it is ping_heartbeat(), which is security definer.
alter table public.heartbeat enable row level security;

-- 3. Upsert the row and return it
create or replace function public.ping_heartbeat()
returns public.heartbeat
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.heartbeat;
begin
  insert into public.heartbeat as h (id, last_ping)
  values (1, now())
  on conflict (id) do update set last_ping = now()
  returning h.* into result;

  return result;
end;
$$;

-- 4. Only the anon role (the key used by CI) may call it
revoke execute on function public.ping_heartbeat() from public;
grant execute on function public.ping_heartbeat() to anon;
