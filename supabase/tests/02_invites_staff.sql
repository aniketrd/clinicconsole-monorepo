begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();

create function tests.invite(p_key text, p_email text, p_role text, p_as text default 'owner') returns uuid language sql as $$
  select tests.put(p_key, (tests.as_key(p_as, format('select (public.invite_create(%L, %L, %L, %L)).id', tests.id('a'), 'Invited ' || p_key, p_email, p_role)))::uuid)
$$;
create function tests.code(p_key text) returns text language sql stable as $$ select code from public.invites where id = tests.id(p_key) $$;
create function tests.token(p_key text) returns text language sql stable as $$ select link_token from public.invites where id = tests.id(p_key) $$;

-- Access removed and Rejoin (plan 09b)
create function tests.rj_member() returns uuid language sql stable as $$
  select id from public.hospital_members where user_id = tests.id('rj') and hospital_id = tests.id('a')
$$;
select tests.new_user('rj');
select tests.invite('r1', tests.email('rj'), 'staff');
select tests.as_key('rj', format('select public.invite_accept(%L)', tests.code('r1')));
select is(tests.as_key('rj', 'select full_name from public.my_memberships()'), 'Invited r1', 'my_memberships returns the member''s name');
select tests.as_key('owner', format('select public.member_deactivate(%L)', tests.rj_member()));
select is(tests.as_key('rj', 'select count(*) from public.my_rejoin_invites()'), '0', 'removed with no invite: nothing to rejoin');

select tests.invite('r2', tests.email('rj'), 'doctor');
select is(tests.as_key('rj', 'select hospital_name || '' / '' || role || '' / '' || (invited_by is not null) from public.my_rejoin_invites()'), 'Asha Clinic / doctor / true', 'removed and invited again: the invite shows');
select ok(pg_get_function_result('public.my_rejoin_invites()'::regprocedure) not like '%code%', 'the code is never returned');
select is(tests.as_user(null, 'select count(*) from public.my_rejoin_invites()'), 'permission denied for function my_rejoin_invites', 'anon can''t call it');

select tests.new_user('fresh');
select tests.invite('r3', tests.email('fresh'), 'staff');
select is(tests.as_key('fresh', 'select count(*) from public.my_rejoin_invites()'), '0', 'an invite without a removed membership stays hidden');
select is(tests.as_key('staff', 'select count(*) from public.my_rejoin_invites()'), '0', 'an active member sees nothing');

update public.invites set expires_at = now() - interval '1 minute' where id = tests.id('r2');
select is(tests.as_key('rj', 'select count(*) from public.my_rejoin_invites()'), '0', 'an expired invite is hidden');
update public.invites set expires_at = now() + interval '7 days' where id = tests.id('r2');
update public.hospitals set status = 'closed' where id = tests.id('a');
select is(tests.as_key('rj', 'select count(*) from public.my_rejoin_invites()'), '0', 'a closed hospital is hidden');
update public.hospitals set status = 'active' where id = tests.id('a');

select is(tests.as_key('rj', format('select public.invite_accept(%L)->>%L', tests.code('r2'), 'ok')), 'true', 'the code from 02d rejoins');
select is(tests.as_key('rj', 'select member_status || '' / '' || role from public.my_memberships()'), 'active / doctor', 'the old record is active again with the new role');
select is(tests.as_key('rj', 'select count(*) from public.my_rejoin_invites()'), '0', 'nothing left to rejoin');

select tests.as_key('owner', format('select public.member_deactivate(%L)', tests.rj_member()));
select tests.invite('r4', tests.email('rj'), 'staff');
select tests.as_key('owner', format('select public.invite_revoke(%L)', tests.id('r4')));
select is(tests.as_key('rj', 'select count(*) from public.my_rejoin_invites()'), '0', 'a revoked invite is hidden');

