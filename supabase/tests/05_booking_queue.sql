begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();

create function tests.many(p_prefix text, p_count int, p_session text, p_as text default 'staff') returns void language plpgsql as $$
begin
  for n in 1..p_count loop
    perform tests.patient(p_prefix || 'p' || n, p_prefix || ' Person ' || chr(96 + n) || chr(96 + n) || chr(96 + n), '98' || lpad(n::text, 8, '7'), 'male', 40, p_as);
    perform tests.book(p_prefix || n, p_session, p_prefix || 'p' || n, p_as);
  end loop;
end $$;
create function tests.check_in(p_key text) returns text language sql as $$ select tests.do_as('staff', 'check_in', p_key) $$;
create function tests.token(p_key text) returns int language sql stable as $$ select token from public.appointments where id = tests.id(p_key) $$;

-- Limit counts active bookings; tokens never reused
select tests.new_session('lim', 'd1', 0, 2::smallint);
select tests.many('l', 2, 'lim');
select tests.patient('lx', 'Late Comer', '9811112222');
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('lim'), tests.id('lx'))), 'session_full', 'a full session refuses');
select tests.as_key('staff', format($$select public.cancel_appointment(%L, 'patient_request')$$, tests.id('l1')));
select tests.book('l3', 'lim', 'lx');
select is(tests.token('l3'), 3, 'a cancellation frees a place, token 3');

-- Idempotency and duplicates
select tests.new_session('s1', 'd1');
select tests.patient('p', 'Geeta Joshi', '9811113333');
select is(tests.as_key('staff', format($$select (public.book_appointment(%1$L, %2$L, '00000000-0000-4000-8000-0000000000aa')).id = (public.book_appointment(%1$L, %2$L, '00000000-0000-4000-8000-0000000000aa')).id$$, tests.id('s1'), tests.id('p'))), 'true', 'same client_request_id returns one booking');
select is((select count(*)::int from public.appointments where session_id = tests.id('s1')), 1, 'one row');
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('s1'), tests.id('p'))), 'duplicate_booking', 'same patient twice is refused');

-- Window and tenant
select tests.new_session('far', 'd1', 30);
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('far'), tests.id('p'))), 'outside_booking_window', 'beyond the window is refused');
select tests.new_session('past', 'd1', -1);
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('past'), tests.id('p'))), 'outside_booking_window', 'the past is refused');
select tests.new_session('sb', 'd_b');
select is(tests.as_key('owner_b', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('sb'), tests.id('p'))), 'not_allowed', 'a patient of another hospital can''t be booked');

-- Walk-in
select tests.new_session('w', 'd1');
select tests.patient('pw', 'Walk In', '9811114444');
select is(tests.as_key('staff', format('select (public.book_appointment(%L, %L, gen_random_uuid(), null, null, true)).status', tests.id('w'), tests.id('pw'))), 'checked_in', 'a walk-in books and checks in at once');
select is((select string_agg(action, ',' order by e.id) from public.appointment_events e join public.appointments a on a.id = e.appointment_id where a.session_id = tests.id('w')), 'book,check_in', 'both steps are logged');
select tests.new_session('tom', 'd1', 1);
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid(), null, null, true)', tests.id('tom'), tests.id('pw'))), 'not_today', 'no walk-in into a future day');
select is((select count(*)::int from public.appointments where session_id = tests.id('tom')), 0, 'and nothing is left behind');

