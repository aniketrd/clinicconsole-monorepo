begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();

create function tests.add(p_fields jsonb, p_confirm boolean default false, p_as text default 'staff') returns text language sql as $$
  select tests.as_key(p_as, format('select public.patient_create(%L, %L::jsonb, %L)', tests.id('a'),
    jsonb_build_object('full_name', 'Base Name', 'phone', '9822222222', 'gender', 'male', 'age_years', 40,
      'address_line', '1 Road', 'city', 'Pune', 'pin', '411001', 'preferred_language', 'mr') || p_fields, p_confirm))
$$;

-- Phonetic keys
select is(private.phonetic_key('रमेश पाटील'), private.phonetic_key('Ramesh Patil'), 'रमेश पाटील = Ramesh Patil');
select is(private.phonetic_key('सुनीता'), private.phonetic_key('Sunita'), 'सुनीता = Sunita');
select is(private.phonetic_key('लक्ष्मी'), private.phonetic_key('Laxmi'), 'लक्ष्मी = Laxmi');
select is(private.phonetic_key('श्रद्धा'), private.phonetic_key('Shraddha'), 'श्रद्धा = Shraddha');
select is(private.phonetic_key('दीपक'), private.phonetic_key('Deepak'), 'दीपक = Deepak');
select is(private.translit_latin('रमेश'), 'ramesh', 'word-final inherent a is dropped');
select is(private.phonetic_key('Lakshmi'), private.phonetic_key('Laxmi'), 'Lakshmi = Laxmi');

-- Validation
select ok(tests.add('{"phone": "९८७६५४३२१०"}') like '%"phone": "9876543210"%', 'a Devanagari phone is stored in Latin digits');
select ok(tests.add('{"full_name": "Plus", "phone": "+91 98765-43211"}') like '%"phone": "9876543211"%', '+91 and dashes are stripped');
select ok(tests.add('{"full_name": "Zero", "phone": "09876543212"}') like '%"phone": "9876543212"%', 'a leading 0 is stripped');
select is(tests.add('{"phone": "12345"}'), 'invalid_phone', 'a bad phone is refused');
select is(tests.add('{"pin": "41"}'), 'invalid_pin', 'a bad PIN is refused');
select ok(tests.add('{"full_name": "Pin Ok", "pin": "४११००१"}') like '%"pin": "411001"%', 'a Devanagari PIN is converted');
select is(tests.add('{"email": "nope"}'), 'invalid_email', 'a bad email is refused');
select is(tests.add('{"dob": "2999-01-01"}'), 'invalid_dob', 'a future DOB is refused');
-- Plan 34: "today" is the hospital's day, not UTC's
select ok(tests.add(jsonb_build_object('full_name', 'Newborn', 'phone', '9855501234', 'dob', private.hospital_today(tests.id('a')),
  'guardian_name', 'Asha', 'guardian_relation', 'mother')) like '%patient%', 'born on the hospital''s today is accepted');
select is(tests.add(jsonb_build_object('dob', private.hospital_today(tests.id('a')) + 1)), 'invalid_dob', 'born on its tomorrow is refused');
select is(tests.add('{"age_years": 200}'), 'invalid_age', 'age over 130 is refused');
select is(tests.add(jsonb_build_object('full_name', repeat('a', 121))), 'too_long:full_name', 'over-long names are refused');
select is(tests.add(jsonb_build_object('allergies', repeat('क', 1001))), 'too_long:allergies', 'lengths count characters');
select ok(tests.add(jsonb_build_object('full_name', 'Devanagari Len', 'allergies', repeat('क', 1000))) like '%patient%', '1000 Devanagari characters fit');
select is(tests.add('{"preferred_language": "fr"}'), 'invalid_language', 'an unsupported language is refused');
select is(tests.add('{"age_years": 12}'), 'guardian_required', 'under 18 needs a guardian');
select ok(tests.add('{"full_name": "Young", "age_years": 12, "guardian_name": "Asha", "guardian_relation": "mother"}') like '%patient%', 'with a guardian is accepted');
select is((tests.add('{"full_name": "Lang"}')::jsonb)->'patient'->>'preferred_language', 'mr', 'preferred_language keeps the registering language');
select is(tests.as_key('owner', format($$select public.hospital_update(%L, '{"languages": ["en", "fr"]}')$$, tests.id('a'))), 'invalid_languages', 'hospitals.languages rejects an unsupported code');
select is(tests.as_key('owner', format($$select public.hospital_update(%L, '{"time_zone": "Mars/Base"}')$$, tests.id('a'))), 'invalid_time_zone', 'an unknown time zone is refused');
select is(tests.as_key('owner', format($$select public.hospital_update(%L, '{"nope": 1}')$$, tests.id('a'))), 'unknown_field:nope', 'an unknown field is refused');

-- Identity
select tests.patient('p1', 'Ramesh Patil', '9833333333', 'male', 55);
select is(tests.as_key('staff', format($$select public.patient_create(%L, %L::jsonb)->>'existing'$$, tests.id('a'),
  '{"full_name":"ramesh  patil","phone":"9833333333","gender":"male","age_years":55,"address_line":"x","city":"y","pin":"411001","preferred_language":"en"}')), 'true', 'same name and phone returns the existing patient');
