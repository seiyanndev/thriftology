-- Thriftology database. Run once in Supabase: SQL Editor > New query > paste this file > Run.
--
-- The app's server routes reach these tables with the signed-in user's own token, so every table
-- has row-level security: a user can only see and change their own rows. Prices are whole
-- centavos (485000 = PHP 4,850).

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  currency char(3) not null default 'PHP' check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  brand text not null check (char_length(brand) between 1 and 120),
  name text not null check (char_length(name) between 1 and 160),
  category text not null check (char_length(category) between 1 and 60),
  color text check (char_length(color) <= 60),
  size text check (char_length(size) <= 30),
  bought_price_cents integer not null check (bought_price_cents between 0 and 100000000),
  asking_price_cents integer not null check (asking_price_cents between 0 and 100000000),
  sold_price_cents integer check (sold_price_cents between 0 and 100000000),
  status text not null default 'draft' check (status in ('draft', 'listed', 'sold')),
  sold_at timestamptz,
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Soft delete, so a mistaken delete can be undone later.
  deleted_at timestamptz
);

create index items_user_created_idx on public.items (user_id, created_at desc) where deleted_at is null;
create index items_user_status_idx on public.items (user_id, status) where deleted_at is null;

create table public.item_photos (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  storage_path text not null unique,
  position smallint not null check (position >= 0),
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes >= 0),
  width smallint check (width > 0),
  height smallint check (height > 0),
  created_at timestamptz not null default now(),
  -- The file must live under its owner's folder for this item.
  constraint item_photos_path_matches_owner
    check (storage_path like 'users/' || user_id || '/items/' || item_id || '/%')
);

create index item_photos_item_idx on public.item_photos (item_id, position);

-- ---------------------------------------------------------------------------------------------
-- Rules that used to live in the API
-- ---------------------------------------------------------------------------------------------

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger items_touch_updated_at before update on public.items
  for each row execute function public.touch_updated_at();

-- Marking an item sold records the sale date and, unless given, sells it at the asking price.
-- Moving it back to listed or draft clears the sale.
create function public.sync_item_sale() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'sold' then
    new.sold_at := coalesce(new.sold_at, now());
    new.sold_price_cents := coalesce(new.sold_price_cents, new.asking_price_cents);
  else
    new.sold_at := null;
    new.sold_price_cents := null;
  end if;
  return new;
end;
$$;

create trigger items_sync_sale before insert or update on public.items
  for each row execute function public.sync_item_sale();

-- At most 4 photos per item, matching the scan dialog.
create function public.enforce_photo_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.item_photos where item_id = new.item_id) >= 4 then
    raise exception 'This item already has 4 photos. Delete one first.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger item_photos_enforce_limit before insert on public.item_photos
  for each row execute function public.enforce_photo_limit();

-- Every new account gets a profile, named from Google when available.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 80))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that already exist get their profile now.
insert into public.profiles (id, display_name)
select id, left(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'), 80)
from auth.users
on conflict (id) do nothing;

-- Trigger functions are never called directly.
revoke execute on function public.touch_updated_at(), public.sync_item_sale(),
  public.enforce_photo_limit(), public.handle_new_user() from public, anon, authenticated;

-- Dashboard numbers for the signed-in user. tz (e.g. 'Asia/Manila') decides when "this month" starts.
create function public.stats_summary(tz text default 'UTC') returns json
language sql stable security invoker set search_path = '' as $$
  with bounds as (
    select
      date_trunc('month', now() at time zone tz) at time zone tz as month_start,
      (date_trunc('month', now() at time zone tz) + interval '1 month') at time zone tz as month_end
  ),
  mine as (
    select * from public.items where user_id = (select auth.uid()) and deleted_at is null
  )
  select json_build_object(
    'currency', coalesce((select currency from public.profiles where id = (select auth.uid())), 'PHP'),
    'inventory_value_cents', coalesce(sum(m.asking_price_cents) filter (where m.status <> 'sold'), 0),
    'items_in_stock', count(m.id) filter (where m.status <> 'sold'),
    'average_margin', round(avg(
      case when coalesce(m.sold_price_cents, m.asking_price_cents) > 0
        then (coalesce(m.sold_price_cents, m.asking_price_cents) - m.bought_price_cents)::numeric
             / coalesce(m.sold_price_cents, m.asking_price_cents)
      end), 4),
    'sales_this_month_cents', coalesce(sum(m.sold_price_cents)
      filter (where m.status = 'sold' and m.sold_at >= b.month_start and m.sold_at < b.month_end), 0),
    'items_sold_this_month', count(m.id)
      filter (where m.status = 'sold' and m.sold_at >= b.month_start and m.sold_at < b.month_end),
    'month_starts_at', b.month_start
  )
  from bounds b
  left join mine m on true
  group by b.month_start, b.month_end;
$$;

revoke execute on function public.stats_summary(text) from public, anon;
grant execute on function public.stats_summary(text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Row-level security: only your own rows
-- ---------------------------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.item_photos enable row level security;

revoke all on public.profiles, public.items, public.item_photos from anon;

create policy "Own profile: read" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Own profile: update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Own items" on public.items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Own photos: read" on public.item_photos
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own photos: add" on public.item_photos
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.items i
      where i.id = item_id and i.user_id = (select auth.uid()) and i.deleted_at is null
    )
  );
create policy "Own photos: delete" on public.item_photos
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------------------------
-- Storage: the private item-photos bucket, files under users/<your id>/...
-- ---------------------------------------------------------------------------------------------

create policy "Own item photos: upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
create policy "Own item photos: view" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
create policy "Own item photos: delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
