-- Dev only (supabase db push --include-seed). One demo hospital with a day of work.
-- Demo logins, password Demo1234: owner, admin, meera, ravi, staff, display @demo.arogyasetu.test
--
-- PRODUCTION GUARD: Never run on production. This script creates demo data that must
-- not exist in production hospitals. Use only with supabase db push --include-seed
-- on a development project.

do $$
begin
  -- Check if we're running on production (project with production database URL format)
  -- Production projects have a different URL pattern than dev projects
  if current_setting('SUPABASE_PROJECT_REF', true) = 'arogyasetu' then
    raise exception 'SEED GUARD: Refusing to run seed.sql on production project';
  end if;
end $$;

create function pg_temp.demo_user(p_id uuid, p_email text, p_name text) returns void language sql as $$
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('Demo1234', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', jsonb_build_object('full_name', p_name), now(), now(),
    '', '', '', ''
  );
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (p_id::text, p_id, jsonb_build_object('sub', p_id, 'email', p_email), 'email', now(), now(), now());
$$;

create function pg_temp.act_as(p_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id)::text, false)
$$;

do $$
declare
  v_owner uuid := '10000000-0000-4000-8000-000000000001';
  v_admin uuid := '10000000-0000-4000-8000-000000000002';
  v_meera uuid := '10000000-0000-4000-8000-000000000003';
  v_ravi uuid := '10000000-0000-4000-8000-000000000004';
  v_staff uuid := '10000000-0000-4000-8000-000000000005';
  v_display uuid := '10000000-0000-4000-8000-000000000006';
  v_hospital uuid;
  v_meera_id uuid;
  v_ravi_id uuid;
  v_session uuid;
  v_patient uuid;
  v_appointment uuid;
  v_names text[][] := array[
    ['रमेश पाटील', 'male', '54', 'mr'], ['सुनीता देशमुख', 'female', '41', 'mr'], ['अनिल जोशी', 'male', '62', 'hi'],
    ['गीता शर्मा', 'female', '35', 'hi'], ['प्रकाश कुलकर्णी', 'male', '48', 'mr'], ['मीना वर्मा', 'female', '29', 'hi'],
    ['संजय गायकवाड', 'male', '57', 'mr'], ['लक्ष्मी यादव', 'female', '66', 'hi'], ['विजय पवार', 'male', '33', 'mr'],
    ['कविता सिंह', 'female', '44', 'hi'], ['Ramesh Iyer', 'male', '51', 'en'], ['Anita Desai', 'female', '38', 'en'],
    ['दीपक चव्हाण', 'male', '26', 'mr'], ['रेखा गुप्ता', 'female', '59', 'hi'], ['महेश शिंदे', 'male', '45', 'mr'],
    ['पूजा मिश्रा', 'female', '31', 'hi'], ['गणेश भोसले', 'male', '70', 'mr'], ['आशा तिवारी', 'female', '52', 'hi'],
    ['Farhan Shaikh', 'male', '36', 'en'], ['श्रद्धा कदम', 'female', '27', 'mr']
  ];