select is((select count(*)::int from public.patients where phone = '9833333333'), 1, 'no second record');

-- Zero-width joiner
select tests.patient('p_zw', 'अर्जुन', '9844444444');
select is(tests.as_key('staff', format($$select public.patient_create(%L, %L::jsonb)->>'existing'$$, tests.id('a'),
  jsonb_build_object('full_name', U&'अर्\200Dजुन', 'phone', '9844444444', 'gender', 'male', 'age_years', 40, 'address_line', 'x', 'city', 'y', 'pin', '411001', 'preferred_language', 'hi'))), 'true', 'a zero-width joiner doesn''t hide a duplicate');

-- Cross-script
create function tests.try(p_name text, p_phone text, p_gender text, p_age int, p_confirm boolean default false) returns jsonb language sql as $$
  select tests.add(jsonb_build_object('full_name', p_name, 'phone', p_phone, 'gender', p_gender, 'age_years', p_age), p_confirm)::jsonb
$$;
select is(tests.try('रमेश पाटील', '9833333333', 'male', 54)->'possible_duplicates'->0->>'full_name', 'Ramesh Patil', 'रमेश पाटील, 54 finds Ramesh Patil, 55');
select ok(tests.try('रमेश पाटील', '9833333333', 'male', 54)->'possible_duplicates'->0 ? 'patient_code', 'the match carries the Patient ID');
select is(tests.try('रमेश पाटील', '9833333333', 'male', 54)->'patient', null, 'nothing is created without a decision');
select is(tests.try('रमेश पाटील', '9833333333', 'female', 54)->'possible_duplicates', null, 'a different gender isn''t flagged');
select is(tests.try('रमेश पाटील', '9855555555', 'male', 54)->'possible_duplicates', null, 'a different phone isn''t flagged');

select tests.patient('p2', 'Sunita', '9866666661', 'female', 30);
select tests.patient('p3', 'Laxmi', '9866666662', 'female', 30);
select tests.patient('p4', 'Shraddha', '9866666663', 'female', 30);
select tests.patient('p5', 'Deepak', '9866666664', 'male', 30);
select is(tests.try('सुनीता', '9866666661', 'female', 31)->'possible_duplicates'->0->>'full_name', 'Sunita', 'सुनीता finds Sunita');
select is(tests.try('लक्ष्मी', '9866666662', 'female', 31)->'possible_duplicates'->0->>'full_name', 'Laxmi', 'लक्ष्मी finds Laxmi');
select is(tests.try('श्रद्धा', '9866666663', 'female', 31)->'possible_duplicates'->0->>'full_name', 'Shraddha', 'श्रद्धा finds Shraddha');
select is(tests.try('दीपक', '9866666664', 'male', 31)->'possible_duplicates'->0->>'full_name', 'Deepak', 'दीपक finds Deepak');

select tests.patient('p6', 'Ramesh', '9877777777', 'male', 54);
select is((tests.add('{"full_name": "Mahesh", "phone": "9877777777", "age_years": 12, "guardian_name": "G", "guardian_relation": "father"}')::jsonb)->'possible_duplicates', null, 'Mahesh, 12 isn''t flagged against Ramesh, 54');
select ok(tests.try('रमेश पाटील', '9833333333', 'male', 54, true) ? 'patient', 'confirm_new creates the record');

-- Rename into a duplicate asks too
select tests.patient('p7', 'Suresh Kale', '9888888881', 'male', 40);
select tests.patient('p8', 'Mohan Kale', '9888888881', 'male', 40);
select ok(tests.as_key('staff', format($$select public.patient_update(%L, '{"full_name": "सुरेश काळे"}')$$, tests.id('p8'))) like '%possible_duplicates%', 'renaming into a duplicate asks');
select is(tests.as_key('staff', format($$select public.patient_update(%L, '{"full_name": "सुरेश काळे"}', true)->'patient'->>'full_name'$$, tests.id('p8'))), 'सुरेश काळे', 'confirming renames');
select is((select name_phonetic from public.patients where id = tests.id('p8')), private.phonetic_key('Suresh Kale'), 'patient_update recomputes name_phonetic');
select ok(exists (select 1 from public.audit_log where row_id = tests.id('p8') and action = 'update' and changes ? 'full_name'), 'edits are logged');

-- Search
select is(tests.as_key('staff', format($$select count(*) from public.find_patients(%L, '९८६६६६६६६१')$$, tests.id('a'))), '1', 'phone search works in Devanagari digits');
select is(tests.as_key('staff', format($$select count(*) from public.find_patients(%L, '+91 98666 66661')$$, tests.id('a'))), '1', 'phone search strips +91');
select is(tests.as_key('staff', format('select full_name from public.find_patients(%L, %L)', tests.id('a'),
  (select lower(left(patient_code, 4) || '-' || right(patient_code, 4)) from public.patients where id = tests.id('p2')))), 'Sunita', 'Patient ID works in any case, with a hyphen');