-- Preview
select tests.new_user('newbie');
select tests.invite('i1', tests.email('newbie'), 'staff');
select is(tests.as_user(null, format('select hospital_name from public.invite_preview(%L)', tests.token('i1'))), 'Asha Clinic', 'anon previews with the link token');
select is(tests.as_user(null, format('select count(*) from public.invite_preview(%L)', tests.code('i1'))), '0', 'the code alone previews nothing');
select is(tests.as_key('owner', format('select (public.invite_create(%L, %L, %L, %L)).id', tests.id('a'), 'X', 'x@test.invalid', 'owner')), 'invalid_role', 'nobody is invited as owner');
select is(tests.as_key('staff', format('select public.invite_create(%L, %L, %L, %L)', tests.id('a'), 'X', 'x@test.invalid', 'staff')), 'not_allowed', 'staff can''t invite');
select is(tests.as_key('owner', format('select public.invite_create(%L, %L, %L, %L)', tests.id('a'), 'X', tests.email('newbie'), 'staff')), 'invite_exists', 'one pending invite per email');

-- Accept
select is(tests.as_key('staff', format('select public.invite_accept(%L)->>%L', tests.code('i1'), 'error')), 'invite_invalid', 'wrong email fails');
select is(tests.as_key('newbie', format('select public.invite_accept(%L)->>%L', lower(tests.code('i1')), 'ok')), 'true', 'a new login accepts with the code, any case');
select is((select role::text from public.hospital_members where user_id = tests.id('newbie')), 'staff', 'the staff record exists');
select is(tests.as_key('newbie', 'select count(*) from public.hospitals'), '1', 'the new member sees the hospital');

select tests.invite('i2', tests.email('owner_b'), 'doctor');
select is(tests.as_key('owner_b', format('select public.invite_accept(%L)->>%L', tests.token('i2'), 'ok')), 'true', 'an existing login accepts with the link token');
select is((select member_id is not null from public.doctors d join public.invites i on i.doctor_id = d.id where i.id = tests.id('i2')), true, 'the doctor row is linked');
select is(tests.as_key('owner_b', 'select count(*) from public.hospitals'), '2', 'one login, two hospitals');

select tests.new_user('late');
select tests.invite('i3', tests.email('late'), 'staff');
select tests.as_key('owner', format('select public.invite_revoke(%L)', tests.id('i3')));
select is(tests.as_key('late', format('select public.invite_accept(%L)->>%L', tests.code('i3'), 'error')), 'invite_invalid', 'a revoked code fails');
select tests.new_user('slow');
select tests.invite('i4', tests.email('slow'), 'staff');
update public.invites set expires_at = now() - interval '1 minute' where id = tests.id('i4');
select is(tests.as_key('slow', format('select public.invite_accept(%L)->>%L', tests.code('i4'), 'error')), 'invite_invalid', 'an expired code fails');
select tests.as_key('owner', format('select public.invite_renew(%L)', tests.id('i4')));
select is(tests.as_key('slow', format('select public.invite_accept(%L)->>%L', tests.code('i4'), 'ok')), 'true', 'a renewed code works');

-- Wrong codes lock
select tests.new_user('guesser');
select is(tests.as_key('guesser', format($$select public.invite_accept('AAAAAAA%s')->>'error'$$, n % 10)), 'invite_invalid', 'wrong code ' || n)
  from generate_series(1, 10) n;
select is(tests.as_key('guesser', $$select public.invite_accept('AAAAAAAA')$$), 'rate_limited', 'the 11th wrong code is locked');

-- Join check while signed out (plan 09)
create function tests.hcode(p_key text) returns text language sql stable as $$ select code from public.hospitals where id = tests.id(p_key) $$;
create function tests.check(p_as text, p_email text, p_hospital text, p_code text) returns text language sql as $$
  select tests.as_key(p_as, format('select public.invite_check(%L, %L, %L)::text', p_email, p_hospital, p_code))
