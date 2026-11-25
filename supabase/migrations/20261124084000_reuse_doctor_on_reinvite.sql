-- Plan 16: Fix duplicate doctor on re-invite
-- When a doctor is re-invited after their membership was deactivated,
-- reuse the existing inactive doctor row instead of creating a new one.
-- This prevents duplicate doctors with the same name in the hospital.

create or replace function public.invite_create(p_hospital uuid, p_full_name text, p_email text, p_role public.member_role)
returns public.invites language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, array['owner', 'admin']::public.member_role[]);
  v_name text := private.clean_text(p_full_name, 'full_name', 120, true);
  v_email text := private.clean_email(p_email);
  v_doctor uuid;
  v_invite public.invites;
begin
  perform private.hit('invite_create', 50, interval '1 day');
  if p_role is null or p_role = 'owner' then perform private.fail('invalid_role'); end if;

  if exists (
    select 1 from public.hospital_members m join auth.users u on u.id = m.user_id
     where m.hospital_id = p_hospital and m.status = 'active' and lower(u.email) = v_email
  ) then
    perform private.fail('already_member');
  end if;

  update public.invites set status = 'revoked'
   where hospital_id = p_hospital and email = v_email and status = 'pending' and expires_at < now();

  if exists (select 1 from public.invites
              where hospital_id = p_hospital and email = v_email and status = 'pending') then
    perform private.fail('invite_exists');
  end if;

  if p_role = 'doctor' then
    -- Check if an inactive doctor with the same name exists for this hospital
    -- If so, reuse that doctor row instead of creating a duplicate
    select id into v_doctor
      from public.doctors
     where hospital_id = p_hospital
       and full_name = v_name
       and is_active = false
       and member_id is null
     limit 1
     for update skip locked;

    if v_doctor is not null then
      -- Active again, like the row a new doctor invite creates (bookable before joining).
      update public.doctors set is_active = true where id = v_doctor;
    else
      insert into public.doctors (hospital_id, full_name) values (p_hospital, v_name)
      returning id into v_doctor;
    end if;
  end if;

  loop
    insert into public.invites (hospital_id, code, link_token, full_name, email, role, doctor_id, invited_by)
    values (p_hospital, private.new_code(), private.new_link_token(), v_name, v_email, p_role, v_doctor, v_member)
    on conflict do nothing
    returning * into v_invite;
    exit when found;
    if exists (select 1 from public.invites
                where hospital_id = p_hospital and email = v_email and status = 'pending') then
      perform private.fail('invite_exists');
    end if;
  end loop;
  return v_invite;
end $$;