select is(tests.as_key('staff', format('select full_name from public.find_patients(%L, %L)', tests.id('a'),
  (select patient_code from public.patients where id = tests.id('p2')))), 'Sunita', 'Patient ID works without one');
select is(tests.as_key('owner_b', format($$select public.find_patients(%L, '9866666661')$$, tests.id('a'))), 'not_allowed', 'another hospital is refused');
select is((select count(*)::int from public.patients where patient_code !~ '^[0-9A-HJKMNP-TV-Z]{8}$'), 0, 'Patient IDs use the agreed alphabet');

-- Archive. This file registers more patients than the per-minute limit allows.
delete from private.rate_limits where action = 'patient_create';
select tests.new_session('s', 'd1');
select tests.book('ap', 's', 'p2');
select is(tests.as_key('staff', format($$select public.patient_archive(%L, 'duplicate')$$, tests.id('p2'))), 'patient_has_active_appointment', 'archiving is refused with an active appointment');
select tests.as_key('staff', format($$select public.cancel_appointment(%L, 'patient_request')$$, tests.id('ap')));
select is(tests.as_key('staff', format($$select (public.patient_archive(%L, 'duplicate')).is_archived$$, tests.id('p2'))), 'true', 'then it archives');
select is(tests.as_key('staff', format($$select count(*) from public.find_patients(%L, '9866666661')$$, tests.id('a'))), '0', 'archived patients leave search');
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('s'), tests.id('p2'))), 'patient_archived', 'archived patients can''t be booked');
select is(tests.try('सुनीता', '9866666661', 'female', 31)->'possible_duplicates', null, 'archived patients are never suggested');
select is(tests.as_key('staff', format('select public.patient_unarchive(%L)', tests.id('p2'))), 'not_allowed', 'staff can''t unarchive');
select is(tests.as_key('owner', format('select (public.patient_unarchive(%L)).is_archived', tests.id('p2'))), 'false', 'owners unarchive');
select tests.as_key('staff', format($$select public.patient_archive(%L, 'duplicate')$$, tests.id('p2')));
select tests.patient('p2b', 'Sunita', '9866666661', 'female', 30);
select is(tests.as_key('owner', format('select public.patient_unarchive(%L)', tests.id('p2'))), 'duplicate_patient', 'unarchiving refuses a name now in use');

select is(tests.as_key('staff', format('select public.patient_update(%L, %L::jsonb)', tests.id('p1'), '{"pin": "1"}')), 'invalid_pin', 'patient_update validates');

-- Plan 15: last_visit counts completed visits up to today only
select tests.patient('lv', 'Kiran Joshi', '9844444441', 'male', 40);
select tests.new_session('lv_s', 'd1');
select tests.new_session('lv_f', 'd1', 2);
select tests.book('lv_a', 'lv_s', 'lv');
select is(tests.try('Kiran Joshee', '9844444441', 'male', 41)->'possible_duplicates'->0->>'last_visit', null, 'a booked visit isn''t a last visit');
update public.appointments set status = 'completed' where id = tests.id('lv_a');
select tests.book('lv_b', 'lv_f', 'lv');
select is(tests.try('Kiran Joshee', '9844444441', 'male', 41)->'possible_duplicates'->0->>'last_visit',
          private.hospital_today(tests.id('a'))::text, 'the completed visit today is the last visit, not the future booking');
-- Plan 17: search as you type
create function tests.search(p_query text, p_as text default 'staff', p_hospital text default 'a') returns text language sql as $$
  select tests.as_key(p_as, format('select coalesce(string_agg(full_name, %L order by full_name), %L) from public.search_patients(%L, %L)', ', ', 'none', tests.id(p_hospital), p_query))
$$;
select tests.patient('s1', 'Ramesh Patil', '9822044109', 'male', 54);
select tests.patient('s2', 'Sunita Patil', '9822044109', 'female', 49);
select tests.patient('s3', 'Vikas Deshmukh', '9423110982', 'male', 32);
select ok(tests.search('pat') like '%Ramesh Patil%Sunita Patil%', 'a name part finds both Patils');
select ok(tests.search('रमेश') like '%Ramesh Patil%', 'Devanagari finds the Latin name');
select ok(tests.search('98220') like '%Ramesh Patil%' and tests.search('98220') not like '%Vikas%', 'digits match the start of the phone');
select ok(tests.search('+91 9822044109') like '%Sunita Patil%', '+91 is dropped');
select ok(tests.search(lower(left((select patient_code from public.patients where id = tests.id('s3')), 4))) like '%Vikas Deshmukh%', 'a lower-case Patient ID start finds the patient');
select is(tests.search('p'), 'none', 'one letter returns nothing');
select is(tests.search('98'), 'none', 'two digits return nothing');
select is(tests.search('%_'), 'none', 'wildcards are not patterns');
select is(tests.search('pat', 'display'), 'not_allowed', 'display logins cannot search');
select is(tests.search('pat', 'staff', 'b'), 'not_allowed', 'another hospital is refused');
select tests.as_key('staff', format($$select public.patient_archive(%L, 'test')$$, tests.id('s3')));
select is(tests.search('vikas'), 'none', 'archived patients are hidden');

select * from finish();
rollback;
