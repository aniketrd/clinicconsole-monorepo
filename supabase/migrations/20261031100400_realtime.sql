-- Live updates: broadcast from triggers on private channels. See plan 04.
-- Sent inside the writing transaction, so a rolled-back change never broadcasts.
-- Payloads carry ids, status and tokens only, never names.

create function private.send_update(p_hospital uuid, p_session uuid, p_event text, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(p_payload, p_event, 'h:' || p_hospital || ':session:' || p_session, true);
  perform realtime.send(p_payload, p_event, 'h:' || p_hospital || ':today', true);
end $$;

create function private.broadcast_appointment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.send_update(new.hospital_id, new.session_id, 'appointment', jsonb_build_object(
    'id', new.id, 'session_id', new.session_id, 'status', new.status, 'token', new.token
  ));
  return null;
end $$;

create function private.broadcast_session()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.send_update(new.hospital_id, new.id, 'session', jsonb_build_object(
    'id', new.id, 'session_id', new.id, 'status', new.status, 'token', null
  ));
  return null;
end $$;

create trigger broadcast after insert on public.appointments
  for each row execute function private.broadcast_appointment();
create trigger broadcast_change after update on public.appointments
  for each row
  when (old.status is distinct from new.status
    or old.queue_key is distinct from new.queue_key
    or old.priority_at is distinct from new.priority_at)
  execute function private.broadcast_appointment();
create trigger broadcast after update on public.sessions
  for each row
  when (old.status is distinct from new.status
    or old.start_time is distinct from new.start_time
    or old.end_time is distinct from new.end_time)
  execute function private.broadcast_session();

-- No insert rule, so apps can't send fake updates.
create policy "members receive hospital updates" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (
      split_part((select realtime.topic()), ':', 2) in (select id::text from private.my_hospital_ids() id)
      or (
        (select realtime.topic()) like 'h:%:today'
        and split_part((select realtime.topic()), ':', 2) in (select id::text from private.my_display_hospital_ids() id)
      )
    )
  );

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_hospital_ids(), private.my_display_hospital_ids(),
  private.my_admin_hospital_ids(), private.my_note_hospital_ids(), private.my_role(uuid),
  private.local_today(text), private.session_summary(public.sessions),
  private.age_of(date, smallint, date) to authenticated;
