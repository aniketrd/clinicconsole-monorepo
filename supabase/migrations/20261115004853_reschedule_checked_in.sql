-- Plan 22: Reschedule also moves a checked-in booking (reception asked for it: a patient
-- checks in, then can't stay). The old booking becomes rescheduled and leaves today's
-- queue; the new one starts as booked. Everything else is unchanged.

create or replace function public.reschedule_appointment(p_appointment uuid, p_new_session uuid, p_client_request_id uuid)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
  v_new public.appointments;
  v_session public.sessions;
  v_patient public.patients;
  v_member uuid;
begin
  select * into v_old from public.appointments where id = p_appointment;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  v_member := private.require_role(v_old.hospital_id, private.staff_roles());
  perform private.hit('book_appointment', 60, interval '1 minute');
  if p_client_request_id is null then perform private.fail('required:client_request_id'); end if;

  select * into v_new from public.appointments
   where hospital_id = v_old.hospital_id and client_request_id = p_client_request_id;
  if found then return v_new; end if;

  select * into v_session from public.sessions where id = p_new_session;
  if not found or v_session.hospital_id <> v_old.hospital_id or p_new_session = v_old.session_id then
    perform private.fail('invalid_session');
  end if;

  perform private.lock_two_sessions(v_old.session_id, p_new_session);
  v_session := private.lock_session(p_new_session);
  v_patient := private.lock_patient(v_old.patient_id);

  select * into v_new from public.appointments
   where hospital_id = v_old.hospital_id and client_request_id = p_client_request_id;
  if found then return v_new; end if;

  select * into v_old from public.appointments where id = p_appointment;
  -- Plan 22: a checked-in patient can be moved too; they leave today's queue.
  if v_old.status not in ('booked', 'checked_in', 'skipped') then perform private.status_changed(p_appointment); end if;
  if v_patient.is_archived then perform private.fail('patient_archived'); end if;
  if exists (select 1 from public.appointments
              where session_id = p_new_session and patient_id = v_old.patient_id and private.is_active_status(status)) then
    perform private.fail('duplicate_booking');
  end if;
  perform private.require_bookable(v_session);

  v_new := private.insert_appointment(
    v_session, v_old.patient_id, 'booked', v_old.visit_reason, p_client_request_id, v_member, 'reschedule',
    v_old.follow_up_of_id
  );

  update public.appointments set status = 'rescheduled', rescheduled_to_id = v_new.id
   where id = p_appointment and status = v_old.status;
  perform private.log_event(
    (select a from public.appointments a where a.id = p_appointment), v_old.status, 'reschedule', v_member
  );
  return v_new;
end $$;
