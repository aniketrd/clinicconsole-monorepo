begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();
select tests.new_session('s', 'd1');
select tests.patient('p', 'Ramesh Patil');
select tests.book('ap', 's', 'p');
select tests.as_key('doctor', format($$select public.note_save(%L, 'Fever')$$, tests.id('ap')));
select tests.as_key('owner', format($$select public.invite_create(%L, 'New Person', 'new@test.invalid', 'staff')$$, tests.id('a')));

-- Every readable table, as a member of hospital B: nothing from hospital A.
select is(tests.as_key('owner_b', format('select count(*) from public.%I where %I = %L', t, c, tests.id('a'))), '0', 'hospital B sees no ' || t || ' rows of A')
  from (values ('hospitals', 'id'), ('hospital_members', 'hospital_id'), ('doctors', 'hospital_id'), ('invites', 'hospital_id'),
               ('audit_log', 'hospital_id'), ('schedule_blocks', 'hospital_id'), ('sessions', 'hospital_id'), ('patients', 'hospital_id'),
               ('appointments', 'hospital_id'), ('appointment_events', 'hospital_id'), ('consultation_notes', 'hospital_id')) v(t, c);

select ok(tests.as_key('staff', 'select count(*) from public.patients')::int = 1, 'staff see their own patients');

-- Roles
select is(tests.as_key('staff', 'select count(*) from public.invites'), '0', 'staff can''t read invites');
select is(tests.as_key('staff', 'select count(*) from public.audit_log'), '0', 'staff can''t read audit_log');
select is(tests.as_key('owner', 'select count(*) from public.consultation_notes'), '0', 'owners can''t read notes');
select is(tests.as_key('admin', 'select count(*) from public.consultation_notes'), '0', 'admins can''t read notes');
select is(tests.as_key('staff', 'select count(*) from public.consultation_notes'), '1', 'staff read notes');
select is(tests.as_key('doctor2', 'select count(*) from public.consultation_notes'), '1', 'doctors read notes');
select ok(tests.as_key('owner', 'select count(*) from public.invites')::int = 1, 'owners read invites');
select ok(tests.as_key('owner', 'select count(*) from public.audit_log')::int > 0, 'owners read audit_log');
select is(tests.as_key('owner', $$select count(*) from public.audit_log where table_name = 'consultation_notes'$$), '0', 'note edits are hidden from owners in audit_log');

-- An owner who is also a doctor reads notes.
select tests.as_key('owner', format('select public.set_i_am_doctor(%L, true)', tests.id('a')));
select is(tests.as_key('owner', 'select count(*) from public.consultation_notes'), '1', 'owner-doctors read notes');

-- Direct writes
select is(tests.as_key('owner', format('insert into public.%I default values', t)), 'permission denied for table ' || t, 'no direct insert on ' || t)
  from unnest(array['hospitals', 'hospital_members', 'specialties', 'doctors', 'invites', 'audit_log', 'schedule_blocks', 'sessions', 'patients', 'appointments', 'appointment_events', 'consultation_notes']) t;
select is(tests.as_key('owner', format('update public.%I set created_at = now()', t)), 'permission denied for table ' || t, 'no direct update on ' || t)
  from unnest(array['hospitals', 'hospital_members', 'doctors', 'invites', 'patients', 'sessions', 'appointments', 'consultation_notes']) t;
select is(tests.as_key('owner', format('delete from public.%I', t)), 'permission denied for table ' || t, 'no direct delete on ' || t)
  from unnest(array['hospitals', 'hospital_members', 'specialties', 'doctors', 'invites', 'audit_log', 'schedule_blocks', 'sessions', 'patients', 'appointments', 'appointment_events', 'consultation_notes']) t;

-- Structure
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 0, 'every public table has row rules');
select is((select count(*)::int from pg_constraint c join pg_namespace n on n.oid = c.connamespace
            where n.nspname = 'public' and c.contype = 'f' and c.confdeltype <> 'r'), 0, 'every foreign key is on delete restrict');
select is((select string_agg(c.conrelid::regclass::text || '.' || a.attname, ', ') from pg_constraint c
             join pg_namespace n on n.oid = c.connamespace
             join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
            where n.nspname = 'public' and c.contype = 'f'
              and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])), null, 'every foreign key is indexed');
select is((select count(*)::int from information_schema.columns
            where table_schema = 'public' and table_name in (select tablename from pg_tables where schemaname = 'public')
              and data_type = 'character varying'), 0, 'no varchar columns');
select is((select string_agg(p.proname, ', ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname in ('public', 'private') and p.prosecdef and p.prorettype <> 'event_trigger'::regtype
              and not coalesce('search_path=""' = any (p.proconfig), false)), null,
          'every definer function pins search_path');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'private' and has_function_privilege('anon', p.oid, 'execute')), 0, 'anon can run nothing in private');
select ok(not has_function_privilege('authenticated', 'private.require_role(uuid, public.member_role[])', 'execute'), 'the app can''t call require_role');
select ok(not has_function_privilege('authenticated', 'private.fail(text, text, text)', 'execute'), 'the app can''t call internal helpers');

-- Every public function refuses anon and strangers.
select is(tests.as_user(null, format('select public.%I(%s)', p.proname, (
            select string_agg('null', ',') from generate_series(1, p.pronargs - p.pronargdefaults)))),
          'permission denied for function ' || p.proname, p.proname || ' refuses anon')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname not in ('invite_preview', 'invite_check') and p.prokind = 'f';
