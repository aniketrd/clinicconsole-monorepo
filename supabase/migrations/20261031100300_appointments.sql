-- Patients, appointments, the queue, notes. See plan 04.

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  patient_code text not null check (patient_code ~ '^[0-9A-HJKMNP-TV-Z]{8}$'),
  full_name text not null check (char_length(full_name) between 1 and 120),
  name_key text generated always as (private.name_key(full_name)) stored,
  name_phonetic text not null default '',
  preferred_language text not null check (preferred_language in ('en', 'hi', 'mr')),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  gender public.gender not null,
  dob date,
  age_years smallint check (age_years between 0 and 130),
  age_recorded_on date,
  address_line text not null check (char_length(address_line) between 1 and 300),
  city text not null check (char_length(city) between 1 and 200),
  pin text not null check (pin ~ '^[0-9]{6}$'),
  guardian_name text check (char_length(guardian_name) <= 120),
  guardian_relation text check (char_length(guardian_relation) <= 200),
  alt_phone text check (alt_phone ~ '^[6-9][0-9]{9}$'),
  email text check (char_length(email) <= 200),
  blood_group text check (char_length(blood_group) <= 200),
  allergies text check (char_length(allergies) <= 1000),
  emergency_name text check (char_length(emergency_name) <= 120),
  emergency_phone text check (emergency_phone ~ '^[6-9][0-9]{9}$'),
  is_archived boolean not null default false,
  archived_at timestamptz,
  archived_by uuid references public.hospital_members on delete restrict,
  archive_reason text check (archive_reason in ('duplicate', 'test', 'other')),
  created_by uuid not null references public.hospital_members on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (dob is not null or age_years is not null),
  unique (hospital_id, patient_code)
);
create unique index patients_one_identity_idx on public.patients (hospital_id, phone, name_key) where not is_archived;
create index patients_phone_idx on public.patients (hospital_id, phone);
create index patients_phonetic_idx on public.patients (hospital_id, phone, name_phonetic);
create index patients_archived_by_idx on public.patients (archived_by);
create index patients_created_by_idx on public.patients (created_by);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  session_id uuid not null references public.sessions on delete restrict,
  doctor_id uuid not null references public.doctors on delete restrict,
  patient_id uuid not null references public.patients on delete restrict,
  token integer not null,
  status public.appointment_status not null default 'booked',
  visit_reason text check (char_length(visit_reason) <= 300),
  queue_key numeric,
  is_late boolean not null default false,
  moved_from_id uuid references public.appointments on delete restrict,
  priority_reason public.priority_reason,
  priority_note text check (char_length(priority_note) <= 4000),
  priority_at timestamptz,
  checked_in_at timestamptz,
  called_at timestamptz,
  completed_at timestamptz,
  cancel_reason public.cancel_reason,
  cancel_note text check (char_length(cancel_note) <= 4000),
  rescheduled_to_id uuid references public.appointments on delete restrict,
  follow_up_of_id uuid references public.appointments on delete restrict,
  booked_by uuid not null references public.hospital_members on delete restrict,
  client_request_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, token),
  unique (hospital_id, client_request_id)
);
create unique index appointments_one_active_idx on public.appointments (session_id, patient_id)
  where status in ('booked', 'checked_in', 'in_consultation', 'skipped');
create unique index appointments_one_in_room_idx on public.appointments (session_id)
  where status = 'in_consultation';
create index appointments_session_status_idx on public.appointments (session_id, status);
create index appointments_patient_idx on public.appointments (patient_id);
create index appointments_doctor_idx on public.appointments (doctor_id);
create index appointments_moved_from_idx on public.appointments (moved_from_id);
create index appointments_rescheduled_to_idx on public.appointments (rescheduled_to_id);
create index appointments_follow_up_idx on public.appointments (follow_up_of_id);
create index appointments_booked_by_idx on public.appointments (booked_by);

create table public.appointment_events (
  id bigint generated always as identity primary key,
  hospital_id uuid not null references public.hospitals on delete restrict,
  appointment_id uuid not null references public.appointments on delete restrict,
  from_status public.appointment_status,
  to_status public.appointment_status not null,
  action text not null,
  reason text check (char_length(reason) <= 300),
  actor_member_id uuid references public.hospital_members on delete restrict,
  at timestamptz not null default now()
);
create index appointment_events_appointment_idx on public.appointment_events (appointment_id, at);
create index appointment_events_hospital_idx on public.appointment_events (hospital_id);
create index appointment_events_actor_idx on public.appointment_events (actor_member_id);

create table public.consultation_notes (
  appointment_id uuid primary key references public.appointments on delete restrict,
  hospital_id uuid not null references public.hospitals on delete restrict,
  body text not null check (char_length(body) <= 4000),
  author_member_id uuid not null references public.hospital_members on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index consultation_notes_hospital_idx on public.consultation_notes (hospital_id);
create index consultation_notes_author_idx on public.consultation_notes (author_member_id);

create function private.set_name_phonetic()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.name_phonetic := private.phonetic_key(new.full_name);
  return new;
end $$;

create trigger set_name_phonetic before insert or update of full_name on public.patients
  for each row execute function private.set_name_phonetic();

create trigger set_updated_at before update on public.patients
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.appointments
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.consultation_notes
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.patients
  for each row execute function private.audit();
create trigger audit after insert or update or delete on public.consultation_notes
  for each row execute function private.audit();

create function private.my_note_hospital_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.hospital_id
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid()) and m.status = 'active'
     and h.status in ('active', 'suspended')
     and (
       m.role in ('doctor', 'staff')
       or exists (select 1 from public.doctors d where d.member_id = m.id and d.is_active)
     )
$$;

alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_events enable row level security;
alter table public.consultation_notes enable row level security;

