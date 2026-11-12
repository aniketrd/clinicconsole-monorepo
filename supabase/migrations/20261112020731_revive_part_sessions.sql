-- Plan 10 fix: deleting a weekly part (block_archive) auto-cancels its empty future
-- dates. Adding the part back makes a new block, and the generator only revived
-- dates of the same block, so the new block's dates collided with the old cancelled
-- ones (one session per doctor, date and start time) and stayed cancelled.
-- Now an auto-cancelled, untouched date of the same doctor and part from an archived
-- block is revived and handed to the new block. Hand-cancelled or hand-changed dates
-- are never revived.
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
    on conflict (doctor_id, session_date, start_time) do nothing;
  end loop;
end $$;
