insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('salon-gallery', 'salon-gallery', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Salon owners can upload gallery photos" on storage.objects;
create policy "Salon owners can upload gallery photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'salon-gallery'
    and public.has_salon_role((storage.foldername(name))[1]::uuid, array['owner'::public.salon_role])
  );

drop policy if exists "Salon owners can update gallery photos" on storage.objects;
create policy "Salon owners can update gallery photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'salon-gallery'
    and public.has_salon_role((storage.foldername(name))[1]::uuid, array['owner'::public.salon_role])
  )
  with check (
    bucket_id = 'salon-gallery'
    and public.has_salon_role((storage.foldername(name))[1]::uuid, array['owner'::public.salon_role])
  );

drop policy if exists "Salon owners can delete gallery photos" on storage.objects;
create policy "Salon owners can delete gallery photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'salon-gallery'
    and public.has_salon_role((storage.foldername(name))[1]::uuid, array['owner'::public.salon_role])
  );
