-- Plan 26: Account and Hospital Settings.
-- * Staff records carry an optional mobile; member_update_self takes fields as jsonb and a
--   rename also renames the person's doctor record.
-- * Hospitals carry optional registration numbers (HFR ID, Clinical Establishment reg. no.).
-- * Closing a hospital needs a developer's sign-off: owners request (and may withdraw) a
--   closure; a developer closes it with private.dev_close_hospital. public.hospital_close goes.

alter table public.hospital_members
  add column phone text check (phone ~ '^[6-9][0-9]{9}$');

alter table public.hospitals
  add column hfr_id text check (char_length(hfr_id) <= 40),
  add column cea_reg_no text check (char_length(cea_reg_no) <= 60),
  add column close_requested_at timestamptz,
  add column close_requested_by uuid references auth.users on delete restrict;
create index hospitals_close_requested_by_idx on public.hospitals (close_requested_by);

-- Your own staff record: full_name (required when sent) and phone (blank clears it).
drop function public.member_update_self(uuid, text);
create function public.member_update_self(p_hospital uuid, p_fields jsonb)
returns public.hospital_members language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles() || 'display'::public.member_role);
  v_row public.hospital_members;
  v_key text;
begin
  perform private.hit('write', 120, interval '1 minute');
  select * into v_row from public.hospital_members where id = v_member for update;

  for v_key in select jsonb_object_keys(coalesce(p_fields, '{}'::jsonb)) loop
    case v_key
      when 'full_name' then v_row.full_name := private.clean_text(p_fields ->> v_key, 'full_name', 120, true);
      when 'phone' then v_row.phone := private.clean_phone(p_fields ->> v_key, false);
      else perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;

  update public.hospital_members set full_name = v_row.full_name, phone = v_row.phone
   where id = v_member
  returning * into v_row;
  -- Keep the doctor record's name in step (the doctor edit already renames the staff record).
  update public.doctors set full_name = v_row.full_name
   where member_id = v_member and full_name is distinct from v_row.full_name;
  return v_row;
end $$;
revoke execute on function public.member_update_self(uuid, jsonb) from public, anon;
grant execute on function public.member_update_self(uuid, jsonb) to authenticated, service_role;

create or replace function public.hospital_update(p_hospital uuid, p_fields jsonb)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_row public.hospitals;
  v_old_window smallint;
  v_key text;
