begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();

create function tests.block(p_key text, p_days text, p_start text, p_end text, p_as text default 'admin', p_block uuid default null, p_limit int default null) returns text language sql as $$
  select tests.as_key(p_as, format($q$select (public.block_save(%L, %L::smallint[], %L::time, %L::time, %L, %s::smallint, %L)).id$q$,
    tests.id('d1'), p_days, p_start, p_end,
    case when p_start::time < '12:00' then 'morning' when p_start::time < '17:00' then 'afternoon' else 'evening' end,
    coalesce(p_limit::text, 'null'), p_block))
$$;
create function tests.sessions_count(p_status text default 'scheduled') returns int language sql stable as
  $$ select count(*)::int from public.sessions where doctor_id = tests.id('d1') and status::text = p_status $$;

select tests.put('b1', tests.block('x', '{1,2,3,4,5,6,7}', '09:00', '13:00')::uuid);
select is(tests.sessions_count(), 15, 'daily block fills today plus the 14-day window');
select is((select max(session_date) from public.sessions where doctor_id = tests.id('d1')), private.hospital_today(tests.id('a')) + 14, 'generation stops at the booking window');
select is(tests.block('x', '{}', '09:00', '13:00'), 'invalid_weekdays', 'weekdays are required');
select is(tests.block('x', '{8}', '09:00', '13:00'), 'invalid_weekdays', 'weekdays are 1 to 7');
select is(tests.block('x', '{1}', '13:00', '09:00'), 'invalid_times', 'a session can''t cross midnight');
select is(tests.block('x', '{1}', '09:00', '13:00', 'staff'), 'not_allowed', 'staff can''t edit schedules');
select ok(tests.block('x', '{1}', '14:00', '15:00', 'doctor') ~ '^[0-9a-f-]{36}$', 'the doctor edits their own schedule');
select is(tests.block('x', '{1}', '16:00', '17:00', 'doctor2'), 'not_allowed', 'another doctor can''t');

-- Change one day, then the block must leave it alone
select tests.put('s_day', (select id from public.sessions where block_id = tests.id('b1') and session_date = private.hospital_today(tests.id('a')) + 2));
select is(tests.as_key('admin', format($$select (public.session_change_day(%L, '10:00', '12:00', 5::smallint)).start_time$$, tests.id('s_day'))), '10:00:00', 'one date can change');

-- A booked session survives a block change; empty ones follow it.
select tests.put('s_booked', (select id from public.sessions where block_id = tests.id('b1') and session_date = private.hospital_today(tests.id('a')) + 1));
select tests.patient('p', 'Mohan Das');
select tests.book('ap', 's_booked', 'p');
select tests.block('x', '{1,2,3,4,5,6,7}', '08:00', '12:00', 'admin', tests.id('b1'));
select is((select start_time from public.sessions where id = tests.id('s_booked')), '09:00'::time, 'the booked session keeps its time');
select is((select status::text from public.sessions where id = tests.id('s_booked')), 'scheduled', 'the booked session stays scheduled');
select is((select start_time from public.sessions where id = tests.id('s_day')), '10:00'::time, 'the changed day keeps its time');
select is((select count(*)::int from public.sessions where block_id = tests.id('b1') and session_date = private.hospital_today(tests.id('a')) + 3 and status = 'scheduled' and start_time = '08:00'), 1, 'empty dates follow the block');
select is((select count(*)::int from public.sessions where block_id = tests.id('b1') and session_date = private.hospital_today(tests.id('a')) + 1 and status = 'scheduled'), 1, 'no second session on the booked date');

-- Archive
select is(tests.as_key('admin', format('select (public.block_archive(%L)).is_active', tests.id('b1'))), 'false', 'a block archives');
select is((select status::text from public.sessions where id = tests.id('s_booked')), 'scheduled', 'archiving leaves booked sessions alone');
select is((select count(*)::int from public.sessions where block_id = tests.id('b1') and status = 'scheduled'), 1, 'archiving cancels the empty future sessions');
select ok((select count(*) from public.sessions where block_id = tests.id('b1')) > 1, 'cancelled sessions are kept, not removed');

