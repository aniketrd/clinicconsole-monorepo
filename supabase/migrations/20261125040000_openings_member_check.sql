-- Plan 34: get_doctor_openings refused strangers with "permission denied for function
-- require_role", because it runs as the caller (so row rules apply) and the caller can't
-- execute private.require_role. It now checks membership like find_patients.

create or replace function public.get_doctor_openings(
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
language plpgsql stable set search_path = '' as $$
#variable_conflict use_column
begin
  -- Runs as the caller, who can't execute private.require_role (01_isolation); the row-rule
  -- helper is theirs to call, as in find_patients. Display logins are not in it.
  if p_hospital not in (select private.my_hospital_ids()) then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;
  return query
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
  order by s.doctor_id, s.session_date, s.start_time;
end $$;