$$;
select tests.new_user('joiner');
select tests.invite('j1', tests.email('joiner'), 'staff');
select is((tests.check(null, upper(tests.email('joiner')), lower(tests.hcode('a')), lower(left(tests.code('j1'), 4) || '-' || right(tests.code('j1'), 4))))::jsonb->>'ok', 'true', 'anon checks with email, Hospital ID and code, any case, with a dash');
select is((tests.check(null, tests.email('joiner'), tests.hcode('a'), tests.code('j1')))::jsonb->>'has_account', 'true', 'has_account is true for an existing login');
select is((tests.check(null, tests.email('joiner'), tests.hcode('a'), tests.code('j1')))::jsonb->>'invited_by', 'Owner A', 'the inviter''s name comes back');
select is((tests.check(null, tests.email('joiner'), tests.hcode('b'), tests.code('j1')))::jsonb->>'error', 'invite_invalid', 'the wrong Hospital ID fails');
select is((tests.check(null, 'someone@test.invalid', tests.hcode('a'), tests.code('j1')))::jsonb->>'error', 'invite_invalid', 'the wrong email fails');
select tests.invite('j2', 'brand.new@test.invalid', 'doctor');
select is((tests.check(null, 'brand.new@test.invalid', tests.hcode('a'), tests.code('j2')))::jsonb->>'has_account', 'false', 'has_account is false for a new email');
select is((tests.check(null, tests.email('joiner'), tests.hcode('a'), 'ZZZZZZZ' || n % 10))::jsonb->>'error', 'invite_invalid', 'wrong join code ' || n)
  from generate_series(1, 10) n;
select is((tests.check(null, tests.email('joiner'), tests.hcode('a'), tests.code('j1')))::jsonb->>'error', 'invite_invalid', 'after 10 wrong codes even the right one fails');
select is((tests.check(null, 'brand.new@test.invalid', tests.hcode('a'), tests.code('j2')))::jsonb->>'ok', 'true', 'other invites are not locked');
select tests.as_key('owner', format('select public.invite_renew(%L)', tests.id('j1')));
select is((tests.check(null, tests.email('joiner'), tests.hcode('a'), tests.code('j1')))::jsonb->>'ok', 'true', 'a new code unlocks the check');
update public.invites set expires_at = now() - interval '1 minute' where id = tests.id('j2');
select is((tests.check(null, 'brand.new@test.invalid', tests.hcode('a'), tests.code('j2')))::jsonb->>'error', 'invite_invalid', 'an expired invite fails');
select is((select count(*)::int from private.rate_limits where action = 'invite_check' and user_id = private.invite_check_key(tests.id('a'), 'nobody@test.invalid')), 0, 'unknown emails leave no rows');

-- Pending role changes and revoking doctor invites
select tests.invite('r1', 'role.change@test.invalid', 'doctor');
select is(tests.as_key('staff', format($$select public.invite_set_role(%L, 'staff')$$, tests.id('r1'))), 'not_allowed', 'staff can''t change an invite');
select is(tests.as_key('owner', format($$select (public.invite_set_role(%L, 'staff')).doctor_id$$, tests.id('r1'))), '(null)', 'moving a doctor invite to staff unlinks the doctor row');
select is((select count(*)::int from public.doctors where hospital_id = tests.id('a') and full_name = 'Invited r1' and is_active), 0, 'and the doctor row is inactive');
select is(tests.as_key('owner', format($$select (public.invite_set_role(%L, 'doctor')).doctor_id is not null$$, tests.id('r1'))), 'true', 'moving back to doctor makes a doctor row');
select is(tests.as_key('owner', format($$select public.invite_set_role(%L, 'owner')$$, tests.id('r1'))), 'invalid_role', 'nobody is invited as owner');
select tests.as_key('owner', format('select public.invite_revoke(%L)', tests.id('r1')));
select is((select is_active from public.doctors d join public.invites i on i.doctor_id = d.id where i.id = tests.id('r1')), false, 'revoking a doctor invite retires its doctor row');
select is(tests.as_key('owner', format($$select public.invite_set_role(%L, 'staff')$$, tests.id('r1'))), 'status_changed', 'a revoked invite can''t change role');

-- Staff list
select is(tests.as_key('owner', format('select count(*) from public.staff_members(%L) where email is not null', tests.id('a'))),
          (select count(*)::text from public.hospital_members where hospital_id = tests.id('a') and status = 'active'), 'owners see every active member with an email');
select is(tests.as_key('admin', format('select count(*) > 0 from public.staff_members(%L)', tests.id('a'))), 'true', 'admins see the list');
select is(tests.as_key('staff', format('select public.staff_members(%L)', tests.id('a'))), 'not_allowed', 'staff can''t');
select is(tests.as_key('doctor', format('select public.staff_members(%L)', tests.id('a'))), 'not_allowed', 'doctors can''t');
select is(tests.as_key('owner', format('select public.staff_members(%L)', tests.id('b'))), 'not_allowed', 'another hospital''s list is refused');
select is(tests.as_user(null, format('select public.staff_members(%L)', tests.id('a'))), 'permission denied for function staff_members', 'signed out is refused');