-- A deliberately cancelled day stays cancelled; a window change generates more.
select tests.put('b2', tests.block('x', '{1,2,3,4,5,6,7}', '18:00', '20:00')::uuid);
select tests.put('s_off', (select id from public.sessions where block_id = tests.id('b2') and session_date = private.hospital_today(tests.id('a')) + 4));
select tests.as_key('admin', format($$select public.session_cancel_day(%L, 'Holiday')$$, tests.id('s_off')));
select tests.block('x', '{1,2,3,4,5,6,7}', '18:00', '21:00', 'admin', tests.id('b2'));
select is((select status::text from public.sessions where id = tests.id('s_off')), 'cancelled', 'a cancelled day stays cancelled when the block changes');
select tests.as_key('admin', format($$select public.hospital_update(%L, '{"booking_window_days": 20}')$$, tests.id('a')));
select is((select max(session_date) from public.sessions where block_id = tests.id('b2')), private.hospital_today(tests.id('a')) + 20, 'a longer window generates more sessions');

-- A weekday change that brings days back
select tests.put('b3', tests.as_key('admin', format($q$select (public.block_save(%L, '{1,2,3,4,5,6,7}'::smallint[], '06:00'::time, '07:00'::time, 'morning')).id$q$, tests.id('d2')))::uuid);
select tests.as_key('admin', format('select public.block_archive(%L)', tests.id('b3')));
select is((select count(*)::int from public.sessions where block_id = tests.id('b3') and status = 'cancelled' and auto_cancelled), 21, 'auto-cancelled sessions are marked');
select tests.put('b4', tests.as_key('admin', format($q$select (public.block_save(%L, '{1,2,3,4,5,6,7}'::smallint[], '06:00'::time, '07:00'::time, 'morning')).id$q$, tests.id('d2')))::uuid);
select is((select count(*)::int from public.sessions where block_id = tests.id('b4') and status = 'scheduled'), 21, 'adding a deleted part back brings its dates back');
select is((select count(*)::int from public.sessions where block_id = tests.id('b3')), 0, 'the revived dates move to the new block');

-- Fixed parts and doctor details (plan 10)
select is(tests.as_key('admin', format($q$select public.block_save(%L, '{1}'::smallint[], '09:00'::time, '10:00'::time, 'night')$q$, tests.id('d1'))), 'invalid_part', 'only morning, afternoon or evening');
select is(tests.as_key('admin', format($q$select public.block_save(%L, '{1}'::smallint[], '09:00'::time, '10:00'::time)$q$, tests.id('d1'))), 'invalid_part', 'the part is required');
select is(tests.block('x', '{2}', '18:30', '19:30'), 'part_exists', 'one evening block per doctor');
select is(tests.as_key('admin', format($q$select (public.doctor_update(%L, '{"chamber": " 104 "}')).chamber$q$, tests.id('d1'))), '104', 'the chamber saves, trimmed');
select is(tests.as_key('admin', format($q$select coalesce((public.doctor_update(%L, '{"chamber": ""}')).chamber, 'none')$q$, tests.id('d1'))), 'none', 'an empty chamber clears it');
select is(tests.as_key('admin', format($q$select public.doctor_update(%L, jsonb_build_object('chamber', repeat('x', 41)))$q$, tests.id('d1'))), 'too_long:chamber', 'the chamber has a length limit');
select tests.as_key('admin', format($q$select public.doctor_update(%L, '{"full_name": "Dr. Renamed"}')$q$, tests.id('d1')));
select is((select m.full_name from public.hospital_members m join public.doctors d on d.member_id = m.id where d.id = tests.id('d1')), 'Dr. Renamed', 'a doctor''s new name renames their staff record');
select is(tests.as_key('doctor', format($q$select (public.doctor_update(%L, '{"chamber": "7"}')).chamber$q$, tests.id('d1'))), '7', 'the doctor edits their own details');

-- Jobs
insert into private.rate_limits values (tests.id('owner'), 'old', '2020-01-01', 1, '2020-01-01');
select private.job_rate_limit_cleanup();
select is((select count(*)::int from private.rate_limits where action = 'old'), 0, 'expired counters are removed');
select lives_ok('select private.job_generate_sessions()', 'generate-sessions runs');
select is((select count(*)::int from cron.job where jobname in ('generate-sessions', 'close-stale-sessions', 'rate-limit-cleanup')), 3, 'three jobs are scheduled');
select * from finish();
rollback;
