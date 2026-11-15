-- Plan 25: safe session actions.
-- * Pause and End are refused while a patient is with the doctor (consultation_active):
--   the visit is checked out (or marked Not Here) first. End used to mark them Done.
-- * A doctor runs one session at a time: starting a session (session_start, or call_next's
--   auto-start) is refused while another of their sessions that day is live or paused
--   (doctor_busy). The scheduled close of forgotten sessions is unchanged.

create function private.require_doctor_free(p_session public.sessions)
returns void language plpgsql set search_path = '' as $$
begin
  -- Each start holds only its own session's lock, so two phones starting two of the
  -- doctor's sessions at once would both pass the check. Serialise per doctor and day.
  perform pg_advisory_xact_lock(hashtextextended(p_session.doctor_id::text || p_session.session_date::text, 25));
  if exists (
    select 1 from public.sessions
     where doctor_id = p_session.doctor_id and session_date = p_session.session_date
       and id <> p_session.id and status in ('live', 'paused')
  ) then
    perform private.fail('doctor_busy');
  end if;
end $$;
revoke execute on function private.require_doctor_free(public.sessions) from public, anon, authenticated;

create or replace function public.session_pause(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  -- Plan 25: not with a patient inside; check them out (or mark Not Here) first.
  if exists (select 1 from public.appointments where session_id = p_session and status = 'in_consultation') then
    perform private.fail('consultation_active');
  end if;
  update public.sessions set status = 'paused', paused_at = now() where id = p_session and status = 'live'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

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
    if not found or v_target.hospital_id <> v_session.hospital_id or v_target.id = p_session then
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

create or replace function public.session_start(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  perform private.require_today(v_open.session);
  perform private.require_doctor_free(v_open.session);

  update public.sessions set status = 'live', started_at = now()
   where id = p_session and status = 'scheduled'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

create or replace function public.call_next(p_session uuid, p_finish_current boolean default false)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_current public.appointments;
  v_next uuid;
  v_row public.appointments;
begin
  v_open := private.open_queue_session(p_session);
  perform private.require_open(v_open.session);
  perform private.require_today(v_open.session);
  if (v_open.session).status = 'paused' then perform private.fail('session_paused'); end if;

  if (v_open.session).status = 'scheduled' then
    perform private.require_doctor_free(v_open.session);
    update public.sessions set status = 'live', started_at = now() where id = p_session;
  end if;

  if p_finish_current then
    update public.appointments set status = 'completed', completed_at = now()
     where session_id = p_session and status = 'in_consultation'
    returning * into v_current;
    if found then
      perform private.log_event(v_current, 'in_consultation', 'done', v_open.actor);
    end if;
  elsif exists (select 1 from public.appointments where session_id = p_session and status = 'in_consultation') then
    perform private.fail('consultation_active');
  end if;

  select id into v_next from public.appointments
   where session_id = p_session and status = 'checked_in'
   order by priority_at is null, priority_at, queue_key
   limit 1;
  if v_next is null then return null; end if;

  update public.appointments set status = 'in_consultation', called_at = now()
   where id = v_next and status = 'checked_in'
  returning * into v_row;
  if not found then perform private.status_changed(v_next); end if;

  perform private.log_event(v_row, 'checked_in', 'call_next', v_open.actor);
  return v_row;
exception when unique_violation then
  perform private.fail('consultation_active');
end $$;