-- Last owner
-- Only an owner can change an owner and nobody changes themselves, so the trigger is
-- the last-owner guard; check it at the table.
create function tests.table_error(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'ok'; exception when others then return sqlerrm; end $$;
select is(tests.table_error(format($$update public.hospital_members set role = 'staff' where id = %L$$, tests.id('m_owner'))), 'last_owner', 'the last owner can''t be demoted');
select is(tests.table_error(format($$update public.hospital_members set status = 'deactivated' where id = %L$$, tests.id('m_owner'))), 'last_owner', 'the last owner can''t be deactivated');
select is(tests.as_key('admin', format('select public.member_deactivate(%L)', tests.id('m_owner'))), 'not_allowed', 'admins can''t touch owners');
select is(tests.as_key('admin', format('select public.member_make_owner(%L)', tests.id('m_staff'))), 'not_allowed', 'admins can''t make owners');
select is(tests.as_key('owner', format('select (public.member_make_owner(%L)).role', tests.id('m_admin'))), 'owner', 'owners make owners');
select is(tests.as_key('owner', format($$select public.member_set_role(%L, 'staff')$$, tests.id('m_owner'))), 'not_allowed', 'nobody changes their own role');
select is(tests.as_key('owner', format('select public.member_deactivate(%L)', tests.id('m_owner'))), 'not_allowed', 'nobody deactivates themselves');
select is(tests.as_key('admin', format($$select (public.member_set_role(%L, 'staff')).role$$, tests.id('m_owner'))), 'staff', 'with two owners, one owner can demote the other');

-- Doctor exit
select tests.new_session('s', 'd1', 1);
select tests.patient('p', 'Sita Rao');
select tests.book('ap', 's', 'p');
select is(tests.as_key('admin', format('select public.member_deactivate(%L)', tests.id('m_doctor'))), 'doctor_has_bookings', 'deactivating a booked doctor is refused');
select is(tests.as_key('admin', format($$select public.member_set_role(%L, 'staff')$$, tests.id('m_doctor'))), 'doctor_has_bookings', 'changing a booked doctor''s role is refused');
select is(tests.as_key('admin', format($$select public.doctor_update(%L, '{"is_active": false}')$$, tests.id('d1'))), 'doctor_has_bookings', 'deactivating a booked doctor row is refused');
update public.doctors set member_id = tests.id('m_admin') where id = tests.id('d1');
select is(tests.as_key('admin', format('select public.set_i_am_doctor(%L, false)', tests.id('a'))), 'doctor_has_bookings', 'turning off I''m also a doctor is refused while booked');
update public.doctors set member_id = tests.id('m_doctor') where id = tests.id('d1');
select is(tests.as_key('admin', format($$select public.doctor_cancel_future(%L, 'Away')->'patients'->0->>'full_name'$$, tests.id('d1'))), 'Sita Rao', 'doctor_cancel_future returns the patients to contact');
select is(tests.status('ap'), 'cancelled', 'the booking is cancelled');
select is((select cancel_reason::text from public.appointments where id = tests.id('ap')), 'doctor_unavailable', 'with reason doctor_unavailable');
select is(tests.as_key('admin', format('select (public.member_deactivate(%L)).status', tests.id('m_doctor'))), 'deactivated', 'then the doctor can leave');
select is((select is_active from public.doctors where id = tests.id('d1')), false, 'and the doctor row is inactive');

-- Specialty
select is(tests.as_key('admin', format($$select public.doctor_update(%L, '{"specialty_code": "other"}')$$, tests.id('d2'))), 'invalid_specialty', 'other needs specialty_other');
select is(tests.as_key('admin', format($$select public.doctor_update(%L, '{"specialty_code": "ent", "specialty_other": "x"}')$$, tests.id('d2'))), 'invalid_specialty', 'any other code rejects specialty_other');
select is(tests.as_key('admin', format($$select (public.doctor_update(%L, '{"specialty_code": "other", "specialty_other": "Ayurveda"}')).specialty_other$$, tests.id('d2'))), 'Ayurveda', 'other with text is accepted');

-- Registration
select tests.new_user('founder', 'Founder');
select is(tests.as_key('founder', $$select (public.create_hospital('Idem Clinic', 'Pune', '9876543210', false, '00000000-0000-4000-8000-000000000001')).id = (public.create_hospital('Idem Clinic', 'Pune', '9876543210', false, '00000000-0000-4000-8000-000000000001')).id$$), 'true', 'a repeated request returns the first hospital');
select is((select count(*)::int from public.hospitals where created_by = tests.id('founder')), 1, 'one hospital created');
select is((select full_name from public.hospital_members where user_id = tests.id('founder')), 'Founder', 'the owner takes the sign-up name');
select is((select role::text from public.hospital_members where user_id = tests.id('founder')), 'owner', 'the caller is always the owner');
select matches((select code from public.hospitals where created_by = tests.id('founder')), '^PUN-IC-[0-9]{4}$', 'the hospital code is city, name initials and four digits');
select is(tests.as_key('founder', $$select (public.create_hospital('Idem Clinic', 'Pune', '9876543210', false, '00000000-0000-4000-8000-000000000001')).code$$),
          (select code from public.hospitals where created_by = tests.id('founder')), 'a repeated request returns the same code');
select is(private.hospital_code_prefix('पुणे', 'सह्याद्री'), 'PUN-SA', 'Devanagari names and cities are transliterated');
select is(private.hospital_code_prefix('', 'A'), 'XXX-AX', 'missing letters become X');

select tests.new_user('addressed', 'Addressed');
select is(tests.as_key('addressed', $$select row(h.address_line, h.state, h.pin)::text from public.create_hospital('Address Clinic', 'Pune', '9876543210', false, gen_random_uuid(), '42, Senapati Bapat Road', 'Maharashtra', '४११००४') h$$),
          '("42, Senapati Bapat Road",Maharashtra,411004)', 'address, state and PIN are saved, with Devanagari digits converted');
select is(tests.as_key('addressed', $$select public.create_hospital('Bad Pin Clinic', 'Pune', '9876543210', false, gen_random_uuid(), null, null, '4110')$$), 'invalid_pin', 'a short PIN is refused');

select tests.new_user('spammer');
select ok(tests.as_key('spammer', format($$select (public.create_hospital('Clinic %s', 'Pune', '9876543210', false, gen_random_uuid())).id$$, n)) ~ '^[0-9a-f-]{36}$', 'hospital ' || n)
  from generate_series(1, 3) n;
select is(tests.as_key('spammer', $$select public.create_hospital('Clinic 4', 'Pune', '9876543210', false, gen_random_uuid())$$), 'too_many_unverified_hospitals', 'a 4th unverified hospital is refused');

select tests.new_user('busy');
delete from private.rate_limits where user_id = tests.id('busy');
insert into private.rate_limits select tests.id('busy'), 'create_hospital', private.window_start('1 day'), 3, now() + interval '1 day';
select is(tests.as_key('busy', $$select public.create_hospital('Clinic', 'Pune', '9876543210', false, gen_random_uuid())$$), 'rate_limited', 'a 4th hospital in a day is rate limited');

-- Own record and suspended-free basics
select is(tests.as_key('staff', format($$select (public.member_update_self(%L, '{"full_name": "Asha S"}')).full_name$$, tests.id('a'))), 'Asha S', 'members edit their own name');
-- Plan 26: an optional mobile; a rename also renames the doctor record.
select is(tests.as_key('staff', format($$select (public.member_update_self(%L, '{"phone": "+91 98220 44109"}')).phone$$, tests.id('a'))), '9822044109', 'members save their mobile');
select is(tests.as_key('staff', format($$select public.member_update_self(%L, '{"phone": "12345"}')$$, tests.id('a'))), 'invalid_phone', 'a bad mobile is refused');
select is(tests.as_key('staff', format($$select coalesce((public.member_update_self(%L, '{"phone": ""}')).phone, 'none')$$, tests.id('a'))), 'none', 'blank clears the mobile');
select is(tests.as_key('staff', format($$select public.member_update_self(%L, '{"role": "owner"}')$$, tests.id('a'))), 'unknown_field:role', 'only name and mobile can change');
select is(tests.as_key('staff', format($$select public.member_update_self(%L, '{"full_name": ""}')$$, tests.id('a'))), 'required:full_name', 'the name stays required');
select tests.as_key('doctor2', format($$select public.member_update_self(%L, '{"full_name": "Dr Renamed"}')$$, tests.id('a')));
select is((select d.full_name from public.doctors d join public.hospital_members m on m.id = d.member_id where m.user_id = tests.id('doctor2') and m.hospital_id = tests.id('a')), 'Dr Renamed', 'a rename renames the doctor record');
-- Plan 28: the app language is saved per staff record.
select is(tests.as_key('staff', format($$select (public.member_update_self(%L, '{"app_language": "hi"}')).app_language$$, tests.id('a'))), 'hi', 'members save their app language');
select is(tests.as_key('staff', format($$select public.member_update_self(%L, '{"app_language": "xx"}')$$, tests.id('a'))), 'invalid_language', 'an unknown language is refused');
select is(tests.as_key('staff', format('select app_language from public.my_memberships() where hospital_id = %L', tests.id('a'))), 'hi', 'my_memberships returns it');
select is(tests.as_key('staff', format($$select (public.member_update_self(%L, '{"full_name": "Asha S"}')).app_language$$, tests.id('a'))), 'hi', 'other edits keep the language');
-- Plan 26: registration numbers on the hospital.
select is(tests.as_key('admin', format($$select (public.hospital_update(%L, '{"hfr_id": " IN2710000123 ", "cea_reg_no": "CEA/2021/8849"}')).hfr_id$$, tests.id('a'))), 'IN2710000123', 'owners (admin is an owner by now) save the HFR ID');
select is((select cea_reg_no from public.hospitals where id = tests.id('a')), 'CEA/2021/8849', 'and the Clinical Establishment number');
select is(tests.as_key('admin', format($$select public.hospital_update(%L, json_build_object('hfr_id', repeat('x', 41))::jsonb)$$, tests.id('a'))), 'too_long:hfr_id', 'the HFR ID is length-checked');
select is(tests.as_key('admin', format($$select coalesce((public.hospital_update(%L, '{"hfr_id": ""}')).hfr_id, 'none')$$, tests.id('a'))), 'none', 'blank clears the HFR ID');
select is(tests.as_key('staff', format($$select public.hospital_update(%L, '{"hfr_id": "X"}')$$, tests.id('a'))), 'not_allowed', 'staff can''t change hospital details');
select is(tests.as_key('staff', format('select public.member_touch(%L)', tests.id('a'))), '', 'member_touch runs');
select ok((select last_seen_at is not null from public.hospital_members where id = tests.id('m_staff')), 'last_seen_at recorded');
-- Own memberships
select is(tests.as_key('staff', 'select count(*) from public.my_memberships()'), '1', 'a member sees their one membership');
select is(tests.as_key('staff', format('select count(*) from public.my_memberships() where hospital_id = %L', tests.id('b'))), '0', 'no other hospital appears');
select is(tests.as_key('display', 'select role from public.my_memberships()'), 'display', 'a display login reads its own role');
select tests.new_user('nobody');
select is(tests.as_key('nobody', 'select count(*) from public.my_memberships()'), '0', 'a login with no hospital gets no rows');

insert into private.rate_limits select tests.id('display'), 'write', private.window_start('1 minute'), 120, now() + interval '1 minute';
select is(tests.as_key('display', format('select public.member_touch(%L)', tests.id('a'))), 'rate_limited', 'the 121st member_touch in a minute is rate limited');

select is(tests.as_key('admin', format('select (public.member_deactivate(%L)).status', tests.id('m_staff'))), 'deactivated', 'the staff member is removed');
select is(tests.as_key('staff', 'select member_status from public.my_memberships()'), 'deactivated', 'a removed member still reads their own status');
select is(tests.as_key('staff', 'select count(*) from public.hospital_members'), '0', 'and still reads no staff records');

update public.hospitals set status = 'closed' where id = tests.id('b');
select is(tests.as_key('owner_b', format('select hospital_status from public.my_memberships() where hospital_id = %L', tests.id('b'))), 'closed', 'a closed hospital shows as closed');

select * from finish();
rollback;
