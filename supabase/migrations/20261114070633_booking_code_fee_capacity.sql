-- Plan 16: booking codes, a consultation fee per doctor, and Done patients counting
-- toward a session's token limit.

-- Fee: whole rupees, optional; nothing about payment is recorded.
alter table public.doctors
  add column consultation_fee integer check (consultation_fee between 0 and 100000);

-- Booking code: 6 characters from the Patient ID alphabet (no I, L, O, U), unique per
-- hospital, shown as R4HX-9M.
create function private.new_booking_code()
returns text language plpgsql volatile set search_path = '' as $$
declare
  v_alphabet constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  v_bytes bytea := uuid_send(gen_random_uuid());
  v_index integer;
  v_code text := '';
begin
  foreach v_index in array array[0, 1, 2, 3, 4, 5] loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_index) & 31) + 1, 1);
  end loop;
  return v_code;
end $$;

alter table public.appointments add column booking_code text;

-- Existing bookings get codes, one at a time so each is unique within its hospital.
do $$
declare
  v_row record;
  v_code text;
begin
  for v_row in select id, hospital_id from public.appointments where booking_code is null loop
    loop
      v_code := private.new_booking_code();
      exit when not exists (
        select 1 from public.appointments where hospital_id = v_row.hospital_id and booking_code = v_code
      );
    end loop;
    update public.appointments set booking_code = v_code where id = v_row.id;
  end loop;
end $$;

alter table public.appointments
  alter column booking_code set not null,
  add constraint appointments_booking_code_check check (booking_code ~ '^[0-9A-HJKMNP-TV-Z]{6}$'),
  add constraint appointments_booking_code_key unique (hospital_id, booking_code);

create or replace function private.insert_appointment(
  p_session public.sessions, p_patient uuid, p_status public.appointment_status, p_visit_reason text,
  p_client_request_id uuid, p_actor uuid, p_action text,
  p_follow_up_of uuid default null, p_moved_from uuid default null, p_queue_key numeric default null
)
returns public.appointments language plpgsql set search_path = '' as $$
declare
  v_token integer;
  v_row public.appointments;
  v_constraint text;
begin
  update public.sessions set next_token = next_token + 1 where id = p_session.id
  returning next_token - 1 into v_token;

  -- A booking code per hospital; on the rare clash, try a fresh one (plan 16).
  loop
    begin
      insert into public.appointments (
        hospital_id, session_id, doctor_id, patient_id, token, status, visit_reason, queue_key,
        moved_from_id, follow_up_of_id, checked_in_at, booked_by, client_request_id, booking_code
      ) values (
        p_session.hospital_id, p_session.id, p_session.doctor_id, p_patient, v_token, p_status, p_visit_reason,
        p_queue_key, p_moved_from, p_follow_up_of,
        case when p_status = 'checked_in' then now() end, p_actor, p_client_request_id, private.new_booking_code()
      )
      returning * into v_row;
      exit;
    exception when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint is distinct from 'appointments_booking_code_key' then raise; end if;
    end;
  end loop;

  perform private.log_event(v_row, null, p_action, p_actor);
  return v_row;
end $$;

-- Capacity: a session is full when active and Done bookings reach its token limit.
create or replace function private.require_bookable(p_session public.sessions)
returns void language plpgsql set search_path = '' as $$
declare
  v_today date := private.hospital_today(p_session.hospital_id);
begin
  perform private.require_open(p_session);
  if p_session.session_date < v_today
     or p_session.session_date > v_today + (
       select booking_window_days from public.hospitals where id = p_session.hospital_id
     ) then
    perform private.fail('outside_booking_window');
  end if;
  if not exists (select 1 from public.doctors where id = p_session.doctor_id and is_active) then
    perform private.fail('doctor_inactive');
  end if;
  if p_session.token_limit is not null and (
    select count(*) from public.appointments
     where session_id = p_session.id and status in ('booked', 'checked_in', 'in_consultation', 'skipped', 'completed')
  ) >= p_session.token_limit then
    perform private.fail('session_full');
  end if;
end $$;

-- doctor_update accepts consultation_fee (invalid_fee).
create or replace function public.doctor_update(p_doctor uuid, p_fields jsonb)
returns public.doctors language plpgsql security definer set search_path = '' as $$
declare
  v_row public.doctors;
  v_old_name text;
  v_key text;
begin
  perform private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  select * into v_row from public.doctors where id = p_doctor for update;
  v_old_name := v_row.full_name;

  for v_key in select jsonb_object_keys(p_fields) loop
    case v_key
      when 'full_name' then v_row.full_name := private.clean_text(p_fields ->> v_key, 'full_name', 120, true);
      when 'name_local' then v_row.name_local := private.clean_local_names(p_fields -> v_key);
      when 'specialty_code' then v_row.specialty_code := private.clean_text(p_fields ->> v_key, 'specialty_code', 200);
      when 'specialty_other' then v_row.specialty_other := private.clean_text(p_fields ->> v_key, 'specialty_other', 80);
      when 'qualification' then v_row.qualification := private.clean_text(p_fields ->> v_key, 'qualification', 200);
      when 'registration_no' then v_row.registration_no := private.clean_text(p_fields ->> v_key, 'registration_no', 200);
      when 'chamber' then v_row.chamber := private.clean_text(p_fields ->> v_key, 'chamber', 40);
      when 'late_arrival_gap' then
        v_row.late_arrival_gap := private.latin_digits(p_fields ->> v_key)::smallint;
        if v_row.late_arrival_gap not between 0 and 20 then
          perform private.fail('invalid_late_arrival_gap');
        end if;
      when 'consultation_fee' then
        -- Whole rupees; blank clears it (plan 16).
        if nullif(trim(coalesce(p_fields ->> v_key, '')), '') is null then
          v_row.consultation_fee := null;
        else
          begin
            v_row.consultation_fee := private.latin_digits(p_fields ->> v_key)::integer;
          exception when invalid_text_representation or numeric_value_out_of_range then
            perform private.fail('invalid_fee');
          end;
          if v_row.consultation_fee not between 0 and 100000 then perform private.fail('invalid_fee'); end if;
        end if;
      when 'is_active' then
        v_row.is_active := (p_fields ->> v_key)::boolean;
        if not v_row.is_active then perform private.refuse_if_booked(p_doctor); end if;
      else
        perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;

  if v_row.specialty_code is not null
     and not exists (select 1 from public.specialties where code = v_row.specialty_code and is_active) then
    perform private.fail('invalid_specialty');
  end if;
  if (v_row.specialty_code = 'other' and v_row.specialty_other is null)
     or (v_row.specialty_code is distinct from 'other' and v_row.specialty_other is not null) then
    perform private.fail('invalid_specialty');
  end if;

  update public.doctors set
    full_name = v_row.full_name, name_local = v_row.name_local, specialty_code = v_row.specialty_code,
    specialty_other = v_row.specialty_other, qualification = v_row.qualification,
    registration_no = v_row.registration_no, chamber = v_row.chamber,
    late_arrival_gap = v_row.late_arrival_gap, is_active = v_row.is_active,
    consultation_fee = v_row.consultation_fee
  where id = p_doctor
  returning * into v_row;

  -- One name for the person: Staff and the schedule show the same (plan 10).
  if v_row.member_id is not null and v_row.full_name is distinct from v_old_name then
    update public.hospital_members set full_name = v_row.full_name where id = v_row.member_id;
  end if;
  return v_row;
end $$;
