-- Plan 12: in Change a Day (22), restore a cancelled session that isn't over, or add
-- a session for a part (morning, afternoon, evening) that has none on that date.
-- Both change that date only (is_custom), so weekly edits leave them alone.
-- One session per doctor, date and part; added or restored sessions can't overlap
-- another open session of the doctor that day.

-- True when the session is inside the hospital's booking window and hasn't ended.
create function private.day_session_ahead(p_hospital uuid, p_date date, p_end time)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_date between private.local_today(h.time_zone) and private.local_today(h.time_zone) + h.booking_window_days
     and (p_date > private.local_today(h.time_zone) or p_end > (now() at time zone h.time_zone)::time)
    from public.hospitals h where h.id = p_hospital
$$;

-- True when another session of the doctor that day, not cancelled, overlaps the times.
create function private.day_session_overlaps(p_doctor uuid, p_date date, p_start time, p_end time, p_except uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.sessions s
     where s.doctor_id = p_doctor and s.session_date = p_date and s.status <> 'cancelled'
       and s.id is distinct from p_except
       and s.start_time < p_end and p_start < s.end_time
  )
$$;

-- Reopens a cancelled session for new bookings. Patients moved or cancelled when it
-- was cancelled stay where they are; tokens keep counting (never reused).
create function public.session_restore_day(p_session uuid)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_session public.sessions;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_doctor_or(v_session.doctor_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  v_session := private.lock_session(p_session);
  if v_session.status <> 'cancelled' then perform private.fail('status_changed', v_session.status::text); end if;
  if not private.day_session_ahead(v_session.hospital_id, v_session.session_date, v_session.end_time) then
    perform private.fail('invalid_date');
  end if;
  if private.day_session_overlaps(v_session.doctor_id, v_session.session_date, v_session.start_time,
                                  v_session.end_time, v_session.id) then
    perform private.fail('session_overlap');
  end if;

  update public.sessions
     set status = 'scheduled', auto_cancelled = false, is_custom = true, cancel_note = null
   where id = p_session and status = 'cancelled'
  returning * into v_session;
  return v_session;
end $$;

-- Adds a one-date session for a part the doctor has no session of on that date.
create function public.session_add_day(
  p_doctor uuid, p_date date, p_name text, p_start_time time, p_end_time time, p_token_limit smallint default null
)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_doctor public.doctors;
  v_session public.sessions;
begin
  perform private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  select * into v_doctor from public.doctors where id = p_doctor;

  if p_name is null or p_name not in ('morning', 'afternoon', 'evening') then
    perform private.fail('invalid_part');
  end if;
  if p_start_time is null or p_end_time is null or p_end_time <= p_start_time then
    perform private.fail('invalid_times');
  end if;
  if p_token_limit is not null and (p_token_limit < 1 or p_token_limit > 500) then
    perform private.fail('invalid_token_limit');
  end if;
  if p_date is null or not private.day_session_ahead(v_doctor.hospital_id, p_date, p_end_time) then
    perform private.fail('invalid_date');
  end if;
  if not v_doctor.is_active then perform private.fail('not_allowed', null, '42501'); end if;

  -- Lock order: hospital first, so two adds for the same doctor queue up.
  perform private.lock_hospital(v_doctor.hospital_id);
  if exists (select 1 from public.sessions s
              where s.doctor_id = p_doctor and s.session_date = p_date and s.name = p_name) then
    perform private.fail('session_exists');
  end if;
  if private.day_session_overlaps(p_doctor, p_date, p_start_time, p_end_time, null) then
    perform private.fail('session_overlap');
  end if;

  begin
    insert into public.sessions (hospital_id, doctor_id, block_id, session_date, start_time, end_time, name, token_limit, is_custom)
    values (v_doctor.hospital_id, p_doctor, null, p_date, p_start_time, p_end_time, p_name, p_token_limit, true)
    returning * into v_session;
  exception when unique_violation then
    perform private.fail('session_conflict');
  end;
  return v_session;
end $$;

-- The generator skips a date where the doctor already has a session of the block's
-- part (an added one, or one cancelled by hand), so a part never appears twice.
create or replace function private.generate_sessions(p_hospital uuid, p_doctor uuid default null)
returns void language plpgsql set search_path = '' as $$
declare
  v_hospital public.hospitals;
  v_block public.schedule_blocks;
  v_from date;
  v_to date;
begin
  select * into v_hospital from public.hospitals where id = p_hospital;
  v_from := private.local_today(v_hospital.time_zone);
  v_to := v_from + v_hospital.booking_window_days;
  for v_block in
    select b.* from public.schedule_blocks b
      join public.doctors d on d.id = b.doctor_id
     where b.hospital_id = p_hospital and b.is_active and d.is_active
       and (p_doctor is null or b.doctor_id = p_doctor)
  loop
    update public.sessions s
       set status = 'scheduled', auto_cancelled = false, block_id = v_block.id, start_time = v_block.start_time,
           end_time = v_block.end_time, name = v_block.name, token_limit = v_block.token_limit
     where s.doctor_id = v_block.doctor_id and s.auto_cancelled and not s.is_custom
       and (
         s.block_id = v_block.id
         or (s.name = v_block.name
             and exists (select 1 from public.schedule_blocks old where old.id = s.block_id and not old.is_active))
       )
       and s.session_date between v_from and v_to
       and extract(isodow from s.session_date)::smallint = any (v_block.weekdays)
       and not exists (
         select 1 from public.sessions o
          where o.doctor_id = s.doctor_id and o.session_date = s.session_date and o.id <> s.id
            and (o.start_time = v_block.start_time or o.block_id = v_block.id)
       );
    insert into public.sessions (hospital_id, doctor_id, block_id, session_date, start_time, end_time, name, token_limit)
    select p_hospital, v_block.doctor_id, v_block.id, day::date,
           v_block.start_time, v_block.end_time, v_block.name, v_block.token_limit
      from generate_series(v_from::timestamp, v_to::timestamp, interval '1 day') day
     where extract(isodow from day)::smallint = any (v_block.weekdays)
       and not exists (
         select 1 from public.sessions s where s.block_id = v_block.id and s.session_date = day::date
       )
       and not exists (
         select 1 from public.sessions o
          where o.doctor_id = v_block.doctor_id and o.session_date = day::date and o.name = v_block.name
       )
    on conflict (doctor_id, session_date, start_time) do nothing;
  end loop;
end $$;

revoke execute on function private.day_session_ahead(uuid, date, time) from public, anon, authenticated;
revoke execute on function private.day_session_overlaps(uuid, date, time, time, uuid) from public, anon, authenticated;
revoke execute on function public.session_restore_day(uuid) from public, anon;
revoke execute on function public.session_add_day(uuid, date, text, time, time, smallint) from public, anon;
grant execute on function public.session_restore_day(uuid) to authenticated, service_role;
grant execute on function public.session_add_day(uuid, date, text, time, time, smallint) to authenticated, service_role;
