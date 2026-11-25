-- Plan 16: Fix 200-row PostgREST truncation in useDoctorOpenings
-- Each doctor's next opening query could get 450+ rows (30 sessions × 15 days) and be truncated at 200.
-- This RPC returns the first opening per doctor efficiently using distinct on.

create or replace function public.get_doctor_openings(
  p_hospital uuid,
  p_from date,
  p_to date,
  p_now time
)
returns table (
  doctor_id uuid,
  session_id uuid,
  session_date text,
  start_time text,
  end_time text,
  name text,
  token_left integer,
  block_name text
)
language sql
security definer
set search_path = ''
as $$
  with first_session as (
    select
      s.doctor_id,
      s.id as session_id,
      s.session_date,
      s.start_time,
      s.end_time,
      s.name,
      s.token_limit,
      sb.name as block_name,
      -- Count active bookings (HOLDING statuses)
      (select count(*) from appointments a
       where a.session_id = s.id
         and a.status in ('booked', 'checked_in', 'in_consultation', 'skipped', 'completed')) as booking_count
    from sessions s
    left join schedule_blocks sb on sb.id = s.schedule_block_id
    where s.hospital_id = p_hospital
      and s.doctor_id is not null
      and s.status in ('scheduled', 'live', 'paused')
      and s.session_date >= p_from
      and s.session_date <= p_to
      -- Exclude sessions that have already started (end_time <= now on same day)
      and not (s.session_date = p_from::text and s.end_time <= p_now)
      -- Only sessions with capacity
      and (s.token_limit is null or s.token_limit > (
        select count(*) from appointments a
        where a.session_id = s.id
        and a.status in ('booked', 'checked_in', 'in_consultation', 'skipped', 'completed')
      ))
  )
  -- Pick first session per doctor by date, then time
  select distinct on (doctor_id)
    doctor_id,
    session_id,
    session_date,
    start_time,
    end_time,
    name,
    (token_limit - booking_count) as token_left,
    block_name
  from first_session
  order by doctor_id, session_date, start_time;
$$;

-- Grant access to authenticated users
grant execute on function public.get_doctor_openings(uuid, date, date, time) to authenticated;