begin;
\i supabase/tests/_helpers.psql
select no_plan();
select tests.setup();

-- Plan 31: cash payments.
update public.doctors set consultation_fee = 500 where id = tests.id('d1');
select tests.new_session('pay', 'd1');
select tests.new_session('pay2', 'd1', 1);
create function tests.pay_booking(p_key text) returns void language plpgsql as $$
begin
  perform tests.patient(p_key || 'p', 'Pay Person ' || p_key, '97' || lpad((abs(hashtext(p_key)) % 100000000)::text, 8, '1'), 'female', 30);
  perform tests.book(p_key, 'pay', p_key || 'p');
end $$;
create function tests.pay(p_as text, p_key text, p_amount int, p_method text default 'cash', p_request uuid default gen_random_uuid())
returns text language sql as $$
  select tests.as_key(p_as, format('select (public.record_payment(%L, %s, %L, null, %L)).status', tests.id(p_key), p_amount, p_method, p_request))
$$;
create function tests.payment_id(p_key text) returns uuid language sql stable as $$
  select id from public.payments where appointment_id = tests.id(p_key) order by status = 'recorded' desc, recorded_at desc limit 1
$$;
create function tests.void(p_as text, p_key text, p_reason text, p_note text default null) returns text language sql as $$
  select tests.as_key(p_as, format('select (public.void_payment(%L, %L, %L)).status', tests.payment_id(p_key), p_reason, p_note))
$$;

select tests.pay_booking('b1');
select tests.pay_booking('b2');
select tests.pay_booking('b3');
select tests.pay_booking('b4');
select tests.pay_booking('b5');
select tests.pay_booking('b6');

-- Recording
select is(tests.pay('staff', 'b1', 500, 'cash', '00000000-0000-4000-8000-0000000000c1'), 'recorded', 'staff record a cash payment');
select is(tests.pay('staff', 'b1', 500, 'cash', '00000000-0000-4000-8000-0000000000c1'), 'recorded', 'a retry of the same request returns it');
select is((select count(*)::int from public.payments where appointment_id = tests.id('b1')), 1, 'the retry adds no row');
select is(tests.pay('staff', 'b1', 500), 'already_paid', 'a second payment is refused');
select is(tests.pay('staff', 'b2', 400), 'amount_mismatch', 'the amount must equal the fee');
select is(tests.pay('staff', 'b2', 500, 'upi'), 'invalid_method', 'only cash for now');
select is(tests.pay('doctor', 'b3', 500), 'recorded', 'a doctor records a payment');
select is(tests.pay('owner', 'b6', 500), 'recorded', 'an owner records a payment');
select is(tests.pay('display', 'b2', 500), 'not_allowed', 'display can''t record');
select is(tests.pay('owner_b', 'b2', 500), 'not_allowed', 'another hospital can''t record');
select is((select count(*)::int from public.appointment_events where appointment_id = tests.id('b1') and action = 'payment_recorded'), 1, 'a payment is logged');

-- Reading
select is(tests.as_key('staff', format('select count(*) from public.payments where appointment_id = %L', tests.id('b1'))), '1', 'members read payments');
select is(tests.as_key('display', 'select count(*) from public.payments'), '0', 'display reads no payments');
select is(tests.as_key('owner_b', 'select count(*) from public.payments'), '0', 'another hospital reads no payments');
select is(tests.as_key('staff', $$insert into public.payments (hospital_id, appointment_id, amount, method, recorded_by, client_request_id) values (gen_random_uuid(), gen_random_uuid(), 1, 'cash', gen_random_uuid(), gen_random_uuid())$$) like '%permission denied%', true, 'no direct inserts');

-- Fees and payments
select is(tests.as_key('staff', format('select public.set_fee(%L, 300)', tests.id('b1'))), 'fee_paid', 'a paid fee can''t change');
select tests.as_key('staff', format('select public.set_fee(%L, null)', tests.id('b2')));
select is(tests.pay('staff', 'b2', 500), 'no_fee', 'no fee, nothing to pay');

-- Undo
select is(tests.void('staff', 'b1', 'other'), 'note_required', 'Other needs a note');
select is(tests.void('staff', 'b1', 'lost'), 'invalid_reason', 'reasons are a fixed list');
select is(tests.void('staff', 'b3', 'mistake'), 'not_allowed', 'staff can''t undo someone else''s payment');
select is(tests.void('staff', 'b1', 'mistake'), 'voided', 'staff undo their own payment the same day');
select is(tests.void('staff', 'b1', 'mistake'), 'status_changed', 'a voided payment can''t be voided again');
select is((select count(*)::int from public.payments where appointment_id = tests.id('b1')), 1, 'the voided payment is kept');
select is(tests.pay('staff', 'b1', 500), 'recorded', 'after undo the fee can be paid again');
update public.payments set recorded_at = now() - interval '2 days' where id = tests.payment_id('b1');
select is(tests.void('staff', 'b1', 'refunded'), 'not_allowed', 'staff can''t undo an older payment');
select is(tests.void('admin', 'b1', 'other', 'Patient paid twice'), 'voided', 'an admin undoes any payment');
select is(tests.void('owner', 'b3', 'mistake'), 'voided', 'an owner undoes any payment');
select is((select count(*)::int from public.appointment_events where appointment_id = tests.id('b1') and action = 'payment_voided'), 2, 'undo is logged');
select is(tests.as_key('staff', format('select (public.set_fee(%L, 450)).fee', tests.id('b3'))), '450', 'after undo the fee can change');

-- Fees on bookings that never became a visit
select tests.as_key('staff', format($$select public.cancel_appointment(%L, 'patient_request')$$, tests.id('b4')));
select is(tests.as_key('staff', format('select (public.set_fee(%L, 200)).fee', tests.id('b4'))), '200', 'a cancelled booking takes a fee');
select is(tests.pay('staff', 'b4', 200), 'recorded', 'and it can be paid');
select tests.put('b5n', tests.as_key('staff', format('select (public.reschedule_appointment(%L, %L, gen_random_uuid())).id', tests.id('b5'), tests.id('pay2')))::uuid);
select is(tests.pay('staff', 'b5', 500), 'status_changed', 'a rescheduled booking''s fee moved with it');
select is(tests.as_key('staff', format('select public.set_fee(%L, 100)', tests.id('b5'))), 'status_changed', 'and its fee can''t be set');

select * from finish();
rollback;
