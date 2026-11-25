-- Plan 34 (audit fixes), redefining the latest version of each function:
-- 1. session_end moves waiting patients only to the same doctor's session on the same day.
-- 2. session_cancel_day moves booked patients only to the same doctor's session (any day).
--    Both only checked the hospital before, so a call could move patients to another
--    doctor. Reschedule (any doctor, any day) is unchanged.
-- 3. check_patient refuses a future date of birth by the hospital's day, not UTC.

create or replace function public.session_end(p_session uuid, p_waiting_action text, p_move_to_session uuid default null)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_session public.sessions;
  v_target public.sessions;
  v_actor uuid;
  v_row public.sessions;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_actor := private.require_doctor_or(v_session.doctor_id, private.queue_roles());
  perform private.hit('queue', 120, interval '1 minute');

  if p_waiting_action not in ('not_seen', 'move') then perform private.fail('invalid_waiting_action'); end if;

  if p_waiting_action = 'move' then
    select * into v_target from public.sessions where id = p_move_to_session;
    -- The doctor's own next session today (product flows: End Session).
    if not found or v_target.hospital_id <> v_session.hospital_id or v_target.id = p_session
       or v_target.doctor_id <> v_session.doctor_id or v_target.session_date <> v_session.session_date then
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
  -- Plan 25: ending used to mark the patient with the doctor as Done, skipping Checkout
  -- (fee, follow-up, note). Now they're checked out or marked Not Here first.
  if exists (select 1 from public.appointments where session_id = p_session and status = 'in_consultation') then
    perform private.fail('consultation_active');
  end if;

  perform private.finish_session(v_session, v_target, v_actor, null);
  select * into v_row from public.sessions where id = p_session;
  return v_row;
end $$;

create or replace function public.session_cancel_day(p_session uuid, p_note text default null, p_move_to_session uuid default null)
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
    -- The doctor's own next open session, any day (product flows: Change a Day).
    if not found or v_target.hospital_id <> v_session.hospital_id or v_target.id = p_session
       or v_target.doctor_id <> v_session.doctor_id then
      perform private.fail('invalid_session');
    end if;
    perform private.lock_two_sessions(p_session, p_move_to_session);
    v_target := private.lock_session(p_move_to_session);
    perform private.require_open(v_target);
  end if;
  v_session := private.lock_session(p_session);
  perform private.require_open(v_session);
  -- A session that never started can't be cancelled once its time is over.
  if v_session.status = 'scheduled' and private.session_passed(v_session) then
    perform private.fail('invalid_date');
  end if;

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

create or replace function private.check_patient(p_row public.patients)
returns public.patients language plpgsql stable set search_path = '' as $$
declare
  v_age integer := private.age_of(p_row.dob, p_row.age_years, p_row.age_recorded_on);
begin
  if p_row.dob is null and p_row.age_years is null then perform private.fail('required:age'); end if;
  -- The hospital's day, not the server's UTC day: a baby born after midnight IST is
  -- still "today" there while UTC is on the day before.
  if p_row.dob > private.hospital_today(p_row.hospital_id) then perform private.fail('invalid_dob'); end if;
  if p_row.age_years is not null and p_row.age_years not between 0 and 130 then perform private.fail('invalid_age'); end if;
  if p_row.preferred_language not in ('en', 'hi', 'mr') then perform private.fail('invalid_language'); end if;
  if p_row.gender is null then perform private.fail('required:gender'); end if;
  if v_age < 18 and (p_row.guardian_name is null or p_row.guardian_relation is null) then
    perform private.fail('guardian_required');
  end if;
  return p_row;
end $$;
