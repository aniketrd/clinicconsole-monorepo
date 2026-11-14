-- Plan 18: Today and the Session Board.
-- * Owners and admins run the queue too (plan 03): start, pause, resume, call next,
--   mark done, not here and end. The session's own doctor and staff already could;
--   other doctors still can't.
-- * call_next(p_session, p_finish_current): when true, the patient with the doctor is
--   marked done and the next one is called in the same transaction (one tap on the
--   board). Without it, consultation_active is raised as before.
-- * sessions.paused_at: set by session_pause, cleared by session_resume, so Today can
--   say "Paused 12 min ago".

alter table public.sessions add column paused_at timestamptz;

-- Roles that may run any doctor's queue; the doctor may always run their own.
create function private.queue_roles()
returns public.member_role[] language sql immutable set search_path = '' as $$
  select array['staff', 'owner', 'admin']::public.member_role[]
$$;

create or replace function private.open_queue_session(p_session uuid, out session public.sessions, out actor uuid)
language plpgsql set search_path = '' as $$
begin
  select * into session from public.sessions where id = p_session;
  if session.id is null then perform private.fail('not_allowed', null, '42501'); end if;
  actor := private.require_doctor_or(session.doctor_id, private.queue_roles());
  perform private.hit('queue', 120, interval '1 minute');
  session := private.lock_session(p_session);
end $$;

create or replace function public.session_pause(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  update public.sessions set status = 'paused', paused_at = now() where id = p_session and status = 'live'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

create or replace function public.session_resume(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.sessions;
begin
  v_open := private.open_queue_session(p_session);
  update public.sessions set status = 'live', paused_at = null where id = p_session and status = 'paused'
  returning * into v_row;
  if not found then perform private.fail('status_changed', (v_open.session).status::text); end if;
  return v_row;
end $$;

drop function public.call_next(uuid);

create function public.call_next(p_session uuid, p_finish_current boolean default false)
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

create or replace function public.mark_done(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(
    p_appointment, private.queue_roles(), true, 'queue', 120, interval '1 minute'
  );
  update public.appointments set status = 'completed', completed_at = now()
   where id = p_appointment and status = 'in_consultation'
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'in_consultation', 'done', v_open.actor);
  return v_row;
end $$;

create or replace function public.mark_not_here(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(
    p_appointment, private.queue_roles(), true, 'queue', 120, interval '1 minute'
  );
  update public.appointments set status = 'skipped', queue_key = null
   where id = p_appointment and status in ('checked_in', 'in_consultation')
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, (v_open.appointment).status, 'not_here', v_open.actor);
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

  perform private.finish_session(v_session, v_target, v_actor, null);
  select * into v_row from public.sessions where id = p_session;
  return v_row;
end $$;

revoke execute on function private.queue_roles() from public, anon, authenticated;
revoke execute on function public.call_next(uuid, boolean) from public, anon;
grant execute on function public.call_next(uuid, boolean) to authenticated, service_role;
