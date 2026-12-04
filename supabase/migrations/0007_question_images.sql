-- Images for questions (e.g. TIU figural), uploaded from Bank Soal as part of a ZIP.
-- Public bucket: the exam reads them through public URLs. Only admins can add or remove files.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('question-images', 'question-images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "question images: admin insert" on storage.objects;
create policy "question images: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'question-images' and (select public.is_admin()));

drop policy if exists "question images: admin delete" on storage.objects;
create policy "question images: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'question-images' and (select public.is_admin()));

-- Delete needs to see the row first; let admins select inside this bucket only.
drop policy if exists "question images: admin select" on storage.objects;
create policy "question images: admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'question-images' and (select public.is_admin()));
