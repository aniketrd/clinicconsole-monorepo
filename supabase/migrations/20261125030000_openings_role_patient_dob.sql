-- Plan 34, after db test run (24 Nov):
-- 1. patient_create sets hospital_id before checking the fields, so check_patient's
--    "future DOB" test uses the hospital's day for new patients too (it was null there).
-- 2. get_doctor_openings starts with private.require_role like every public RPC: a user of
--    another hospital gets not_allowed (01_isolation), not an empty list. Still runs as the
--    caller, so row rules apply too.

create or replace function public.patient_create(p_hospital uuid, p_fields jsonb, p_confirm_new boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles());
  v_new public.patients;
  v_existing public.patients;
  v_matches jsonb;
begin
  perform private.hit('patient_create', 30, interval '1 minute');

  v_new.hospital_id := p_hospital;  -- check_patient judges the DOB by this hospital's day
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

create or replace function public.get_doctor_openings(
  p_hospital uuid,
  p_from date,
  p_to date,
  p_now time,
  p_exclude_session uuid default null
)
returns table (
  doctor_id uuid,
  session_id uuid,
  session_date date,
  start_time time,
  end_time time,
  name text,
  token_left integer,
  block_name text
)
language plpgsql stable set search_path = '' as $$
#variable_conflict use_column
begin
  perform private.require_role(p_hospital, private.staff_roles());
  return query
  select distinct on (s.doctor_id)
    s.doctor_id, s.id, s.session_date, s.start_time, s.end_time, s.name,
    s.token_limit - held.n, b.name
  from public.sessions s
  left join public.schedule_blocks b on b.id = s.block_id
  cross join lateral (
    select count(*)::integer as n from public.appointments a
     where a.session_id = s.id
       and a.status in ('booked', 'checked_in', 'in_consultation', 'skipped', 'completed')
  ) held
  where s.hospital_id = p_hospital
    and s.status in ('scheduled', 'live', 'paused')
    and s.session_date between p_from and p_to
    and s.id is distinct from p_exclude_session
    and not (s.session_date = p_from and s.end_time <= p_now)
    and (s.token_limit is null or held.n < s.token_limit)
  order by s.doctor_id, s.session_date, s.start_time;
end $$;
