-- Plan 20: Mark Priority (16).
-- * A fourth reason, Pregnancy or Infant (`pregnancy`), as designed.
-- * Other needs a note: the server refuses it without one (required:priority_note), so
--   the rule holds whatever the client does. The other reasons keep the note optional.

alter type public.priority_reason add value if not exists 'pregnancy' after 'elderly';

create or replace function public.mark_priority(p_appointment uuid, p_reason public.priority_reason, p_note text default null)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
  v_note text := private.clean_text(p_note, 'priority_note', 4000, p_reason = 'other');
begin
  if p_reason is null then perform private.fail('required:reason'); end if;
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');

  update public.appointments
     set priority_at = now(), priority_reason = p_reason, priority_note = v_note
   where id = p_appointment and status = 'checked_in'
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, 'checked_in', 'mark_priority', v_open.actor, p_reason::text);
  return v_row;
end $$;
