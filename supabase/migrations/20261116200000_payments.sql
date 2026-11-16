-- Plan 31: record cash payments, ready for UPI later.
-- * payments: append-only, one row per payment. A booking is paid when it has a 'recorded'
--   payment; nothing is stored on the appointment. Undo marks the row 'voided' with a reason.
-- * method and status are check lists, not enums, so UPI adds 'upi', 'pending' and 'failed'
--   without migrating data; reference will hold the UPI transaction ID.
-- * set_fee also takes cancelled, no-show and not-seen bookings (cancellation fees) and refuses
--   to change a fee that has a recorded payment.

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  appointment_id uuid not null references public.appointments on delete restrict,
  amount integer not null check (amount between 1 and 100000),
  method text not null check (method in ('cash')),
  status text not null default 'recorded' check (status in ('recorded', 'voided')),
  reference text check (char_length(reference) <= 100),
  recorded_by uuid not null references public.hospital_members on delete restrict,
  recorded_at timestamptz not null default now(),
  voided_by uuid references public.hospital_members on delete restrict,
  voided_at timestamptz,
  void_reason text check (void_reason in ('mistake', 'refunded', 'other')),
  void_note text check (char_length(void_note) <= 140),
  client_request_id uuid not null,
  unique (recorded_by, client_request_id),
  check ((status = 'voided') = (voided_at is not null and voided_by is not null and void_reason is not null))
);

-- Full payment only for now: at most one recorded payment per booking. The final guard
-- against two people recording at once.
create unique index payments_one_recorded_idx on public.payments (appointment_id) where status = 'recorded';
create index payments_appointment_idx on public.payments (appointment_id, recorded_at);
create index payments_hospital_idx on public.payments (hospital_id, recorded_at);
create index payments_recorded_by_idx on public.payments (recorded_by);
create index payments_voided_by_idx on public.payments (voided_by);

alter table public.payments enable row level security;
create policy "members read payments" on public.payments
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));

grant select on public.payments to authenticated;
grant all on public.payments to service_role;

-- Statuses whose fee can be paid: every visit outcome except a booking moved elsewhere
-- (its fee went to the new booking).
create function private.fee_statuses()
returns public.appointment_status[] language sql immutable set search_path = '' as $$
  select array['booked', 'checked_in', 'in_consultation', 'skipped', 'completed',
               'cancelled', 'no_show', 'not_seen']::public.appointment_status[]
$$;

create function public.record_payment(
  p_appointment uuid, p_amount integer, p_method text, p_reference text, p_client_request_id uuid
)
returns public.payments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_appt public.appointments;
  v_row public.payments;
begin
  if p_client_request_id is null then perform private.fail('required:client_request_id'); end if;
  if p_method is null or p_method not in ('cash') then perform private.fail('invalid_method'); end if;
  if p_reference is not null and char_length(p_reference) > 100 then perform private.fail('invalid_reference'); end if;
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'payment', 60, interval '1 minute');
  v_appt := v_open.appointment;

  -- A retry of the same request returns the payment it made.
  select * into v_row from public.payments
   where recorded_by = v_open.actor and client_request_id = p_client_request_id;
  if found then return v_row; end if;

  if v_appt.status <> all (private.fee_statuses()) then perform private.status_changed(p_appointment); end if;
  if v_appt.fee is null or v_appt.fee = 0 then perform private.fail('no_fee'); end if;
  if p_amount is distinct from v_appt.fee then perform private.fail('amount_mismatch'); end if;
  if exists (select 1 from public.payments where appointment_id = p_appointment and status = 'recorded') then
    perform private.fail('already_paid');
  end if;

  insert into public.payments (hospital_id, appointment_id, amount, method, reference, recorded_by, client_request_id)
  values (v_appt.hospital_id, p_appointment, p_amount, p_method, p_reference, v_open.actor, p_client_request_id)
  returning * into v_row;

  perform private.log_event(v_appt, v_appt.status, 'payment_recorded', v_open.actor,
                            p_method || ' ' || p_amount);
  return v_row;
end $$;

-- Undo a payment entered by mistake (or refunded). Owners and admins any time; the person who
-- recorded it on the same hospital day. Nothing is deleted.
create function public.void_payment(p_payment uuid, p_reason text, p_note text)
returns public.payments language plpgsql security definer set search_path = '' as $$
declare
  v_payment public.payments;
  v_open record;
  v_appt public.appointments;
  v_role public.member_role;
  v_note text := nullif(btrim(p_note), '');
begin
  select * into v_payment from public.payments where id = p_payment;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  if p_reason is null or p_reason not in ('mistake', 'refunded', 'other') then perform private.fail('invalid_reason'); end if;
  if p_reason = 'other' and v_note is null then perform private.fail('note_required'); end if;
  if v_note is not null and char_length(v_note) > 140 then perform private.fail('invalid_note'); end if;

  v_open := private.open_appointment(v_payment.appointment_id, private.staff_roles(), false, 'payment', 60, interval '1 minute');
  v_appt := v_open.appointment;
  select role into v_role from public.hospital_members where id = v_open.actor;
  if v_role not in ('owner', 'admin') and not (
    v_payment.recorded_by = v_open.actor
    and (v_payment.recorded_at at time zone (select time_zone from public.hospitals where id = v_payment.hospital_id))::date
        = private.hospital_today(v_payment.hospital_id)
  ) then
    perform private.fail('not_allowed', null, '42501');
  end if;

  update public.payments
     set status = 'voided', voided_by = v_open.actor, voided_at = now(), void_reason = p_reason, void_note = v_note
   where id = p_payment and status = 'recorded'
  returning * into v_payment;
  if not found then perform private.fail('status_changed'); end if;

  perform private.log_event(v_appt, v_appt.status, 'payment_voided', v_open.actor, p_reason);
  return v_payment;
end $$;

-- Plan 31: fees on cancelled, no-show and not-seen bookings; no change once paid.
create or replace function public.set_fee(p_appointment uuid, p_fee integer)
returns public.appointments language plpgsql security definer set search_path = '' as $$
declare
  v_open record;
  v_row public.appointments;
begin
  if p_fee is not null and p_fee not between 0 and 100000 then perform private.fail('invalid_fee'); end if;
  v_open := private.open_appointment(p_appointment, private.staff_roles(), false, 'queue', 120, interval '1 minute');
  if exists (select 1 from public.payments where appointment_id = p_appointment and status = 'recorded') then
    perform private.fail('fee_paid');
  end if;

  update public.appointments
     set fee = p_fee
   where id = p_appointment and status = any (private.fee_statuses())
  returning * into v_row;
  if not found then perform private.status_changed(p_appointment); end if;

  perform private.log_event(v_row, v_row.status, 'set_fee', v_open.actor, coalesce(p_fee::text, 'none'));
  return v_row;
end $$;

revoke execute on function public.record_payment(uuid, integer, text, text, uuid) from public, anon;
revoke execute on function public.void_payment(uuid, text, text) from public, anon;
grant execute on function public.record_payment(uuid, integer, text, text, uuid) to authenticated, service_role;
grant execute on function public.void_payment(uuid, text, text) to authenticated, service_role;
revoke execute on function private.fee_statuses() from public, anon, authenticated;