begin
  if exists (select 1 from auth.users where id = v_owner) then return; end if;

  perform pg_temp.demo_user(v_owner, 'owner@demo.arogyasetu.test', 'Asha Kulkarni');
  perform pg_temp.demo_user(v_admin, 'admin@demo.arogyasetu.test', 'Nikhil Rao');
  perform pg_temp.demo_user(v_meera, 'meera@demo.arogyasetu.test', 'Dr Meera Iyer');
  perform pg_temp.demo_user(v_ravi, 'ravi@demo.arogyasetu.test', 'Dr Ravi Kumar');
  perform pg_temp.demo_user(v_staff, 'staff@demo.arogyasetu.test', 'Priya Nair');
  perform pg_temp.demo_user(v_display, 'display@demo.arogyasetu.test', 'Waiting Room');

  perform pg_temp.act_as(v_owner);
  v_hospital := (public.create_hospital('Sahyadri Demo Hospital', 'Pune', '9876543210', false, gen_random_uuid())).id;
  perform public.hospital_update(v_hospital, '{"type": "hospital", "languages": ["en", "hi", "mr"]}');

  insert into public.hospital_members (hospital_id, user_id, role, full_name) values
    (v_hospital, v_admin, 'admin', 'Nikhil Rao'),
    (v_hospital, v_meera, 'doctor', 'Dr Meera Iyer'),
    (v_hospital, v_ravi, 'doctor', 'Dr Ravi Kumar'),
    (v_hospital, v_staff, 'staff', 'Priya Nair'),
    (v_hospital, v_display, 'display', 'Waiting Room');

  insert into public.doctors (hospital_id, member_id, full_name, specialty_code)
  select v_hospital, id, full_name, 'general_medicine' from public.hospital_members where user_id = v_meera
  returning id into v_meera_id;
  insert into public.doctors (hospital_id, member_id, full_name, specialty_code)
  select v_hospital, id, full_name, 'pediatrics' from public.hospital_members where user_id = v_ravi
  returning id into v_ravi_id;

  perform pg_temp.act_as(v_admin);
  perform public.block_save(v_meera_id, '{1,2,3,4,5,6}'::smallint[], '09:00', '13:00', 'morning', 30::smallint);
  perform public.block_save(v_meera_id, '{1,2,3,4,5}'::smallint[], '17:00', '20:00', 'evening', 20::smallint);
  perform public.block_save(v_ravi_id, '{1,2,3,4,5,6,7}'::smallint[], '10:00', '14:00', 'morning', null);

  perform pg_temp.act_as(v_staff);
  select id into v_session from public.sessions
   where doctor_id = v_ravi_id and session_date = private.hospital_today(v_hospital);

  for n in 1..20 loop
    v_patient := (public.patient_create(v_hospital, jsonb_build_object(
      'full_name', v_names[n][1], 'gender', v_names[n][2], 'age_years', v_names[n][3]::int,
      'preferred_language', v_names[n][4], 'phone', '98' || lpad(n::text, 8, '0'),
      'address_line', n || ' MG Road', 'city', 'Pune', 'pin', '411001'
    ), true) -> 'patient' ->> 'id')::uuid;

    if n <= 8 then
      v_appointment := (public.book_appointment(v_session, v_patient, gen_random_uuid())).id;
      if n <= 5 then perform public.check_in(v_appointment); end if;
    end if;
  end loop;

  perform set_config('request.jwt.claims', '', false);
end $$;

-- Plan 07b: a second hospital, so two demo logins see Choose Hospital (02b).
-- The owner owns both; Dr Meera Iyer is a visiting doctor here.
do $$
declare
  v_owner uuid := '10000000-0000-4000-8000-000000000001';
  v_meera uuid := '10000000-0000-4000-8000-000000000003';
  v_hospital uuid;
begin
  if not exists (select 1 from auth.users where id = v_owner) then return; end if;
  if exists (select 1 from public.hospitals where name = 'Sunrise City Clinic') then return; end if;

  perform pg_temp.act_as(v_owner);
  v_hospital := (public.create_hospital('Sunrise City Clinic', 'Mumbai', '9820012345', false, gen_random_uuid())).id;

  insert into public.hospital_members (hospital_id, user_id, role, full_name)
  values (v_hospital, v_meera, 'doctor', 'Dr Meera Iyer');
  insert into public.doctors (hospital_id, member_id, full_name, specialty_code)
  select v_hospital, id, full_name, 'general_medicine' from public.hospital_members
   where hospital_id = v_hospital and user_id = v_meera;

  perform set_config('request.jwt.claims', '', false);
end $$;

-- Plan 15: a family on one number (Patients 11b, 19) and a similar name for the
-- duplicate check (19d: typing "Riya Patil" finds Riya Patel). Ramesh and Sunita
-- have past completed visits, so Last visit shows.
do $$
declare
  v_staff uuid := '10000000-0000-4000-8000-000000000005';
  v_hospital uuid;
  v_member uuid;
  v_doctor uuid;
  v_block uuid;
  v_session uuid;
  v_ramesh uuid;
  v_sunita uuid;
  v_today date;
  v_day record;