create policy "members read patients" on public.patients
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));
create policy "members read appointments" on public.appointments
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));
create policy "members read appointment events" on public.appointment_events
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));
create policy "clinical staff read notes" on public.consultation_notes
  for select to authenticated using (hospital_id in (select private.my_note_hospital_ids()));

create function private.is_active_status(p_status public.appointment_status)
returns boolean language sql immutable set search_path = '' as $$
  select p_status in ('booked', 'checked_in', 'in_consultation', 'skipped')
$$;

create function private.session_has_bookings(p_session uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.appointments
     where session_id = p_session and private.is_active_status(status)
  )
$$;

create function private.doctor_future_bookings(p_doctor uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer
    from public.appointments a
    join public.sessions s on s.id = a.session_id
   where a.doctor_id = p_doctor and private.is_active_status(a.status)
     and s.status in ('scheduled', 'live', 'paused')
     and s.session_date >= private.hospital_today(s.hospital_id)
$$;

create function private.lock_patient(p_patient uuid)
returns public.patients language plpgsql set search_path = '' set lock_timeout = '2s' as $$
declare
  v_row public.patients;
begin
  select * into v_row from public.patients where id = p_patient for update;
  return v_row;
exception when lock_not_available or deadlock_detected then
  perform private.fail('busy');
end $$;

-- Two sessions always lock in ascending id order, so A→B and B→A can't deadlock.
create function private.lock_two_sessions(p_first uuid, p_second uuid)
returns void language plpgsql set search_path = '' as $$
begin
  perform private.lock_session(least(p_first, p_second));
  perform private.lock_session(greatest(p_first, p_second));
end $$;

create function private.log_event(
  p_row public.appointments, p_from public.appointment_status, p_action text,
  p_actor uuid, p_reason text default null
)
returns void language sql set search_path = '' as $$
  insert into public.appointment_events (hospital_id, appointment_id, from_status, to_status, action, reason, actor_member_id)
  values (p_row.hospital_id, p_row.id, p_from, p_row.status, p_action, p_reason, p_actor)
$$;

create function private.status_changed(p_appointment uuid)
returns void language plpgsql set search_path = '' as $$
begin
  perform private.fail('status_changed', (select status::text from public.appointments where id = p_appointment));
end $$;

-- Common start for an action on one appointment: find it, check the caller,
-- rate-limit, lock its session, then re-read under the lock.
create function private.open_appointment(
  p_appointment uuid, p_roles public.member_role[], p_that_doctor boolean,
  p_action text, p_max integer, p_window interval,
  out appointment public.appointments, out session public.sessions, out actor uuid
)
language plpgsql set search_path = '' as $$
begin
  select * into appointment from public.appointments where id = p_appointment;
  if appointment.id is null then perform private.fail('not_allowed', null, '42501'); end if;

  if p_that_doctor then
    actor := private.require_doctor_or(appointment.doctor_id, p_roles);
  else
    actor := private.require_role(appointment.hospital_id, p_roles);
  end if;
  perform private.hit(p_action, p_max, p_window);

  session := private.lock_session(appointment.session_id);
  select * into appointment from public.appointments where id = p_appointment;
end $$;

create function private.open_queue_session(p_session uuid, out session public.sessions, out actor uuid)
language plpgsql set search_path = '' as $$
begin
  select * into session from public.sessions where id = p_session;
  if session.id is null then perform private.fail('not_allowed', null, '42501'); end if;
  actor := private.require_doctor_or(session.doctor_id, array['staff']::public.member_role[]);
  perform private.hit('queue', 120, interval '1 minute');
  session := private.lock_session(p_session);
end $$;

create function private.require_open(p_session public.sessions)
returns void language plpgsql set search_path = '' as $$
begin
  if p_session.status in ('ended', 'cancelled') then
    perform private.fail('session_closed', p_session.status::text);
  end if;
end $$;

create function private.require_today(p_session public.sessions)
returns void language plpgsql set search_path = '' as $$
begin
  if p_session.session_date <> private.hospital_today(p_session.hospital_id) then
    perform private.fail('not_today');
  end if;
end $$;

create function private.require_bookable(p_session public.sessions)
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
     where session_id = p_session.id and status in ('booked', 'checked_in', 'in_consultation', 'skipped')
  ) >= p_session.token_limit then
    perform private.fail('session_full');
  end if;
end $$;

-- Takes the next token. The caller holds the session lock.
create function private.insert_appointment(
  p_session public.sessions, p_patient uuid, p_status public.appointment_status, p_visit_reason text,
  p_client_request_id uuid, p_actor uuid, p_action text,
  p_follow_up_of uuid default null, p_moved_from uuid default null, p_queue_key numeric default null
)
returns public.appointments language plpgsql set search_path = '' as $$
declare
  v_token integer;
  v_row public.appointments;
begin
  update public.sessions set next_token = next_token + 1 where id = p_session.id
  returning next_token - 1 into v_token;

  insert into public.appointments (
    hospital_id, session_id, doctor_id, patient_id, token, status, visit_reason, queue_key,
    moved_from_id, follow_up_of_id, checked_in_at, booked_by, client_request_id
  ) values (
    p_session.hospital_id, p_session.id, p_session.doctor_id, p_patient, v_token, p_status, p_visit_reason,
    p_queue_key, p_moved_from, p_follow_up_of,
    case when p_status = 'checked_in' then now() end, p_actor, p_client_request_id
  )
  returning * into v_row;

  perform private.log_event(v_row, null, p_action, p_actor);
  return v_row;
end $$;

-- A late arrival or returned patient goes after the next X waiting. Moved patients
-- stay first, so X counts from the end of them.
create function private.late_queue_key(p_appointment public.appointments)
returns numeric language plpgsql stable set search_path = '' as $$
declare
  v_keys numeric[];
  v_gap integer;
  v_after integer;
