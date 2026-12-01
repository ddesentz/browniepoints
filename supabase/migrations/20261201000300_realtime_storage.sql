-- Realtime: clients subscribe to achievement and redemption changes (RLS still applies).
alter publication supabase_realtime add table public.achievements, public.redemptions;

-- Storage: optional achievement photos, private, foldered by couple:
--   achievement-photos/<couple_id>/<uuid>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'achievement-photos',
  'achievement-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/heic', 'image/webp']
)
on conflict (id) do nothing;

create policy "couple reads achievement photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'achievement-photos'
    and (storage.foldername(name))[1] = (select private.current_couple_id())::text
  );

create policy "couple uploads achievement photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'achievement-photos'
    and (storage.foldername(name))[1] = (select private.current_couple_id())::text
    and owner_id = (select auth.uid())::text
  );

create policy "uploader deletes own achievement photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'achievement-photos'
    and owner_id = (select auth.uid())::text
  );
