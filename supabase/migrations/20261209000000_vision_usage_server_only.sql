-- Hardens the logo-check counter from 20261208000000_vision_usage.sql.
--
-- Before: claim_vision_scans took the limits as arguments and any signed-in user could call it
-- through the data API, so a user could pass huge limits, or simply call it repeatedly, and use up
-- the shared allowance, switching logo detection off for everyone.
-- Now: the limits are fixed here, and only the app's server (service_role, the secret key) can call it.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.

drop function public.claim_vision_scans(integer, integer, integer);

-- Reserves `wanted` images (1-4) for today if that stays within both limits, which keep logo
-- detection under Google Cloud Vision's free 1,000 images a month. Returns `wanted`, or 0 when a
-- limit would be passed. Days are counted in UTC.
create function public.claim_vision_scans(wanted integer)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  daily_limit constant integer := 60;
  monthly_limit constant integer := 900;
  today date := (now() at time zone 'utc')::date;
  used_today integer;
  used_month integer;
begin
  if wanted is null or wanted < 1 or wanted > 4 then
    return 0;
  end if;

  -- One claim at a time, so two requests can't both squeeze past the limit.
  perform pg_advisory_xact_lock(hashtext('claim_vision_scans'));

  select coalesce(sum(images), 0) into used_month
  from public.vision_usage
  where day >= date_trunc('month', today)::date;

  select coalesce(max(images), 0) into used_today from public.vision_usage where day = today;

  if used_today + wanted > daily_limit or used_month + wanted > monthly_limit then
    return 0;
  end if;

  insert into public.vision_usage (day, images) values (today, wanted)
  on conflict (day) do update set images = public.vision_usage.images + excluded.images;

  return wanted;
end;
$$;

revoke execute on function public.claim_vision_scans(integer) from public, anon, authenticated;
grant execute on function public.claim_vision_scans(integer) to service_role;