begin
  select array_agg(queue_key order by queue_key) into v_keys
    from public.appointments
   where session_id = p_appointment.session_id and status = 'checked_in'
     and priority_at is null and id <> p_appointment.id;

  if v_keys is null then return p_appointment.token; end if;

  select coalesce(d.late_arrival_gap, h.late_arrival_gap) into v_gap
    from public.doctors d join public.hospitals h on h.id = d.hospital_id
   where d.id = p_appointment.doctor_id;

  v_after := v_gap + (
    select count(*) from unnest(v_keys) k where k < 0
  );

  if cardinality(v_keys) <= v_after then
    return v_keys[cardinality(v_keys)] + 1;
  elsif v_after = 0 then
    return v_keys[1] - 1;
  end if;
  return (v_keys[v_after] + v_keys[v_after + 1]) / 2;
end $$;

create function private.apply_check_in(p_row public.appointments, p_actor uuid)
returns public.appointments language plpgsql set search_path = '' as $$
declare
  v_late boolean := exists (
    select 1 from public.appointments
     where session_id = p_row.session_id and token > p_row.token and called_at is not null
  );
  v_key numeric := case when v_late then private.late_queue_key(p_row) else p_row.token end;
  v_row public.appointments;
begin
  update public.appointments
     set status = 'checked_in', checked_in_at = now(), queue_key = v_key, is_late = v_late
   where id = p_row.id and status = 'booked'
  returning * into v_row;
  if not found then perform private.status_changed(p_row.id); end if;

  perform private.log_event(v_row, 'booked', 'check_in', p_actor);
  return v_row;
end $$;

-- Patients
create function private.age_of(p_dob date, p_age_years smallint, p_recorded_on date)
returns integer language sql stable set search_path = '' as $$
  select case
    when p_dob is not null then date_part('year', age(current_date, p_dob))::integer
    when p_age_years is not null
      then p_age_years + coalesce(date_part('year', age(current_date, p_recorded_on))::integer, 0)
  end
$$;

create function private.possible_duplicates(
  p_hospital uuid, p_phone text, p_phonetic text, p_gender public.gender, p_age integer, p_exclude uuid default null
)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id, 'full_name', p.full_name, 'gender', p.gender,
           'age', private.age_of(p.dob, p.age_years, p.age_recorded_on),
           'patient_code', p.patient_code,
           'last_visit', (select max(s.session_date) from public.appointments a
                            join public.sessions s on s.id = a.session_id where a.patient_id = p.id)
         )), '[]'::jsonb)
    from public.patients p
   where p.hospital_id = p_hospital and p.phone = p_phone and not p.is_archived
     and p.id is distinct from p_exclude
     and p.gender = p_gender
     and extensions.levenshtein(left(p.name_phonetic, 250), left(p_phonetic, 250))
         <= case when greatest(char_length(p.name_phonetic), char_length(p_phonetic)) <= 6 then 1 else 2 end
     and (
       p_age is null or private.age_of(p.dob, p.age_years, p.age_recorded_on) is null
       or abs(private.age_of(p.dob, p.age_years, p.age_recorded_on) - p_age) <= 3
     )
$$;

create function private.check_patient(p_row public.patients)
returns public.patients language plpgsql stable set search_path = '' as $$
declare
  v_age integer := private.age_of(p_row.dob, p_row.age_years, p_row.age_recorded_on);
begin
  if p_row.dob is null and p_row.age_years is null then perform private.fail('required:age'); end if;
  if p_row.dob > current_date then perform private.fail('invalid_dob'); end if;
  if p_row.age_years is not null and p_row.age_years not between 0 and 130 then perform private.fail('invalid_age'); end if;
  if p_row.preferred_language not in ('en', 'hi', 'mr') then perform private.fail('invalid_language'); end if;
  if p_row.gender is null then perform private.fail('required:gender'); end if;
  if v_age < 18 and (p_row.guardian_name is null or p_row.guardian_relation is null) then
    perform private.fail('guardian_required');
  end if;
  return p_row;
end $$;

create function private.apply_patient_fields(p_row public.patients, p_fields jsonb)
returns public.patients language plpgsql stable set search_path = '' as $$
declare
  v_key text;
  v_row public.patients := p_row;
  v_value text;
begin
  for v_key in select jsonb_object_keys(p_fields) loop
    v_value := p_fields ->> v_key;
    case v_key
      when 'full_name' then v_row.full_name := private.clean_text(v_value, 'full_name', 120, true);
      when 'phone' then v_row.phone := private.clean_phone(v_value);
      when 'gender' then v_row.gender := v_value::public.gender;
      when 'dob' then v_row.dob := private.latin_digits(v_value)::date;
      when 'age_years' then
        v_row.age_years := private.latin_digits(v_value)::smallint;
        v_row.age_recorded_on := case when v_value is null then null else current_date end;
      when 'preferred_language' then v_row.preferred_language := v_value;
      when 'address_line' then v_row.address_line := private.clean_text(v_value, 'address_line', 300, true);
      when 'city' then v_row.city := private.clean_text(v_value, 'city', 200, true);
      when 'pin' then v_row.pin := private.clean_pin(v_value);
      when 'guardian_name' then v_row.guardian_name := private.clean_text(v_value, 'guardian_name', 120);
      when 'guardian_relation' then v_row.guardian_relation := private.clean_text(v_value, 'guardian_relation', 200);
      when 'alt_phone' then v_row.alt_phone := private.clean_phone(v_value, false);
      when 'email' then v_row.email := private.clean_email(v_value, false);
      when 'blood_group' then v_row.blood_group := private.clean_text(v_value, 'blood_group', 200);
      when 'allergies' then v_row.allergies := private.clean_text(v_value, 'allergies', 1000);
      when 'emergency_name' then v_row.emergency_name := private.clean_text(v_value, 'emergency_name', 120);
      when 'emergency_phone' then v_row.emergency_phone := private.clean_phone(v_value, false);
      else perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;
  return private.check_patient(v_row);
