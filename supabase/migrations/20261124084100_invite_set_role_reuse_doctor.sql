-- Plan 16: Fix duplicate doctor on role change to doctor
-- When a role is changed to doctor for a pending invite,
-- reuse an existing inactive doctor if one with the same name exists.

create or replace function public.invite_set_role(p_invite uuid, p_role public.member_role)
returns public.invites language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.invites;
  v_doctor uuid;
begin
  select * into v_invite from public.invites where id = p_invite;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_role(v_invite.hospital_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  if p_role is null or p_role = 'owner' then perform private.fail('invalid_role'); end if;

  perform private.lock_hospital(v_invite.hospital_id);
  select * into v_invite from public.invites where id = p_invite;
  if v_invite.status <> 'pending' then perform private.fail('status_changed'); end if;
  if v_invite.role = p_role then return v_invite; end if;

  v_doctor := v_invite.doctor_id;
  if p_role = 'doctor' and v_doctor is null then
    -- Check if an inactive doctor with the same name exists for this hospital
    -- If so, reuse that doctor row instead of creating a duplicate
    select id into v_doctor
      from public.doctors
     where hospital_id = v_invite.hospital_id
       and full_name = v_invite.full_name
       and is_active = false
       and member_id is null
     limit 1
     for update skip locked;

    if v_doctor is not null then
      -- Active again, like the row a new doctor invite creates (bookable before joining).
      update public.doctors set is_active = true where id = v_doctor;
    else
      insert into public.doctors (hospital_id, full_name)
      values (v_invite.hospital_id, v_invite.full_name)
      returning id into v_doctor;
    end if;
  elsif p_role <> 'doctor' and v_doctor is not null then
    perform private.refuse_if_booked(v_doctor);
    update public.doctors set is_active = false where id = v_doctor and member_id is null;
    v_doctor := null;
  end if;

  update public.invites set role = p_role, doctor_id = v_doctor
   where id = p_invite and status = 'pending'
  returning * into v_invite;
  if not found then perform private.fail('status_changed'); end if;
  return v_invite;
end $$;