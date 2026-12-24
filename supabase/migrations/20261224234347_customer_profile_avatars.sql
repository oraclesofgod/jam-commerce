-- Account-owned profile photos. The object path is always <auth.uid()>/profile-<version>.<ext>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jam-customer-media',
  'jam-customer-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Customers read their own profile photos"
on storage.objects for select
to authenticated
using (
  bucket_id = 'jam-customer-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Customers upload their own profile photos"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'jam-customer-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Customers update their own profile photos"
on storage.objects for update
to authenticated
using (
  bucket_id = 'jam-customer-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'jam-customer-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Customers delete their own profile photos"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'jam-customer-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
