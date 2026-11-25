begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();

create function tests.fill(p_prefix text, p_session text) returns void language plpgsql as $$
begin
  for n in 1..5 loop
    perform tests.patient(p_prefix || 'p' || n, p_prefix || ' Person ' || chr(96 + n) || chr(96 + n) || chr(96 + n), '97' || lpad(n::text, 8, '6'), 'female', 40);
    perform tests.book(p_prefix || n, p_session, p_prefix || 'p' || n);
  end loop;
  perform tests.do_as('staff', 'check_in', p_prefix || n) from generate_series(1, 4) n;
  perform tests.as_key('staff', format('select public.call_next(%L)', tests.id(p_session)));
end $$;

-- Waiting marked not seen
select tests.new_session('e', 'd1');
select tests.fill('a', 'e');
select is(tests.as_key('doctor', format($$select public.session_end(%L, 'bad')$$, tests.id('e'))), 'invalid_waiting_action', 'waiting action is checked');
-- Plan 25: not while a patient is with the doctor; they're checked out first.
select is(tests.as_key('doctor', format($$select public.session_end(%L, 'not_seen')$$, tests.id('e'))), 'consultation_active', 'no end with a patient inside');
select is(tests.status('a1'), 'in_consultation', 'and the visit is untouched');
select tests.do_as('doctor', 'mark_done', 'a1');
select is(tests.as_key('doctor', format($$select (public.session_end(%L, 'not_seen')).status$$, tests.id('e'))), 'ended', 'the session ends');
select is(tests.status('a2'), 'not_seen', 'waiting becomes not_seen');
select is(tests.status('a5'), 'no_show', 'booked becomes no_show');

-- Moved
select tests.new_session('m1', 'd1');
select tests.new_session('m2', 'd1');
select tests.fill('b', 'm1');
select tests.patient('np', 'Next Patient', '9733333333');
select tests.book('n1', 'm2', 'np');
select tests.do_as('staff', 'check_in', 'n1');
select tests.patient('pp', 'Priority Patient', '9733333334');
select tests.book('n2', 'm2', 'pp');
select tests.do_as('staff', 'check_in', 'n2');
select tests.as_key('staff', format($$select public.mark_priority(%L, 'emergency')$$, tests.id('n2')));
select tests.do_as('doctor', 'mark_done', 'b1');
-- Plan 34: only to the same doctor's session that day
select tests.new_session('mx', 'd2');
select tests.new_session('mt', 'd1', 1);
select is(tests.as_key('doctor', format($$select public.session_end(%L, 'move', %L)$$, tests.id('m1'), tests.id('mx'))), 'invalid_session', 'not to another doctor''s session');
select is(tests.as_key('doctor', format($$select public.session_end(%L, 'move', %L)$$, tests.id('m1'), tests.id('mt'))), 'invalid_session', 'not to another day');
select tests.as_key('doctor', format($$select public.session_end(%L, 'move', %L)$$, tests.id('m1'), tests.id('m2')));
select is(tests.status('b2'), 'rescheduled', 'the old appointment is rescheduled');
select is(tests.status('b5'), 'no_show', 'never arrived stays no_show');
select is((select count(*)::int from public.appointments where session_id = tests.id('m2') and moved_from_id is not null and status = 'checked_in'), 3, 'moved patients arrive checked in');
select is((select string_agg(case when priority_at is not null then 'p' when moved_from_id is not null then 'm' else 'n' end, '' order by priority_at is null, priority_at, queue_key)
             from public.appointments where session_id = tests.id('m2') and status = 'checked_in'), 'pmmmn', 'moved go ahead of everyone but priority');
select is((select array_agg(o.token order by a.queue_key) from public.appointments a join public.appointments o on o.id = a.moved_from_id where a.session_id = tests.id('m2')), array[2, 3, 4], 'in their original order');