-- The signed-out join check (plan 09) answers anon, but only with the uniform failure.
select is(tests.as_user(null, $$select public.invite_check(null, null, null)::text$$), '{"ok": false, "error": "invite_invalid"}', 'invite_check gives anon nothing without a match');

select tests.new_user('stranger');
create function tests.refuses_stranger(p regprocedure) returns boolean language plpgsql as $$
declare
  v_args text;
  v_result text;
begin
  select string_agg(case
           when t::regtype = 'uuid'::regtype then format('%L', tests.id('s'))
           when t::regtype = 'text'::regtype then quote_literal('x')
           when t::regtype = 'jsonb'::regtype then quote_literal('{}') || '::jsonb'
           when t::regtype = 'boolean'::regtype then 'true'
           when t::regtype = 'time without time zone'::regtype then $q$'09:00'::time$q$
           when t::regtype = 'smallint'::regtype then '1::smallint'
           when t::regtype = 'smallint[]'::regtype then '''{1}''::smallint[]'
           else format('null::%s', t::regtype) end, ',' order by ord) into v_args
    from unnest((select proargtypes::oid[] from pg_proc where oid = p)) with ordinality u(t, ord);
  v_result := tests.as_key('stranger', format('select %s(%s)', p::regproc, coalesce(v_args, '')));
  return v_result in ('not_allowed', 'rate_limited') or v_result like 'required:%' or v_result like 'invalid_%'
    or v_result = '{"ok": false, "error": "invite_invalid"}';
end $$;

select ok(tests.refuses_stranger(p.oid::regprocedure), p.proname || ' refuses users of another hospital')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
-- Event-trigger functions (Supabase's rls_auto_enable) can't be called, so they aren't API.
 where n.nspname = 'public' and p.prokind = 'f' and p.prorettype <> 'event_trigger'::regtype
   and p.proname not in ('invite_preview', 'create_hospital', 'my_memberships', 'my_rejoin_invites');
-- The caller's own rows only (plan 09b): a stranger gets none.
select is(tests.as_key('stranger', 'select count(*) from public.my_rejoin_invites()'), '0', 'my_rejoin_invites gives a stranger nothing');

-- Deactivated, closed, suspended
select tests.as_key('owner', format('select public.member_deactivate(%L)', tests.id('m_staff')));
select is(tests.as_key('staff', 'select count(*) from public.patients'), '0', 'a deactivated member sees no patients');
select is(tests.as_key('staff', 'select count(*) from public.hospital_members'), '0', 'a deactivated member sees no staff records');
select is(tests.as_key('staff', format('select public.check_in(%L)', tests.id('ap'))), 'not_allowed', 'a deactivated member can''t act');

update public.hospitals set status = 'suspended' where id = tests.id('a');
select ok(tests.as_key('owner', 'select count(*) from public.patients')::int = 1, 'suspended: members can still read');
select ok(tests.as_key('doctor', format('select public.session_queue(%L)', tests.id('s'))) like '{%', 'suspended: the queue still reads');
select is(tests.as_key('owner', format('select public.check_in(%L)', tests.id('ap'))), 'hospital_suspended', 'suspended: changes are refused');
select is(tests.as_key('owner', format($$select public.hospital_update(%L, '{"city":"Thane"}')$$, tests.id('a'))), 'hospital_suspended', 'suspended: settings are refused');
update public.hospitals set status = 'active' where id = tests.id('a');

-- Plan 26: closing is a request an owner makes; a developer closes the hospital.
select is(tests.as_key('owner', format($$select public.hospital_request_close(%L, 'Wrong')$$, tests.id('a'))), 'name_mismatch', 'a closure request needs the hospital name');
select is(tests.as_key('admin', format($$select public.hospital_request_close(%L, 'Asha Clinic')$$, tests.id('a'))), 'not_allowed', 'only owners request a closure');
select is(tests.as_key('owner', format($$select (public.hospital_request_close(%L, 'Asha Clinic')).status$$, tests.id('a'))), 'active', 'a request leaves the hospital open');
select ok((select close_requested_at is not null and close_requested_by = tests.id('owner') from public.hospitals where id = tests.id('a')), 'the request records who and when');
select is(tests.as_key('owner', format('select (public.hospital_withdraw_close(%L)).close_requested_at', tests.id('a'))), '(null)', 'an owner withdraws the request');
select throws_ok(format('select private.dev_close_hospital(%L)', tests.id('a')), 'P0001', 'no_close_request', 'a developer can only close a requested hospital');
select ok(not has_function_privilege('authenticated', 'private.dev_close_hospital(uuid)', 'execute'), 'app users can''t run the developer close');
select ok(not exists (select 1 from pg_proc where proname = 'hospital_close' and pronamespace = 'public'::regnamespace), 'the old direct close is gone');
select tests.as_key('owner', format($$select public.hospital_request_close(%L, 'Asha Clinic')$$, tests.id('a')));
select is((private.dev_close_hospital(tests.id('a'))).status::text, 'closed', 'a developer closes a requested hospital');
select is((select closed_by from public.hospitals where id = tests.id('a')), tests.id('owner'), 'closed_by is the owner who asked');
select is(tests.as_key('owner', 'select count(*) from public.hospitals'), '0', 'closed: members lose the hospital');
select is(tests.as_key('owner', 'select count(*) from public.patients'), '0', 'closed: members lose patients');
select is(tests.as_key('owner', format('select public.check_in(%L)', tests.id('ap'))), 'hospital_closed', 'closed: changes are refused');
select is((select count(*)::int from public.patients where hospital_id = tests.id('a')), 1, 'closed: rows are kept');
select * from finish();
rollback;