-- Queue order: tokens 1-5, priority on 4
select tests.new_session('q', 'd1');
select tests.many('q', 5, 'q');
select tests.check_in('q' || n) from generate_series(1, 5) n;
select is(tests.queue('q'), '1,2,3,4,5', 'token order');
select tests.as_key('staff', format($$select public.mark_priority(%L, 'emergency')$$, tests.id('q4')));
select is(tests.queue('q'), '4,1,2,3,5', 'priority goes next');
-- Plan 22 Part 3: Undo priority puts the patient back in token order.
select tests.as_key('staff', format($$select public.mark_priority(%L, 'elderly')$$, tests.id('q3')));
select ok(left(tests.queue('q'), 3) in ('4,3', '3,4'), 'both priority patients go first');
select tests.as_key('staff', format('select public.clear_priority(%L)', tests.id('q3')));
select is(tests.queue('q'), '4,1,2,3,5', 'undo priority puts them back in token order');
select is((select count(*)::int from public.appointment_events where appointment_id = tests.id('q3') and action = 'clear_priority'), 1, 'undo priority is logged');
select is(tests.as_key('staff', format('select public.clear_priority(%L)', tests.id('q3'))), 'status_changed', 'undo priority without a priority is refused');
select is(tests.as_key('display', format('select public.clear_priority(%L)', tests.id('q4'))), 'not_allowed', 'display can''t undo priority');
select is(tests.as_key('doctor', format('select (public.call_next(%L)).token', tests.id('q'))), '4', 'priority is called next');
select is((select status::text from public.sessions where id = tests.id('q')), 'live', 'call_next starts a scheduled session');
select is(tests.as_key('doctor', format('select public.call_next(%L)', tests.id('q'))), 'consultation_active', 'one patient in consultation per session');
select is(tests.as_key('staff', format('select public.session_queue(%L)->%L->>%L', tests.id('q'), 'summary', 'now_serving')), '4', 'now serving');
select tests.do_as('doctor', 'mark_done', 'q4');
select is(tests.do_as('doctor2', 'mark_done', 'q1'), 'not_allowed', 'another doctor can''t close visits');
select is(tests.as_key('doctor2', format('select public.call_next(%L)', tests.id('q'))), 'not_allowed', 'another doctor can''t call');

-- Late with gap 2: token 3's turn is passed once token 4 has been called.
select tests.close_session('q');
select tests.new_session('ex', 'd1');
select tests.many('ex', 8, 'ex');
select tests.check_in('ex' || n) from generate_series(1, 2) n;
select tests.check_in('ex' || n) from generate_series(4, 8) n;
select tests.as_key('staff', format('select public.call_next(%L)', tests.id('ex')));
select tests.do_as('staff', 'mark_done', 'ex1');
select tests.as_key('staff', format('select public.call_next(%L)', tests.id('ex')));
select tests.do_as('staff', 'mark_done', 'ex2');
select is(tests.as_key('staff', format('select (public.call_next(%L)).token', tests.id('ex'))), '4', 'token 4 is called while 3 is away');
select tests.do_as('staff', 'mark_done', 'ex4');
select is(tests.check_in('ex3'), 'checked_in', 'token 3 arrives');
select is((select queue_key from public.appointments where id = tests.id('ex3')), 6.5, 'keys never tie: halfway');
select is(tests.queue('ex'), '5,6,3,7,8', 'late token 3 goes after the next two waiting');
select ok((select is_late from public.appointments where id = tests.id('ex3')), 'and is marked late');
select tests.as_key('staff', format($$select public.mark_priority(%L, 'elderly')$$, tests.id('ex8')));
select is(tests.queue('ex'), '8,5,6,3,7', 'priority goes ahead of the late arrival');

-- An arrival whose token hasn't been passed keeps its place.
select tests.new_session('ot', 'd2');
select tests.many('ot', 3, 'ot');
select tests.check_in('ot1');
select tests.check_in('ot3');
select tests.as_key('staff', format('select public.call_next(%L)', tests.id('ot')));
select is(tests.check_in('ot2'), 'checked_in', 'token 2 arrives while token 1 is in the room');
select is(tests.queue('ot'), '2,3', 'on time keeps token order');
select ok(not (select is_late from public.appointments where id = tests.id('ot2')), 'and isn''t late');

