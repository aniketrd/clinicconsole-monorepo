-- Plan 22 Part 3: Undo priority. Mirrors mark_priority: the same roles and rate limit,
-- checked-in bookings only, logged in appointment_events. The patient goes back to
-- their token place (the queue is derived from priority_at, then queue_key).

create function public.clear_priority(p_appointment uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');

  update public.appointments
     set priority_at = null, priority_reason = null, priority_note = null
   where id = p_appointment and status = 'checked_in' and priority_at is not null
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'checked_in', 'clear_priority', v_open.actor);
  return v_row;
end $$;

revoke execute on function public.clear_priority(uuid) from public, anon;
grant execute on function public.clear_priority(uuid) to authenticated, service_role;