exception
  when invalid_datetime_format or datetime_field_overflow then perform private.fail('invalid_dob');
  when invalid_text_representation or numeric_value_out_of_range then perform private.fail('invalid_value:' || left(v_key, 40));
end $$;

create function public.patient_create(p_hospital uuid, p_fields jsonb, p_confirm_new boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles());
  v_new public.patients;
  v_existing public.patients;
  v_matches jsonb;
begin
  perform private.hit('patient_create', 30, interval '1 minute');

  v_new.preferred_language := 'en';
  v_new := private.apply_patient_fields(v_new, p_fields);
  if v_new.full_name is null then perform private.fail('required:full_name'); end if;
  if v_new.phone is null then perform private.fail('required:phone'); end if;
  if v_new.address_line is null then perform private.fail('required:address_line'); end if;
  if v_new.city is null then perform private.fail('required:city'); end if;
  if v_new.pin is null then perform private.fail('required:pin'); end if;

  select * into v_existing from public.patients
   where hospital_id = p_hospital and phone = v_new.phone
     and name_key = private.name_key(v_new.full_name) and not is_archived;
  if found then
    return jsonb_build_object('patient', to_jsonb(v_existing), 'existing', true);
  end if;

  if not coalesce(p_confirm_new, false) then
    v_matches := private.possible_duplicates(
      p_hospital, v_new.phone, private.phonetic_key(v_new.full_name), v_new.gender,
      private.age_of(v_new.dob, v_new.age_years, v_new.age_recorded_on)
    );
    if jsonb_array_length(v_matches) > 0 then
      return jsonb_build_object('possible_duplicates', v_matches);
    end if;
  end if;

  loop
    insert into public.patients (
      hospital_id, patient_code, full_name, preferred_language, phone, gender, dob, age_years,
      age_recorded_on, address_line, city, pin, guardian_name, guardian_relation, alt_phone, email,
      blood_group, allergies, emergency_name, emergency_phone, created_by
    ) values (
      p_hospital, private.new_code(), v_new.full_name, v_new.preferred_language, v_new.phone, v_new.gender,
      v_new.dob, v_new.age_years, v_new.age_recorded_on, v_new.address_line, v_new.city, v_new.pin,
      v_new.guardian_name, v_new.guardian_relation, v_new.alt_phone, v_new.email, v_new.blood_group,
      v_new.allergies, v_new.emergency_name, v_new.emergency_phone, v_member
    )
    on conflict do nothing
    returning * into v_existing;
    if found then
      return jsonb_build_object('patient', to_jsonb(v_existing), 'existing', false);
    end if;

    -- Lost a race on the same identity, or a Patient ID collision: look, else retry.
    select * into v_existing from public.patients
     where hospital_id = p_hospital and phone = v_new.phone
       and name_key = private.name_key(v_new.full_name) and not is_archived;
    if found then
      return jsonb_build_object('patient', to_jsonb(v_existing), 'existing', true);
    end if;
  end loop;
end $$;