begin
  select id into v_hospital from public.hospitals where name = 'Sahyadri Demo Hospital';
  if v_hospital is null then return; end if;
  if exists (select 1 from public.patients where hospital_id = v_hospital and phone = '9822044109') then return; end if;

  perform pg_temp.act_as(v_staff);
  v_ramesh := (public.patient_create(v_hospital, '{"full_name": "Ramesh Patil", "gender": "male", "dob": "1972-03-14",
    "phone": "9822044109", "address_line": "42, Senapati Bapat Road", "city": "Pune", "pin": "411004",
    "blood_group": "B+", "emergency_name": "Sunita Patil · Wife", "emergency_phone": "9822044110"}', true) -> 'patient' ->> 'id')::uuid;
  v_sunita := (public.patient_create(v_hospital, '{"full_name": "Sunita Patil", "gender": "female", "age_years": 49,
    "phone": "9822044109", "address_line": "42, Senapati Bapat Road", "city": "Pune", "pin": "411004"}', true) -> 'patient' ->> 'id')::uuid;
  perform public.patient_create(v_hospital, '{"full_name": "Aarav Patil", "gender": "male", "age_years": 6,
    "phone": "9822044109", "address_line": "42, Senapati Bapat Road", "city": "Pune", "pin": "411004",
    "guardian_name": "Sunita Patil", "guardian_relation": "mother"}', true);
  perform public.patient_create(v_hospital, '{"full_name": "Kamla Patil", "gender": "female", "age_years": 78,
    "phone": "9822044109", "address_line": "42, Senapati Bapat Road", "city": "Pune", "pin": "411004"}', true);
  perform public.patient_create(v_hospital, '{"full_name": "Riya Patel", "gender": "female", "age_years": 5,
    "phone": "9822044109", "address_line": "7, Model Colony", "city": "Pune", "pin": "411016",
    "guardian_name": "Neha Patel", "guardian_relation": "mother"}', true);
  perform set_config('request.jwt.claims', '', false);

  -- Past visits, written directly: the booking functions refuse past sessions.
  select m.id into v_member from public.hospital_members m where m.hospital_id = v_hospital and m.user_id = v_staff;
  select d.id into v_doctor from public.doctors d where d.hospital_id = v_hospital and d.full_name = 'Dr Meera Iyer';
  select b.id into v_block from public.schedule_blocks b where b.doctor_id = v_doctor and b.name = 'morning' limit 1;
  v_today := private.hospital_today(v_hospital);
  for v_day in select * from (values (v_ramesh, 7), (v_ramesh, 32), (v_sunita, 32)) as t(patient, days) loop
    select id into v_session from public.sessions where doctor_id = v_doctor and session_date = v_today - v_day.days and start_time = '09:00';
    if v_session is null then
      insert into public.sessions (hospital_id, doctor_id, block_id, session_date, start_time, end_time, name, status, next_token)
      values (v_hospital, v_doctor, v_block, v_today - v_day.days, '09:00', '13:00', 'morning', 'ended', 1)
      returning id into v_session;
    end if;
    insert into public.appointments (hospital_id, session_id, doctor_id, patient_id, token, status, completed_at, booked_by, client_request_id)
    select v_hospital, v_session, v_doctor, v_day.patient, s.next_token, 'completed', (v_today - v_day.days) + time '10:00', v_member, gen_random_uuid()
      from public.sessions s where s.id = v_session;
    update public.sessions set next_token = next_token + 1 where id = v_session;
  end loop;
end $$;

-- Plan 16: consultation fees for the demo doctors (shown on New Booking and the slip).
update public.doctors d set consultation_fee = f.fee
  from (values ('Dr Meera Iyer', 500), ('Dr Ravi Kumar', 400)) as f(name, fee)
 where d.full_name = f.name and d.consultation_fee is null
   and d.hospital_id = (select id from public.hospitals where name = 'Sahyadri Demo Hospital');