-- Not here, return, undo
select tests.as_key('doctor', format('select public.call_next(%L)', tests.id('ex')));
select is(tests.do_as('doctor', 'mark_not_here', 'ex8'), 'skipped', 'not here skips');
select is(tests.do_as('staff', 'return_to_queue', 'ex8'), 'checked_in', 'return to queue');
select ok((select is_late from public.appointments where id = tests.id('ex8')), 'placed like a late arrival');
select is(tests.do_as('staff', 'undo_check_in', 'ex3'), 'booked', 'undo check-in');
select is((select queue_key is null and not is_late and priority_at is null from public.appointments where id = tests.id('ex3')), true, 'undo removes the place');
select is(tests.do_as('staff', 'check_in', 'ex8'), 'status_changed', 'stale phones get status_changed');

-- Gap of 0 and doctor override
select tests.close_session('ot');
select tests.new_session('g0', 'd2');
select tests.as_key('owner', format($$select public.doctor_update(%L, '{"late_arrival_gap": 0}')$$, tests.id('d2')));
select tests.many('g', 4, 'g0');
select tests.check_in('g' || n) from generate_series(2, 4) n;
select tests.as_key('staff', format('select public.call_next(%L)', tests.id('g0')));
select is(tests.check_in('g1'), 'checked_in', 'gap 0 arrival');
select is(tests.queue('g0'), '1,3,4', 'gap 0 means next');

-- Pause
select tests.close_session('g0');
select tests.new_session('pa', 'd2');
select tests.as_key('staff', format('select public.session_start(%L)', tests.id('pa')));
select tests.as_key('staff', format('select public.session_pause(%L)', tests.id('pa')));
select is(tests.as_key('staff', format('select public.call_next(%L)', tests.id('pa'))), 'session_paused', 'call_next on a paused session is refused');
select is(tests.as_key('staff', format('select (public.session_resume(%L)).status', tests.id('pa'))), 'live', 'resume');
select is(tests.as_key('staff', format('select public.call_next(%L)', tests.id('pa'))), '(null)', 'nobody waiting returns nothing');
select ok((select paused_at is null from public.sessions where id = tests.id('pa')), 'resume clears paused_at');
select tests.as_key('staff', format('select public.session_pause(%L)', tests.id('pa')));
select ok((select paused_at between now() - interval '1 minute' and now() from public.sessions where id = tests.id('pa')), 'pause records paused_at');

-- Plan 25: a doctor runs one session at a time; no pause with a patient inside.
select tests.new_session('busy', 'd2');
select is(tests.as_key('doctor2', format('select public.session_start(%L)', tests.id('busy'))), 'doctor_busy', 'a paused session keeps the doctor busy');
select is(tests.as_key('doctor2', format('select public.call_next(%L)', tests.id('busy'))), 'doctor_busy', 'call next can''t start it either');
select is((select status::text from public.sessions where id = tests.id('busy')), 'scheduled', 'and it stays scheduled');
select tests.close_session('pa');
select tests.new_session('pc', 'd2');
select tests.many('pc', 2, 'pc', 'owner');
select tests.check_in('pc1');
select tests.as_key('doctor2', format('select public.call_next(%L)', tests.id('pc')));
select is(tests.as_key('doctor2', format('select public.session_start(%L)', tests.id('busy'))), 'doctor_busy', 'a live session keeps the doctor busy');
select is(tests.as_key('doctor2', format('select public.session_pause(%L)', tests.id('pc'))), 'consultation_active', 'no pause with a patient inside');
select tests.do_as('doctor2', 'mark_done', 'pc1');
select is(tests.as_key('doctor2', format('select (public.session_pause(%L)).status', tests.id('pc'))), 'paused', 'after checkout the session pauses');
select tests.close_session('pc');
select is(tests.as_key('doctor2', format('select (public.session_start(%L)).status', tests.id('busy'))), 'live', 'once the other session ends, the next one starts');
select tests.close_session('busy');