-- A late arrival doesn't jump moved patients, even at gap 0
select tests.as_key('owner', format($$select public.hospital_update(%L, '{"late_arrival_gap": 0}')$$, tests.id('a')));
select tests.patient('lp', 'Late Patient', '9733333335');
select tests.book('l1', 'm2', 'lp');
update public.appointments set called_at = now() where id = tests.id('n1');
select tests.do_as('staff', 'undo_check_in', 'n1');
select tests.do_as('staff', 'check_in', 'n1');
select is((select string_agg(case when priority_at is not null then 'p' when moved_from_id is not null then 'm' else 'n' end, '' order by priority_at is null, priority_at, queue_key)
             from public.appointments where session_id = tests.id('m2') and status = 'checked_in'), 'pmmmn', 'a late arrival stays behind moved patients');

-- Cancel a day
select tests.new_session('c', 'd2', 1);
select tests.new_session('c2', 'd2', 2);
select tests.patient('cp', 'Cancel Me', '9733333336');
select tests.book('ca', 'c', 'cp');
-- Plan 34: only to the same doctor's session (another day is fine, as below)
select tests.new_session('cx', 'd1', 2);
select is(tests.as_key('doctor2', format($$select public.session_cancel_day(%L, 'Leave', %L)$$, tests.id('c'), tests.id('cx'))), 'invalid_session', 'not to another doctor''s session');
select is(tests.as_key('doctor2', format($$select public.session_cancel_day(%L, 'Leave', %L)->'patients'->0->>'token'$$, tests.id('c'), tests.id('c2'))), '1', 'cancelling a day returns the patients');
select is(tests.status('ca'), 'rescheduled', 'and moves the booking');
select is((select status::text from public.appointments where session_id = tests.id('c2')), 'booked', 'to the chosen session');
select is((select status::text from public.sessions where id = tests.id('c')), 'cancelled', 'the day is cancelled');

select tests.new_session('c3', 'd2', 3);
select tests.book('cb', 'c3', 'cp');
select tests.as_key('doctor2', format($$select public.session_cancel_day(%L, 'Leave')$$, tests.id('c3')));
select is(tests.status('cb'), 'cancelled', 'with no target bookings are cancelled');
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('c3'), tests.id('cp'))), 'session_closed', 'a cancelled session takes no bookings');

-- Midnight job
select tests.new_session('st', 'd2');
select tests.fill('s', 'st');
update public.sessions set session_date = session_date - 1 where id = tests.id('st');
select private.job_close_stale_sessions();
select is((select status::text from public.sessions where id = tests.id('st')), 'ended', 'close-stale-sessions ends the session');
select is(tests.status('s1'), 'completed', 'in consultation completed');
select is(tests.status('s2'), 'not_seen', 'waiting not_seen');
select is(tests.status('s5'), 'no_show', 'booked no_show');
select is((select reason from public.appointment_events where appointment_id = tests.id('s5') order by id desc limit 1), 'session not ended', 'with the reason');
select is((select actor_member_id from public.appointment_events where appointment_id = tests.id('s5') order by id desc limit 1), null, 'and no actor');
-- Plan 34: get_doctor_openings, each doctor's first open session with places left
create function tests.opening(p_as text, p_exclude text default null) returns text language sql as $$
  select tests.as_key(p_as, format(
    $q$select session_id::text from public.get_doctor_openings(%L, %L, %L, '00:00', %L) where doctor_id = %L$q$,
    tests.id('a'), private.hospital_today(tests.id('a')) + 8, private.hospital_today(tests.id('a')) + 9,
    case when p_exclude is null then null else tests.id(p_exclude) end, tests.id('d2')))
$$;
select tests.new_session('o1', 'd2', 8, 1::smallint);
select tests.new_session('o2', 'd2', 9);
select is(tests.opening('staff'), tests.id('o1')::text, 'openings: the first session');
select is(tests.opening('staff', 'o1'), tests.id('o2')::text, 'an excluded session is skipped, not the doctor');
select tests.patient('op', 'Opening Patient', '9733333337');
select tests.book('ob', 'o1', 'op');
select is(tests.opening('staff'), tests.id('o2')::text, 'a full session is not an opening');
select is(tests.opening('owner_b'), '(null)', 'another hospital sees no openings');
select * from finish();
rollback;
