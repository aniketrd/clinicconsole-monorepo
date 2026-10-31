-- Private buckets; files are read through signed URLs. See plan 04.
-- No delete rule: replacing a file is allowed, removing one isn't.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('hospital-logos', 'hospital-logos', false, 5242880,
   array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']),
  ('verification-docs', 'verification-docs', false, 5242880,
   array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);

-- Writes need an active hospital, so suspended hospitals stay read-only.
create function private.can_write_files(p_folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.hospital_members m
      join public.hospitals h on h.id = m.hospital_id
     where m.hospital_id::text = p_folder and m.user_id = (select auth.uid())
       and m.status = 'active' and m.role in ('owner', 'admin') and h.status = 'active'
  )
$$;

create policy "members read logos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'hospital-logos'
    and (storage.foldername(name))[1] in (select id::text from private.my_hospital_ids() id)
  );
create policy "admins add logos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'hospital-logos' and private.can_write_files((storage.foldername(name))[1]));
create policy "admins replace logos" on storage.objects
  for update to authenticated
  using (bucket_id = 'hospital-logos' and private.can_write_files((storage.foldername(name))[1]))
  with check (bucket_id = 'hospital-logos' and private.can_write_files((storage.foldername(name))[1]));

create policy "admins read verification docs" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] in (select id::text from private.my_admin_hospital_ids() id)
  );
create policy "admins add verification docs" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'verification-docs' and private.can_write_files((storage.foldername(name))[1]));
create policy "admins replace verification docs" on storage.objects
  for update to authenticated
  using (bucket_id = 'verification-docs' and private.can_write_files((storage.foldername(name))[1]))
  with check (bucket_id = 'verification-docs' and private.can_write_files((storage.foldername(name))[1]));

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_hospital_ids(), private.my_display_hospital_ids(),
  private.my_admin_hospital_ids(), private.my_note_hospital_ids(), private.my_role(uuid),
  private.local_today(text), private.session_summary(public.sessions),
  private.age_of(date, smallint, date), private.can_write_files(text) to authenticated;