-- Plan 18: owners and admins run the queue; Call Next can finish the current visit.
select tests.close_session('ex');
select tests.new_session('oq', 'd1');
select tests.many('oq', 3, 'oq', 'owner');
select tests.check_in('oq' || n) from generate_series(1, 3) n;
select is(tests.as_key('owner', format('select (public.session_start(%L)).status', tests.id('oq'))), 'live', 'an owner starts a session');
select is(tests.as_key('admin', format('select (public.session_pause(%L)).status', tests.id('oq'))), 'paused', 'an admin pauses it');
select is(tests.as_key('owner', format('select (public.session_resume(%L)).status', tests.id('oq'))), 'live', 'an owner resumes it');
select is(tests.as_key('owner', format('select (public.call_next(%L)).token', tests.id('oq'))), '1', 'an owner calls next');
select is(tests.as_key('admin', format('select public.call_next(%L)', tests.id('oq'))), 'consultation_active', 'without finishing, one patient at a time');
select is(tests.as_key('admin', format('select (public.call_next(%L, true)).token', tests.id('oq'))), '2', 'finish and call: token 2 is called');
select is(tests.status('oq1'), 'completed', 'and token 1 is done');
select is((select string_agg(e.action, ',' order by e.id) from public.appointment_events e where e.appointment_id = tests.id('oq1')), 'book,check_in,call_next,done', 'the finished visit is logged as done');
select is(tests.do_as('owner', 'mark_done', 'oq2'), 'completed', 'an owner closes a visit');
select is(tests.do_as('admin', 'mark_not_here', 'oq3'), 'skipped', 'an admin marks not here');
select tests.do_as('staff', 'return_to_queue', 'oq3');
select tests.as_key('staff', format('select public.call_next(%L)', tests.id('oq')));
select is(tests.as_key('staff', format('select public.call_next(%L, true)', tests.id('oq'))), '(null)', 'finish with nobody waiting returns nothing');
select is(tests.status('oq3'), 'completed', 'but still finishes the visit');
select is(tests.as_key('doctor2', format('select public.call_next(%L, true)', tests.id('oq'))), 'not_allowed', 'another doctor still can''t call');
select is(tests.as_key('display', format('select public.session_pause(%L)', tests.id('oq'))), 'not_allowed', 'display can''t run a queue');
select is(tests.as_key('owner_b', format('select public.session_pause(%L)', tests.id('oq'))), 'not_allowed', 'another hospital can''t either');
select is(tests.as_key('admin', format($$select (public.session_end(%L, 'not_seen')).status$$, tests.id('oq'))), 'ended', 'an admin ends the session');

-- Plan 20: priority reasons. Pregnancy or Infant exists; Other needs a note.
select tests.new_session('pr', 'd2');
select tests.many('pr', 3, 'pr', 'owner');
select tests.check_in('pr' || n) from generate_series(1, 3) n;
select is(tests.as_key('staff', format($$select (public.mark_priority(%L, 'pregnancy')).priority_reason$$, tests.id('pr1'))), 'pregnancy', 'pregnancy is a priority reason');
select is(tests.as_key('staff', format($$select public.mark_priority(%L, 'other')$$, tests.id('pr2'))), 'required:priority_note', 'other without a note is refused');
select is(tests.as_key('staff', format($$select public.mark_priority(%L, 'other', '  ')$$, tests.id('pr2'))), 'required:priority_note', 'a blank note counts as none');
select is(tests.as_key('staff', format($$select (public.mark_priority(%L, 'other', 'Post-surgery check')).priority_note$$, tests.id('pr2'))), 'Post-surgery check', 'other with a note is kept');
select is(tests.as_key('staff', format($$select (public.mark_priority(%L, 'elderly')).priority_note$$, tests.id('pr3'))), '(null)', 'the other reasons keep the note optional');

-- Reschedule
select tests.new_session('r1', 'd1');
select tests.new_session('r2', 'd1', 1);
select tests.patient('rp', 'Rekha Shah', '9811115555');
select tests.book('ra', 'r1', 'rp');
select tests.check_in('ra');
-- Plan 22: a checked-in booking can be rescheduled; it leaves today's queue.
select tests.put('ra2', tests.as_key('staff', format('select (public.reschedule_appointment(%L, %L, gen_random_uuid())).id', tests.id('ra'), tests.id('r2')))::uuid);
select is(tests.status('ra2'), 'booked', 'a checked-in booking can be rescheduled; the new one is booked');
select is((select count(*)::int from public.appointments where session_id = tests.id('r1') and status = 'checked_in'), 0, 'and the patient leaves today''s queue');
select is(tests.status('ra'), 'rescheduled', 'the old booking is rescheduled');
select is((select rescheduled_to_id from public.appointments where id = tests.id('ra')), tests.id('ra2'), 'and linked to the new one');

