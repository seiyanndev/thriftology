-- Lets the scheduled GitHub Action (.github/workflows/keep-supabase-awake.yml) touch the database
-- every few days, so Supabase doesn't pause the free project for inactivity.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.

create function public.keepalive() returns timestamptz
language sql stable security invoker set search_path = '' as $$
  select now();
$$;

-- Callable with the public key; it reads no data, only returns the database's clock.
revoke execute on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