create function public.patient_update(p_patient uuid, p_fields jsonb, p_confirm_new boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_row public.patients;
  v_new public.patients;
  v_matches jsonb;
begin
  select * into v_row from public.patients where id = p_patient;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_role(v_row.hospital_id, private.staff_roles());
  perform private.hit('write', 120, interval '1 minute');

  v_row := private.lock_patient(p_patient);
  v_new := private.apply_patient_fields(v_row, p_fields);

  if not coalesce(p_confirm_new, false)
     and (v_new.full_name <> v_row.full_name or v_new.phone <> v_row.phone) then
    v_matches := private.possible_duplicates(
      v_row.hospital_id, v_new.phone, private.phonetic_key(v_new.full_name), v_new.gender,
      private.age_of(v_new.dob, v_new.age_years, v_new.age_recorded_on), p_patient
    );
    if jsonb_array_length(v_matches) > 0 then
      return jsonb_build_object('possible_duplicates', v_matches);
    end if;
  end if;

  begin
    update public.patients set
      full_name = v_new.full_name, phone = v_new.phone, gender = v_new.gender, dob = v_new.dob,
      age_years = v_new.age_years, age_recorded_on = v_new.age_recorded_on,
      preferred_language = v_new.preferred_language, address_line = v_new.address_line, city = v_new.city,
      pin = v_new.pin, guardian_name = v_new.guardian_name, guardian_relation = v_new.guardian_relation,
      alt_phone = v_new.alt_phone, email = v_new.email, blood_group = v_new.blood_group,
      allergies = v_new.allergies, emergency_name = v_new.emergency_name, emergency_phone = v_new.emergency_phone
    where id = p_patient
    returning * into v_new;
  exception when unique_violation then
    perform private.fail('duplicate_patient');
  end;
  return jsonb_build_object('patient', to_jsonb(v_new));
end $$;

create function public.patient_archive(p_patient uuid, p_reason text)
returns public.patients language plpgsql security definer set search_path = '' as $$
declare
  v_row public.patients;
  v_member uuid;
begin
  select * into v_row from public.patients where id = p_patient;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_member := private.require_role(v_row.hospital_id, private.staff_roles());
  perform private.hit('write', 120, interval '1 minute');
  if p_reason is null or p_reason not in ('duplicate', 'test', 'other') then
    perform private.fail('invalid_archive_reason');
  end if;

  v_row := private.lock_patient(p_patient);
  if exists (select 1 from public.appointments
              where patient_id = p_patient and private.is_active_status(status)) then
    perform private.fail('patient_has_active_appointment');
  end if;

  update public.patients
     set is_archived = true, archived_at = now(), archived_by = v_member, archive_reason = p_reason
   where id = p_patient and not is_archived
  returning * into v_row;
  if not found then perform private.fail('status_changed'); end if;
  return v_row;
end $$;

create function public.patient_unarchive(p_patient uuid)
returns public.patients language plpgsql security definer set search_path = '' as $$
declare
  v_row public.patients;
begin
  select * into v_row from public.patients where id = p_patient;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_role(v_row.hospital_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  v_row := private.lock_patient(p_patient);

  begin
    update public.patients
       set is_archived = false, archived_at = null, archived_by = null, archive_reason = null
     where id = p_patient and is_archived
    returning * into v_row;
  exception when unique_violation then
    perform private.fail('duplicate_patient');
  end;
  if not found then perform private.fail('status_changed'); end if;
  return v_row;
end $$;

-- Booking
create function public.book_appointment(
  p_session uuid, p_patient uuid, p_client_request_id uuid, p_visit_reason text default null,
  p_follow_up_of uuid default null, p_check_in_now boolean default false
)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_session public.sessions;
  v_patient public.patients;
  v_member uuid;
  v_row public.appointments;
  v_reason text := private.clean_text(p_visit_reason, 'visit_reason', 300);
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_member := private.require_role(v_session.hospital_id, private.staff_roles());
  perform private.hit('book_appointment', 60, interval '1 minute');
  if p_client_request_id is null then perform private.fail('required:client_request_id'); end if;

  select * into v_row from public.appointments
   where hospital_id = v_session.hospital_id and client_request_id = p_client_request_id;
  if found then return v_row; end if;

  v_session := private.lock_session(p_session);
  v_patient := private.lock_patient(p_patient);

  select * into v_row from public.appointments
   where hospital_id = v_session.hospital_id and client_request_id = p_client_request_id;
  if found then return v_row; end if;

  if v_patient.id is null or v_patient.hospital_id <> v_session.hospital_id then
    perform private.fail('not_allowed', null, '42501');
  end if;
  if v_patient.is_archived then perform private.fail('patient_archived'); end if;
  if p_follow_up_of is not null and not exists (
    select 1 from public.appointments where id = p_follow_up_of and patient_id = p_patient
  ) then
    perform private.fail('invalid_follow_up');
  end if;
  if exists (select 1 from public.appointments
              where session_id = p_session and patient_id = p_patient and private.is_active_status(status)) then
    perform private.fail('duplicate_booking');
  end if;
  perform private.require_bookable(v_session);
  if coalesce(p_check_in_now, false) then perform private.require_today(v_session); end if;

  v_row := private.insert_appointment(
    v_session, p_patient, 'booked', v_reason, p_client_request_id, v_member, 'book', p_follow_up_of
  );
  if coalesce(p_check_in_now, false) then
    v_row := private.apply_check_in(v_row, v_member);
  end if;
  return v_row;
end $$;

create function public.reschedule_appointment(p_appointment uuid, p_new_session uuid, p_client_request_id uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
  v_new public.appointments;
  v_session public.sessions;
  v_patient public.patients;
  v_member uuid;
begin
  select * into v_old from public.appointments where id = p_appointment;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_member := private.require_role(v_old.hospital_id, private.staff_roles());
  perform private.hit('book_appointment', 60, interval '1 minute');
  if p_client_request_id is null then perform private.fail('required:client_request_id'); end if;

  select * into v_new from public.appointments
   where hospital_id = v_old.hospital_id and client_request_id = p_client_request_id;
  if found then return v_new; end if;

  select * into v_session from public.sessions where id = p_new_session;
  if not found or v_session.hospital_id <> v_old.hospital_id or p_new_session = v_old.session_id then
    perform private.fail('invalid_session');
  end if;

  perform private.lock_two_sessions(v_old.session_id, p_new_session);
  v_session := private.lock_session(p_new_session);
  v_patient := private.lock_patient(v_old.patient_id);

  select * into v_new from public.appointments
   where hospital_id = v_old.hospital_id and client_request_id = p_client_request_id;
  if found then return v_new; end if;

  select * into v_old from public.appointments where id = p_appointment;
  if v_old.status not in ('booked', 'skipped') then perform private.status_changed(p_appointment); end if;
  if v_patient.is_archived then perform private.fail('patient_archived'); end if;
  if exists (select 1 from public.appointments
              where session_id = p_new_session and patient_id = v_old.patient_id and private.is_active_status(status)) then
    perform private.fail('duplicate_booking');
  end if;
  perform private.require_bookable(v_session);

  v_new := private.insert_appointment(
    v_session, v_old.patient_id, 'booked', v_old.visit_reason, p_client_request_id, v_member, 'reschedule',
    v_old.follow_up_of_id
  );

  update public.appointments set status = 'rescheduled', rescheduled_to_id = v_new.id
   where id = p_appointment and status = v_old.status;
  perform private.log_event(
    (select a from public.appointments a where a.id = p_appointment), v_old.status, 'reschedule', v_member
  );
  return v_new;
end $$;

create function public.cancel_appointment(p_appointment uuid, p_reason public.cancel_reason, p_note text default null)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_from public.appointment_status;
  v_row public.appointments;
  v_note text := private.clean_text(p_note, 'cancel_note', 4000);
begin
  if p_reason is null then perform private.fail('required:reason'); end if;
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');
  v_from := (v_open.appointment).status;

  update public.appointments set status = 'cancelled', cancel_reason = p_reason, cancel_note = v_note
   where id = p_appointment and status in ('booked', 'checked_in', 'skipped')
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, v_from, 'cancel', v_open.actor, p_reason::text);
  return v_row;
end $$;

-- Front desk
create function public.check_in(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
begin
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');
  perform private.require_open(v_open.session);
  perform private.require_today(v_open.session);
  return private.apply_check_in(v_open.appointment, v_open.actor);
end $$;

create function public.undo_check_in(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');

  update public.appointments
     set status = 'booked', queue_key = null, is_late = false, checked_in_at = null,
         priority_at = null, priority_reason = null, priority_note = null
   where id = p_appointment and status = 'checked_in'
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'checked_in', 'undo_check_in', v_open.actor);
  return v_row;
end $$;

create function public.mark_priority(p_appointment uuid, p_reason public.priority_reason, p_note text default null)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
  v_note text := private.clean_text(p_note, 'priority_note', 4000);
begin
  if p_reason is null then perform private.fail('required:reason'); end if;
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');

  update public.appointments
     set priority_at = now(), priority_reason = p_reason, priority_note = v_note
   where id = p_appointment and status = 'checked_in'
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'checked_in', 'mark_priority', v_open.actor, p_reason::text);
  return v_row;
end $$;

create function public.return_to_queue(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');
  perform private.require_open(v_open.session);

  update public.appointments
     set status = 'checked_in', queue_key = private.late_queue_key(v_open.appointment), is_late = true
   where id = p_appointment and status = 'skipped'
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'skipped', 'return_to_queue', v_open.actor);
  return v_row;
end $$;

-- Doctor's room
create function public.session_start(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  perform private.require_today(v_open.session);

  update public.sessions set status = 'live', started_at = now()
   where id = p_session and status = 'scheduled'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

create function public.session_pause(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  update public.sessions set status = 'paused' where id = p_session and status = 'live'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

create function public.session_resume(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  update public.sessions set status = 'live' where id = p_session and status = 'paused'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

create function public.call_next(p_session uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_next uuid;
  v_row public.appointments;
begin
  v_open := private.open_queue_session(p_session);
  perform private.require_open(v_open.session);
  perform private.require_today(v_open.session);
  if (v_open.session).status = 'paused' then perform private.fail('session_paused'); end if;

  if (v_open.session).status = 'scheduled' then
    update public.sessions set status = 'live', started_at = now() where id = p_session;
  end if;

  if exists (select 1 from public.appointments where session_id = p_session and status = 'in_consultation') then
    perform private.fail('consultation_active');
  end if;

  select id into v_next from public.appointments
   where session_id = p_session and status = 'checked_in'
   order by priority_at is null, priority_at, queue_key
   limit 1;
  if v_next is null then return null; end if;

  update public.appointments set status = 'in_consultation', called_at = now()
   where id = v_next and status = 'checked_in'
  returning * into v_row;
  if not found then perform private.status_changed(v_next); end if;

  perform private.log_event(v_row, 'checked_in', 'call_next', v_open.actor);
  return v_row;
exception when unique_violation then
  perform private.fail('consultation_active');
end $$;

create function public.mark_done(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(
    p_appointment, array['staff']::public.member_role[], true, 'queue', 120, interval '1 minute'
  );
  update public.appointments set status = 'completed', completed_at = now()
   where id = p_appointment and status = 'in_consultation'
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'in_consultation', 'done', v_open.actor);
  return v_row;
end $$;

create function public.mark_not_here(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(
    p_appointment, array['staff']::public.member_role[], true, 'queue', 120, interval '1 minute'
  );
  update public.appointments set status = 'skipped', queue_key = null
   where id = p_appointment and status in ('checked_in', 'in_consultation')
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, (v_open.appointment).status, 'not_here', v_open.actor);
  return v_row;
end $$;

-- Moves one appointment out of a closing session. No limit check: staff chose to
-- send these patients there, so the limit doesn't turn them away.
create function private.move_appointment(
  p_row public.appointments, p_target public.sessions, p_status public.appointment_status,
  p_queue_key numeric, p_action text, p_actor uuid
)
returns public.appointments language plpgsql set search_path = '' as $$
declare
  v_new public.appointments;
  v_row public.appointments;
begin
  select * into v_new from public.appointments
   where session_id = p_target.id and patient_id = p_row.patient_id and private.is_active_status(status);

  if not found then
    v_new := private.insert_appointment(
      p_target, p_row.patient_id, p_status, p_row.visit_reason, gen_random_uuid(), coalesce(p_actor, p_row.booked_by),
      p_action, p_row.follow_up_of_id, p_row.id, p_queue_key
    );
  end if;

  update public.appointments set status = 'rescheduled', rescheduled_to_id = v_new.id
   where id = p_row.id
  returning * into v_row;
  perform private.log_event(v_row, p_row.status, p_action, p_actor);
  return v_new;
end $$;

-- Also used by the midnight job, which has no actor.
create function private.finish_session(p_session public.sessions, p_move_to public.sessions, p_actor uuid, p_reason text)
returns void language plpgsql set search_path = '' as $$
declare
  v_row public.appointments;
  v_done public.appointments;
begin
  for v_row in
    select * from public.appointments
     where session_id = p_session.id and private.is_active_status(status)
     order by token
  loop
    if v_row.status = 'in_consultation' then
      update public.appointments set status = 'completed', completed_at = now()
       where id = v_row.id returning * into v_done;
      perform private.log_event(v_done, v_row.status, 'session_end', p_actor, p_reason);
    elsif v_row.status = 'booked' then
      update public.appointments set status = 'no_show'
       where id = v_row.id returning * into v_done;
      perform private.log_event(v_done, v_row.status, 'session_end', p_actor, p_reason);
    elsif p_move_to.id is not null then
      perform private.move_appointment(
        v_row, p_move_to, 'checked_in', -1000000 + v_row.token, 'moved', p_actor
      );
    else
      update public.appointments set status = 'not_seen'
       where id = v_row.id returning * into v_done;
      perform private.log_event(v_done, v_row.status, 'session_end', p_actor, p_reason);
    end if;
  end loop;

  update public.sessions set status = 'ended', ended_at = now() where id = p_session.id;
end $$;

create function public.session_end(p_session uuid, p_waiting_action text, p_move_to_session uuid default null)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_session public.sessions;
  v_target public.sessions;
  v_actor uuid;
  v_row public.sessions;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_actor := private.require_doctor_or(v_session.doctor_id, array['staff']::public.member_role[]);
  perform private.hit('queue', 120, interval '1 minute');

  if p_waiting_action not in ('not_seen', 'move') then perform private.fail('invalid_waiting_action'); end if;

  if p_waiting_action = 'move' then
    select * into v_target from public.sessions where id = p_move_to_session;
    if not found or v_target.hospital_id <> v_session.hospital_id or v_target.id = p_session then
      perform private.fail('invalid_session');
    end if;
    perform private.lock_two_sessions(p_session, p_move_to_session);
    v_target := private.lock_session(p_move_to_session);
    perform private.require_open(v_target);
  end if;
  v_session := private.lock_session(p_session);

  if v_session.status not in ('live', 'paused') then
    perform private.fail('status_changed', v_session.status::text);
  end if;

  perform private.finish_session(v_session, v_target, v_actor, null);
  select * into v_row from public.sessions where id = p_session;
  return v_row;
end $$;

create function public.session_cancel_day(p_session uuid, p_note text default null, p_move_to_session uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_note text := private.clean_text(p_note, 'cancel_note', 4000);
  v_session public.sessions;
  v_target public.sessions;
  v_actor uuid;
  v_row public.appointments;
  v_done public.appointments;
  v_patients jsonb := '[]'::jsonb;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_actor := private.require_doctor_or(v_session.doctor_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  if p_move_to_session is not null then
    select * into v_target from public.sessions where id = p_move_to_session;
    if not found or v_target.hospital_id <> v_session.hospital_id or v_target.id = p_session then
      perform private.fail('invalid_session');
    end if;
    perform private.lock_two_sessions(p_session, p_move_to_session);
    v_target := private.lock_session(p_move_to_session);
    perform private.require_open(v_target);
  end if;
  v_session := private.lock_session(p_session);
  perform private.require_open(v_session);

  if exists (select 1 from public.appointments where session_id = p_session and status = 'in_consultation') then
    perform private.fail('consultation_active');
  end if;

  for v_row in
    select * from public.appointments
     where session_id = p_session and status in ('booked', 'checked_in', 'skipped')
     order by token
  loop
    if v_target.id is not null then
      perform private.move_appointment(v_row, v_target, 'booked', null, 'session_cancelled', v_actor);
    else
      update public.appointments set status = 'cancelled', cancel_reason = 'doctor_unavailable', cancel_note = v_note
       where id = v_row.id returning * into v_done;
      perform private.log_event(v_done, v_row.status, 'session_cancelled', v_actor, 'doctor_unavailable');
    end if;
    v_patients := v_patients || jsonb_build_object('appointment_id', v_row.id, 'patient_id', v_row.patient_id, 'token', v_row.token);
  end loop;

  update public.sessions set status = 'cancelled', cancel_note = v_note where id = p_session;
  return jsonb_build_object('patients', v_patients);
end $$;

create function public.doctor_cancel_future(p_doctor uuid, p_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_note text := private.clean_text(p_note, 'cancel_note', 4000);
  v_actor uuid := private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  v_session uuid;
  v_row public.appointments;
  v_done public.appointments;
  v_patients jsonb := '[]'::jsonb;
begin
  perform private.hit('write', 120, interval '1 minute');

  for v_session in
    select distinct s.id
      from public.sessions s
      join public.appointments a on a.session_id = s.id
     where s.doctor_id = p_doctor and s.status in ('scheduled', 'live', 'paused')
       and s.session_date >= private.hospital_today(s.hospital_id)
       and a.status in ('booked', 'checked_in', 'skipped')
     order by s.id
  loop
    perform private.lock_session(v_session);
    for v_row in
      select * from public.appointments
       where session_id = v_session and status in ('booked', 'checked_in', 'skipped')
       order by token
    loop
      update public.appointments set status = 'cancelled', cancel_reason = 'doctor_unavailable', cancel_note = v_note
       where id = v_row.id returning * into v_done;
      perform private.log_event(v_done, v_row.status, 'doctor_cancel_future', v_actor, 'doctor_unavailable');
      v_patients := v_patients || (
        select jsonb_build_object('appointment_id', v_row.id, 'patient_id', p.id, 'full_name', p.full_name, 'phone', p.phone)
          from public.patients p where p.id = v_row.patient_id
      );
    end loop;
  end loop;
  return jsonb_build_object('patients', v_patients);
end $$;

-- Each stale session gets its own subtransaction, so one failure can't stop the rest.
-- End sessions that have passed their scheduled end time in their local timezone.
create function private.job_close_stale_sessions()
returns void language plpgsql set search_path = '' as $$
declare
  v_id uuid;
  v_session public.sessions;
begin
  for v_id in
    select s.id from public.sessions s
      join public.hospitals h on h.id = s.hospital_id
     where s.status in ('scheduled', 'live', 'paused')
        and (s.session_date < private.local_today(h.time_zone)
             or (s.session_date = private.local_today(h.time_zone)
                 and s.end_time::time < (now() at time zone h.time_zone)::time)
     order by s.id
  loop
    begin
      v_session := private.lock_session(v_id);
      continue when v_session.status not in ('scheduled', 'live', 'paused');
      perform private.finish_session(v_session, null, null, 'session not ended');
    exception when others then
      raise warning 'close-stale-sessions failed for session %: %', v_id, sqlstate;
    end;
  end loop;
end $$;

-- Notes
create function public.note_save(p_appointment uuid, p_body text)
returns public.consultation_notes language plpgsql security definer set search_path = '' as $$
declare
  v_body text := private.clean_text(p_body, 'note', 4000, true);
  v_row public.appointments;
  v_doctor public.doctors;
  v_member uuid;
  v_note public.consultation_notes;
begin
  select * into v_row from public.appointments where id = p_appointment;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_member := private.require_role(v_row.hospital_id, private.staff_roles());
  select * into v_doctor from public.doctors where id = v_row.doctor_id;
  if v_doctor.member_id is distinct from v_member then
    perform private.fail('not_allowed', null, '42501');
  end if;
  perform private.hit('write', 120, interval '1 minute');

  insert into public.consultation_notes (appointment_id, hospital_id, body, author_member_id)
  values (p_appointment, v_row.hospital_id, v_body, v_member)
  on conflict (appointment_id) do update set body = excluded.body, author_member_id = excluded.author_member_id
  returning * into v_note;
  return v_note;
end $$;

-- Reads. These run as the caller, so row rules apply; a refusal rather than an
-- empty result tells apart "not yours" from "nothing found".
create function public.find_patients(p_hospital uuid, p_query text)
returns setof public.patients language plpgsql stable set search_path = '' as $$
declare
  v_query text := upper(regexp_replace(
    translate(coalesce(p_query, ''), '०१२३४५६७८९', '0123456789'), '[\s()+-]', '', 'g'
  ));
  v_phone text := v_query;
begin
  if p_hospital not in (select private.my_hospital_ids()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;

  if char_length(v_phone) = 12 and left(v_phone, 2) = '91' then
    v_phone := substr(v_phone, 3);
  elsif char_length(v_phone) = 11 and left(v_phone, 1) = '0' then
    v_phone := substr(v_phone, 2);
  end if;

  return query
    select p.* from public.patients p
     where p.hospital_id = p_hospital and not p.is_archived
       and (p.phone = v_phone or p.patient_code = v_query)
     order by p.full_name collate "und-x-icu";
end $$;

create function private.session_summary(p_session public.sessions)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'session_id', p_session.id,
    'doctor_id', p_session.doctor_id,
    'session_date', p_session.session_date,
    'start_time', p_session.start_time,
    'end_time', p_session.end_time,
    'name', p_session.name,
    'status', p_session.status,
    'now_serving', (
      select a.token from public.appointments a
       where a.session_id = p_session.id and a.status = 'in_consultation' and p_session.status <> 'paused'
    ),
    'waiting', count(*) filter (where status = 'checked_in'),
    'booked', count(*) filter (where status = 'booked'),
    'done', count(*) filter (where status = 'completed'),
    'next_tokens', coalesce((
      select jsonb_agg(n.token) from (
        select a.token from public.appointments a
         where a.session_id = p_session.id and a.status = 'checked_in'
         order by a.priority_at is null, a.priority_at, a.queue_key
         limit 3
      ) n
    ), '[]'::jsonb)
  )
  from public.appointments
  where session_id = p_session.id
$$;

create function public.session_queue(p_session uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_session public.sessions;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;

  return jsonb_build_object(
    'summary', private.session_summary(v_session),
    'queue', coalesce((
      select jsonb_agg(row_to_json(q) order by q.position nulls last, q.token)
        from (
          select a.id, a.token, a.status, a.is_late, a.priority_reason, a.checked_in_at,
                 a.visit_reason, p.id as patient_id, p.full_name, p.gender, p.patient_code,
                 private.age_of(p.dob, p.age_years, p.age_recorded_on) as age,
                 case when a.status = 'checked_in' then row_number() over (
                   partition by a.status = 'checked_in'
                   order by a.priority_at is null, a.priority_at, a.queue_key
                 ) end as position,
                 case when a.status = 'checked_in' then row_number() over (
                   partition by a.status = 'checked_in'
                   order by a.priority_at is null, a.priority_at, a.queue_key
                 ) - 1 end as patients_ahead
            from public.appointments a
            join public.patients p on p.id = a.patient_id
           where a.session_id = p_session
        ) q
    ), '[]'::jsonb)
  );
end $$;

create function public.today_summary(p_hospital uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_today date;
begin
  if p_hospital not in (select private.my_hospital_ids()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  select private.local_today(time_zone) into v_today from public.hospitals where id = p_hospital;

  return coalesce((
    select jsonb_agg(private.session_summary(s) order by s.start_time, s.id)
      from public.sessions s
     where s.hospital_id = p_hospital and s.session_date = v_today
  ), '[]'::jsonb);
end $$;

-- A display login sends no hospital: it can't read tables to learn its own id.
create function public.display_board(p_hospital uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_hospital uuid := p_hospital;
  v_today date;
begin
  if v_hospital is null then
    select id into v_hospital from private.my_display_hospital_ids() id limit 1;
  end if;
  if v_hospital is null or not (
    v_hospital in (select private.my_hospital_ids())
    or v_hospital in (select private.my_display_hospital_ids())
  ) then
    perform private.fail('not_allowed', null, '42501');
  end if;
  select private.local_today(time_zone) into v_today from public.hospitals where id = v_hospital;

  return jsonb_build_object(
    'hospital_id', v_hospital,
    'sessions', coalesce((
      select jsonb_agg(
               (private.session_summary(s) - 'booked' - 'done')
               || jsonb_build_object('doctor_name', d.full_name, 'doctor_name_local', d.name_local)
               order by s.start_time, s.id
             )
        from public.sessions s
        join public.doctors d on d.id = s.doctor_id
       where s.hospital_id = v_hospital and s.session_date = v_today
    ), '[]'::jsonb)
  );
end $$;

grant select on public.patients, public.appointments, public.appointment_events,
  public.consultation_notes to authenticated;
grant all on public.patients, public.appointments, public.appointment_events,
  public.consultation_notes to service_role;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_hospital_ids(), private.my_display_hospital_ids(),
  private.my_admin_hospital_ids(), private.my_note_hospital_ids(), private.my_role(uuid),
  private.local_today(text), private.session_summary(public.sessions),
  private.age_of(date, smallint, date) to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
grant execute on function public.invite_preview(text) to anon;