-- Follow-up, reads, summary
select tests.new_session('f', 'd1', 1);
select is(tests.as_key('staff', format('select (public.book_appointment(%L, %L, gen_random_uuid(), null, %L)).follow_up_of_id', tests.id('f'), tests.id('qp1'), tests.id('q1'))), tests.id('q1')::text, 'a follow-up links to the visit');
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid(), null, %L)', tests.id('f'), tests.id('qp2'), tests.id('q1'))), 'invalid_follow_up', 'a follow-up must be the same patient''s');
select is(tests.as_key('staff', format('select public.session_queue(%L)->%L->0->>%L', tests.id('q'), 'queue', 'position')), '1', 'the board comes in order');
select is(tests.as_key('staff', format('select public.session_queue(%L)->%L->1->>%L', tests.id('q'), 'queue', 'patients_ahead')), '1', 'with patients ahead');
select is(tests.as_key('owner_b', format('select public.session_queue(%L)', tests.id('q'))), 'not_allowed', 'another hospital is refused');
select is(tests.as_key('owner', format('select jsonb_array_length(public.today_summary(%L))', tests.id('a'))), (select count(*)::text from public.sessions where hospital_id = tests.id('a') and session_date = private.hospital_today(tests.id('a'))), 'today_summary returns every session of the day');

-- Notes
select is(tests.as_key('doctor', format($$select (public.note_save(%L, 'First')).body$$, tests.id('q1'))), 'First', 'the doctor saves a note');
select tests.as_key('doctor', format($$select public.note_save(%L, 'Second')$$, tests.id('q1')));
select is((select count(*)::int from public.audit_log where table_name = 'consultation_notes' and row_id = tests.id('q1')), 2, 'every note edit is in audit_log');
select ok((select changes ? 'body' from public.audit_log where table_name = 'consultation_notes' and row_id = tests.id('q1') and action = 'update'), 'the old text is kept');
select is(tests.as_key('staff', format($$select public.note_save(%L, 'x')$$, tests.id('q1'))), 'not_allowed', 'staff can''t write notes');
select is(tests.as_key('doctor2', format($$select public.note_save(%L, 'x')$$, tests.id('q1'))), 'not_allowed', 'another doctor can''t');

-- Rate limit
select tests.new_session('rl', 'd2');
select tests.patient('rlp', 'Rate Limit', '9811116666');
insert into private.rate_limits select tests.id('admin'), 'book_appointment', private.window_start('1 minute'), 60, now() + interval '1 minute';
select is(tests.as_key('admin', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('rl'), tests.id('rlp'))), 'rate_limited', 'the 61st booking in a minute is refused');

-- History only grows
select ok((select count(*) from public.appointment_events) >= (select count(*) from public.appointments), 'every appointment has history');
-- Plan 16: booking codes
select ok((select booking_code from public.appointments where session_id = tests.id('s1') limit 1) ~ '^[0-9A-HJKMNP-TV-Z]{6}$', 'a booking gets a 6-character code');
select is(tests.as_key('staff', format($$select (public.book_appointment(%1$L, %2$L, '00000000-0000-4000-8000-0000000000aa')).booking_code$$, tests.id('s1'), tests.id('p'))),
          (select booking_code from public.appointments where client_request_id = '00000000-0000-4000-8000-0000000000aa'), 'a retry returns the same code');
select is((select count(distinct booking_code) from public.appointments where hospital_id = tests.id('a')),
          (select count(*) from public.appointments where hospital_id = tests.id('a')), 'codes are unique in the hospital');

