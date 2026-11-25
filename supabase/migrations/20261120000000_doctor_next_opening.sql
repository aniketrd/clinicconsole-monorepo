-- Each doctor's next bookable session between two hospital days (New Booking 12, Reschedule
-- 12b, Checkout follow-up): open (scheduled, live, paused), not over yet, not full.
-- Replaces the app's select of every session with its appointments, which PostgREST cut
-- off at 200 rows. Runs as the caller, so row rules keep it to the caller's hospitals.
-- The status list is booking-rules HOLDING (npm run status:check).

create function public.get_doctor_openings(
  p_hospital uuid,
  p_from date,
  p_to date,
  p_now time,
  p_exclude_session uuid default null
)
returns table (
  doctor_id uuid,
  session_id uuid,
  session_date date,
  start_time time,
  end_time time,
  name text,
  token_left integer,
  block_name text
)
language sql stable set search_path = '' as $$
  select distinct on (s.doctor_id)
    s.doctor_id, s.id, s.session_date, s.start_time, s.end_time, s.name,
    s.token_limit - held.n, b.name
  from public.sessions s
  left join public.schedule_blocks b on b.id = s.block_id
  cross join lateral (
    select count(*)::integer as n from public.appointments a
     where a.session_id = s.id
       and a.status in ('booked', 'checked_in', 'in_consultation', 'skipped', 'completed')
  ) held
  where s.hospital_id = p_hospital
    and s.status in ('scheduled', 'live', 'paused')
    and s.session_date between p_from and p_to
    and s.id is distinct from p_exclude_session
    and not (s.session_date = p_from and s.end_time <= p_now)
    and (s.token_limit is null or held.n < s.token_limit)
  order by s.doctor_id, s.session_date, s.start_time
$$;

revoke execute on function public.get_doctor_openings(uuid, date, date, time, uuid) from public, anon;
grant execute on function public.get_doctor_openings(uuid, date, date, time, uuid) to authenticated;
