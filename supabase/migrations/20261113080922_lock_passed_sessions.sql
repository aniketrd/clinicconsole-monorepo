-- Plan 13: a session can be changed until its end time, never after.
-- * session_change_day and session_cancel_day refuse a scheduled session whose end
--   has passed (invalid_date). Cancelling a live or paused session (ending a running
--   day, 18) is unchanged.
-- * session_change_day now also takes a live or paused session: the end time and the
--   token limit can change while the end is still ahead; the start can't.

-- True once the session's end has passed in the hospital's time zone.
create function private.session_passed(p_session public.sessions)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_session.session_date < private.local_today(h.time_zone)
      or (p_session.session_date = private.local_today(h.time_zone)
          and p_session.end_time <= (now() at time zone h.time_zone)::time)
    from public.hospitals h where h.id = p_session.hospital_id
$$;

create or replace function public.session_change_day(
  p_session uuid, p_start_time time, p_end_time time, p_token_limit smallint default null
)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_session public.sessions;
  v_status public.session_status;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_doctor_or(v_session.doctor_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  if p_start_time is null or p_end_time is null or p_end_time <= p_start_time then
    perform private.fail('invalid_times');
  end if;
  if p_token_limit is not null and p_token_limit < 1 then
    perform private.fail('invalid_token_limit');
  end if;

  v_session := private.lock_session(p_session);
  v_status := v_session.status;
  if v_status not in ('scheduled', 'live', 'paused') then
    perform private.fail('status_changed', v_status::text);
  end if;
  if private.session_passed(v_session) then perform private.fail('invalid_date'); end if;

  -- A running session keeps its start; its new end must still be ahead.
  if v_status in ('live', 'paused') then
    if p_start_time <> v_session.start_time then perform private.fail('invalid_times'); end if;
    if exists (select 1 from public.hospitals h
                where h.id = v_session.hospital_id
                  and v_session.session_date = private.local_today(h.time_zone)
                  and p_end_time <= (now() at time zone h.time_zone)::time) then
      perform private.fail('invalid_date');
    end if;
  end if;

  begin
    update public.sessions
       set start_time = p_start_time, end_time = p_end_time, token_limit = p_token_limit, is_custom = true
     where id = p_session and status = v_status
    returning * into v_session;
  exception when unique_violation then
    perform private.fail('session_conflict');
  end;
  if v_session.id is null then perform private.fail('status_changed'); end if;
  return v_session;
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
    if not found or v_target.hospital_id <> v_session.hospital_id or v_target.id = p_session then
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

revoke execute on function private.session_passed(public.sessions) from public, anon, authenticated;