-- Plan 16: Done bookings count toward the token limit
select tests.new_session('done_lim', 'd1', 0, 2::smallint);
select tests.many('dl', 2, 'done_lim');
update public.appointments set status = 'completed' where id = tests.id('dl1');
select tests.patient('dlx', 'After Done', '9811114444');
select is(tests.as_key('staff', format('select public.book_appointment(%L, %L, gen_random_uuid())', tests.id('done_lim'), tests.id('dlx'))), 'session_full', 'a Done booking still holds its place');

-- Plan 16: consultation fee
select is(tests.as_key('owner', format($$select (public.doctor_update(%L, '{"consultation_fee": "500"}')).consultation_fee$$, tests.id('d1'))), '500', 'owners set a fee');
select is(tests.as_key('owner', format($$select (public.doctor_update(%L, '{"consultation_fee": "५००"}')).consultation_fee$$, tests.id('d1'))), '500', 'Devanagari digits are converted');
select is(tests.as_key('owner', format($$select coalesce((public.doctor_update(%L, '{"consultation_fee": ""}')).consultation_fee::text, 'none')$$, tests.id('d1'))), 'none', 'blank clears the fee');
select is(tests.as_key('owner', format($$select public.doctor_update(%L, '{"consultation_fee": "abc"}')$$, tests.id('d1'))), 'invalid_fee', 'letters are refused');
select is(tests.as_key('owner', format($$select public.doctor_update(%L, '{"consultation_fee": "200000"}')$$, tests.id('d1'))), 'invalid_fee', 'over 100000 is refused');

-- Plan 24: a fee per visit
update public.doctors set consultation_fee = 400 where id = tests.id('d1');
select tests.new_session('fee', 'd1');
select tests.new_session('fee2', 'd1', 1);
select tests.many('fv', 2, 'fee', 'owner');
select is((select fee from public.appointments where id = tests.id('fv1')), 400, 'a new booking starts at the doctor''s fee');
select is(tests.as_key('staff', format('select (public.set_fee(%L, 0)).fee', tests.id('fv1'))), '0', 'staff set a visit''s fee');
select is((select fee from public.appointments where id = tests.id('fv2')), 400, 'other visits keep the doctor''s fee');
-- Every role changes a visit's fee from New Booking, Booking and Checkout (fix, 15 Nov).
select is(tests.as_key('owner', format('select (public.set_fee(%L, 300)).fee', tests.id('fv2'))), '300', 'an owner sets a visit''s fee');
select is(tests.as_key('admin', format('select (public.set_fee(%L, 250)).fee', tests.id('fv2'))), '250', 'an admin sets a visit''s fee');
select is(tests.as_key('doctor', format('select (public.set_fee(%L, 350)).fee', tests.id('fv2'))), '350', 'a doctor sets a visit''s fee');
select is((select count(*)::int from public.appointment_events where appointment_id = tests.id('fv1') and action = 'set_fee'), 1, 'a fee change is logged');
select is(tests.as_key('staff', format('select public.set_fee(%L, 200000)', tests.id('fv2'))), 'invalid_fee', 'over 100000 is refused');
select is(tests.as_key('staff', format('select coalesce((public.set_fee(%L, null)).fee::text, %L)', tests.id('fv2'), 'none')), 'none', 'null clears the fee');
select is(tests.as_key('display', format('select public.set_fee(%L, 100)', tests.id('fv1'))), 'not_allowed', 'display can''t set a fee');
select tests.put('fv1b', tests.as_key('owner', format('select (public.reschedule_appointment(%L, %L, gen_random_uuid())).id', tests.id('fv1'), tests.id('fee2')))::uuid);
select is((select fee from public.appointments where id = tests.id('fv1b')), 0, 'rescheduling keeps the visit''s fee');
select is(tests.as_key('staff', format('select public.set_fee(%L, 100)', tests.id('fv1'))), 'status_changed', 'a rescheduled booking''s fee can''t change');

select * from finish();
rollback;
