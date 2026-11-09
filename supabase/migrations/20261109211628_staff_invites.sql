-- Staff list with emails, joining by email + Hospital ID + code while signed out,
-- changing a pending invite's role, and fixes to revoke, renew and self-edits. See plan 09.

-- Wrong-code counts for invite_check are kept in private.rate_limits under a key made
-- from hospital + email, since a signed-out caller has no user id to count against.
create function private.invite_check_key(p_hospital uuid, p_email text)
returns uuid language sql immutable set search_path = '' as $$
  select md5('invite_check:' || p_hospital::text || ':' || p_email)::uuid
$$;

-- Owners and admins see every active member with their sign-in email, which the app
-- can't read from auth.users itself. A read, so suspended (read-only) hospitals pass.
create function public.staff_members(p_hospital uuid)
returns table (
  member_id uuid,
  full_name text,
  email text,
  role public.member_role,
  created_at timestamptz,
  last_seen_at timestamptz,
  doctor_id uuid,
  specialty_code text,
  doctor_active boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_hospital is null or p_hospital not in (select private.my_admin_hospital_ids()) then
    perform private.fail('not_allowed', null, '42501');
  end if;
  return query
    select m.id, m.full_name, lower(u.email)::text, m.role, m.created_at, m.last_seen_at,
           d.id, d.specialty_code, d.is_active
      from public.hospital_members m
      join auth.users u on u.id = m.user_id
      left join public.doctors d on d.member_id = m.id
     where m.hospital_id = p_hospital and m.status = 'active'
     order by m.full_name;
end $$;

-- The one invite RPC open to signed-out callers (05a). It answers only when the email,
-- Hospital ID and code all match a pending invite; every failure looks the same. After
-- 10 wrong codes in an hour for one hospital + email, that pair fails until the hour
-- passes or the admin makes a new code. Returns instead of raising so the count is kept.
create function public.invite_check(p_email text, p_hospital_code text, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_hospital_code text := upper(btrim(coalesce(p_hospital_code, '')));
  v_code text := upper(replace(btrim(coalesce(p_code, '')), '-', ''));
  v_invalid constant jsonb := jsonb_build_object('ok', false, 'error', 'invite_invalid');
  v_window constant interval := interval '1 hour';
  v_hospital public.hospitals;
  v_invite public.invites;
  v_key uuid;
  v_inviter text;
begin
  if char_length(v_email) > 200 or char_length(v_hospital_code) > 20 or char_length(v_code) > 20 then
    return v_invalid;
  end if;

  select * into v_hospital from public.hospitals where code = v_hospital_code and status = 'active';
  if not found then return v_invalid; end if;

  -- Only a pair with a live invite is counted, so unknown emails leave no rows.
  if not exists (
    select 1 from public.invites
     where hospital_id = v_hospital.id and email = v_email and status = 'pending' and expires_at > now()
  ) then
    return v_invalid;
  end if;

  v_key := private.invite_check_key(v_hospital.id, v_email);
  if exists (
    select 1 from private.rate_limits
     where user_id = v_key and action = 'invite_check'
       and window_start = private.window_start(v_window) and hits >= 10
  ) then
    return v_invalid;
  end if;

  select * into v_invite from public.invites
   where hospital_id = v_hospital.id and email = v_email and code = v_code
     and status = 'pending' and expires_at > now();

  if not found then
    insert into private.rate_limits (user_id, action, window_start, expires_at)
    values (v_key, 'invite_check', private.window_start(v_window), now() + v_window)
    on conflict (user_id, action, window_start)
    do update set hits = private.rate_limits.hits + 1;
    return v_invalid;
  end if;

  select full_name into v_inviter from public.hospital_members where id = v_invite.invited_by;

  return jsonb_build_object(
    'ok', true,
    'full_name', v_invite.full_name,
    'email', v_invite.email,
    'role', v_invite.role,
    'hospital_name', v_hospital.name,
    'hospital_city', v_hospital.city,
    'invited_by', v_inviter,
    'expires_at', v_invite.expires_at,
    'has_account', exists (select 1 from auth.users where lower(email) = v_email)
  );
end $$;

-- Pending invites only. A doctor invite owns an unlinked doctor row: moving away from
-- doctor deactivates it (refused while it has bookings); moving to doctor makes one.
create function public.invite_set_role(p_invite uuid, p_role public.member_role)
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
    insert into public.doctors (hospital_id, full_name)
    values (v_invite.hospital_id, v_invite.full_name)
    returning id into v_doctor;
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

-- Revoking a doctor invite also retires its unlinked doctor row, so no bookable
-- doctor is left behind with nobody to run the queue.
create or replace function public.invite_revoke(p_invite uuid)
returns public.invites language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.invites;
begin
  select * into v_invite from public.invites where id = p_invite;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_role(v_invite.hospital_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  perform private.lock_hospital(v_invite.hospital_id);

  update public.invites set status = 'revoked' where id = p_invite and status = 'pending'
  returning * into v_invite;
  if not found then perform private.fail('status_changed'); end if;

  if v_invite.doctor_id is not null then
    perform private.refuse_if_booked(v_invite.doctor_id);
    update public.doctors set is_active = false
     where id = v_invite.doctor_id and member_id is null and is_active;
  end if;
  return v_invite;
end $$;

-- A new code also clears the wrong-code count, so a locked person can try again.
create or replace function public.invite_renew(p_invite uuid)
returns public.invites language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.invites;
begin
  select * into v_invite from public.invites where id = p_invite;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_role(v_invite.hospital_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  loop
    begin
      update public.invites
         set code = private.new_code(), link_token = private.new_link_token(),
             expires_at = now() + interval '7 days'
       where id = p_invite and status = 'pending'
      returning * into v_invite;
      if not found then perform private.fail('status_changed'); end if;
      exit;
    exception when unique_violation then
      null;  -- code collision: try another
    end;
  end loop;

  delete from private.rate_limits
   where user_id = private.invite_check_key(v_invite.hospital_id, v_invite.email)
     and action = 'invite_check';
  return v_invite;
end $$;

-- Nobody changes their own role or deactivates themselves from Staff.
create or replace function private.open_member(p_member uuid)
returns public.hospital_members language plpgsql set search_path = '' as $$
declare
  v_target public.hospital_members;
  v_caller public.member_role;
begin
  select * into v_target from public.hospital_members where id = p_member;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;

  perform private.require_role(v_target.hospital_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  perform private.lock_hospital(v_target.hospital_id);

  select * into v_target from public.hospital_members where id = p_member;
  if v_target.user_id = auth.uid() then perform private.fail('not_allowed', null, '42501'); end if;
  v_caller := private.my_role(v_target.hospital_id);
  if v_caller is null or (v_target.role = 'owner' and v_caller <> 'owner') then
    perform private.fail('not_allowed', null, '42501');
  end if;
  return v_target;
end $$;

revoke execute on function private.invite_check_key(uuid, text) from public, anon, authenticated;
revoke execute on function public.staff_members(uuid), public.invite_check(text, text, text),
  public.invite_set_role(uuid, public.member_role) from public, anon;
grant execute on function public.staff_members(uuid), public.invite_set_role(uuid, public.member_role)
  to authenticated, service_role;
grant execute on function public.invite_check(text, text, text) to anon, authenticated, service_role;