begin
  perform private.require_role(p_hospital, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  v_row := private.lock_hospital(p_hospital);
  v_old_window := v_row.booking_window_days;

  for v_key in select jsonb_object_keys(p_fields) loop
    case v_key
      when 'name' then v_row.name := private.clean_text(p_fields ->> v_key, 'name', 120, true);
      when 'name_local' then v_row.name_local := private.clean_local_names(p_fields -> v_key);
      when 'city' then v_row.city := private.clean_text(p_fields ->> v_key, 'city', 200, true);
      when 'phone' then v_row.phone := private.clean_phone(p_fields ->> v_key);
      when 'type' then v_row.type := (p_fields ->> v_key)::public.hospital_type;
      when 'address_line' then v_row.address_line := private.clean_text(p_fields ->> v_key, 'address_line', 300);
      when 'state' then v_row.state := private.clean_text(p_fields ->> v_key, 'state', 200);
      when 'pin' then v_row.pin := private.clean_pin(p_fields ->> v_key, false);
      when 'logo_path' then
        v_row.logo_path := private.clean_text(p_fields ->> v_key, 'logo_path', 200);
        if v_row.logo_path is not null and v_row.logo_path not like p_hospital::text || '/%' then
          perform private.fail('invalid_path');
        end if;
      when 'time_zone' then
        v_row.time_zone := private.clean_text(p_fields ->> v_key, 'time_zone', 200, true);
        if not exists (select 1 from pg_catalog.pg_timezone_names where name = v_row.time_zone) then
          perform private.fail('invalid_time_zone');
        end if;
      when 'languages' then
        v_row.languages := array(select jsonb_array_elements_text(p_fields -> v_key));
        if cardinality(v_row.languages) = 0 or not v_row.languages <@ array['en', 'hi', 'mr'] then
          perform private.fail('invalid_languages');
        end if;
      when 'booking_window_days' then
        v_row.booking_window_days := private.latin_digits(p_fields ->> v_key)::smallint;
        if v_row.booking_window_days not between 1 and 90 then
          perform private.fail('invalid_booking_window');
        end if;
      when 'late_arrival_gap' then
        v_row.late_arrival_gap := private.latin_digits(p_fields ->> v_key)::smallint;
        if v_row.late_arrival_gap not between 0 and 20 then
          perform private.fail('invalid_late_arrival_gap');
        end if;
      -- Plan 26: registration numbers, typed text only (no ABDM lookup).
      when 'hfr_id' then v_row.hfr_id := private.clean_text(p_fields ->> v_key, 'hfr_id', 40);
      when 'cea_reg_no' then v_row.cea_reg_no := private.clean_text(p_fields ->> v_key, 'cea_reg_no', 60);
      else
        perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;

  update public.hospitals set
    name = v_row.name, name_local = v_row.name_local, city = v_row.city, phone = v_row.phone,
    type = v_row.type, address_line = v_row.address_line, state = v_row.state, pin = v_row.pin,
    logo_path = v_row.logo_path, time_zone = v_row.time_zone, languages = v_row.languages,
    booking_window_days = v_row.booking_window_days, late_arrival_gap = v_row.late_arrival_gap,
    hfr_id = v_row.hfr_id, cea_reg_no = v_row.cea_reg_no
  where id = p_hospital
  returning * into v_row;

  if v_row.booking_window_days <> v_old_window then
    perform private.generate_sessions(p_hospital);
  end if;
  return v_row;
end $$;

-- An owner asks to close; the hospital keeps working until a developer closes it.
create function public.hospital_request_close(p_hospital uuid, p_confirm_name text)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_row public.hospitals;
begin
  perform private.require_role(p_hospital, array['owner']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  v_row := private.lock_hospital(p_hospital);

  if btrim(normalize(coalesce(p_confirm_name, ''), nfc)) <> v_row.name then
    perform private.fail('name_mismatch');
  end if;
  if v_row.close_requested_at is not null then return v_row; end if;

  update public.hospitals set close_requested_at = now(), close_requested_by = auth.uid()
   where id = p_hospital
  returning * into v_row;
  return v_row;
end $$;

create function public.hospital_withdraw_close(p_hospital uuid)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_row public.hospitals;
begin
  perform private.require_role(p_hospital, array['owner']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  perform private.lock_hospital(p_hospital);

  update public.hospitals set close_requested_at = null, close_requested_by = null
   where id = p_hospital
  returning * into v_row;
  return v_row;
end $$;
revoke execute on function public.hospital_request_close(uuid, text) from public, anon;
grant execute on function public.hospital_request_close(uuid, text) to authenticated, service_role;
revoke execute on function public.hospital_withdraw_close(uuid) from public, anon;
grant execute on function public.hospital_withdraw_close(uuid) to authenticated, service_role;

-- Developers only (supabase db query --linked), after checking with the owner. Only an open
-- request can be closed; the requester is recorded as closed_by.
create function private.dev_close_hospital(p_hospital uuid)
returns public.hospitals language plpgsql set search_path = '' as $$
declare
  v_row public.hospitals;
begin
  v_row := private.lock_hospital(p_hospital);
  if v_row.close_requested_at is null then perform private.fail('no_close_request'); end if;
  if v_row.status = 'closed' then return v_row; end if;

  update public.hospitals set status = 'closed', closed_at = now(), closed_by = v_row.close_requested_by
   where id = p_hospital
  returning * into v_row;
  return v_row;
end $$;
revoke execute on function private.dev_close_hospital(uuid) from public, anon, authenticated;

drop function public.hospital_close(uuid, text);
