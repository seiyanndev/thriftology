-- Keeps logo detection inside Google Cloud Vision's free tier (1,000 images a month).
-- The app asks claim_vision_scans() before every call to Google; it counts images across all
-- users and refuses once the daily or monthly limit is reached, so Google is never called beyond it.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.

create table public.vision_usage (
  day date primary key,
  images integer not null default 0 check (images >= 0)
);

-- Nobody reads or writes this table directly; only the function below does.
alter table public.vision_usage enable row level security;
revoke all on public.vision_usage from anon, authenticated;

-- Reserves `wanted` images for today if that stays within both limits. Returns how many were
-- granted: `wanted`, or 0 when a limit would be passed. Days are counted in UTC.
create function public.claim_vision_scans(wanted integer, daily_limit integer, monthly_limit integer)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  used_today integer;
  used_month integer;
begin
  if wanted < 1 or wanted > 4 then
    return 0;
  end if;

  -- One claim at a time, so two users can't both squeeze past the limit.
  perform pg_advisory_xact_lock(hashtext('claim_vision_scans'));

  select coalesce(sum(images), 0) into used_month
  from public.vision_usage
  where day >= date_trunc('month', today)::date;

  select coalesce(images, 0) into used_today from public.vision_usage where day = today;
  used_today := coalesce(used_today, 0);

  if used_today + wanted > daily_limit or used_month + wanted > monthly_limit then
    return 0;
  end if;

  insert into public.vision_usage (day, images) values (today, wanted)
  on conflict (day) do update set images = public.vision_usage.images + excluded.images;

  return wanted;
end;
$$;

revoke execute on function public.claim_vision_scans(integer, integer, integer) from public, anon;
grant execute on function public.claim_vision_scans(integer, integer, integer) to authenticated;
