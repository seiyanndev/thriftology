-- Lets users reorder the photos of their own items. Only the position column can change;
-- a photo's file, owner and item stay fixed.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.

create policy "Own photos: reorder" on public.item_photos
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke update on public.item_photos from authenticated;
grant update (position) on public.item_photos to authenticated;
