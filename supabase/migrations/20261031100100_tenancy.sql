-- Hospitals, staff, doctors, invites: tables, row rules and RPCs. See plan 04.

create table public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  name_local jsonb,
  city text not null check (char_length(city) between 1 and 200),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  type public.hospital_type,
  address_line text check (char_length(address_line) <= 300),
  state text check (char_length(state) <= 200),
  pin text check (pin ~ '^[0-9]{6}$'),
  logo_path text check (char_length(logo_path) <= 200),
  time_zone text not null default 'Asia/Kolkata' check (char_length(time_zone) <= 200),
  languages text[] not null default '{en}'
    check (cardinality(languages) > 0 and languages <@ array['en', 'hi', 'mr']),
  booking_window_days smallint not null default 14 check (booking_window_days between 1 and 90),
  late_arrival_gap smallint not null default 2 check (late_arrival_gap between 0 and 20),
  verification_status public.verification_status not null default 'unverified',
  verification_doc_path text check (char_length(verification_doc_path) <= 200),
  status public.hospital_status not null default 'active',
  closed_at timestamptz,
  closed_by uuid references auth.users on delete restrict,
  created_by uuid not null references auth.users on delete restrict,
  client_request_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (created_by, client_request_id)
);
create index hospitals_closed_by_idx on public.hospitals (closed_by);

create table public.hospital_members (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  user_id uuid not null references auth.users on delete restrict,
  role public.member_role not null,
  full_name text not null check (char_length(full_name) between 1 and 120),
  status public.member_status not null default 'active',
  deactivated_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hospital_id, user_id)
);
create index hospital_members_user_status_idx on public.hospital_members (user_id, status);

create table public.specialties (
  code text primary key check (char_length(code) <= 200),
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.specialties (code, sort_order) values
  ('general_medicine', 10), ('pediatrics', 20), ('gynecology', 30), ('orthopedics', 40),
  ('cardiology', 50), ('dermatology', 60), ('ent', 70), ('ophthalmology', 80),
  ('dentistry', 90), ('psychiatry', 100), ('general_surgery', 110), ('other', 999);

create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  member_id uuid unique references public.hospital_members on delete restrict,
  full_name text not null check (char_length(full_name) between 1 and 120),
  name_local jsonb,
  specialty_code text references public.specialties on delete restrict,
  specialty_other text check (char_length(specialty_other) <= 80),
  qualification text check (char_length(qualification) <= 200),
  registration_no text check (char_length(registration_no) <= 200),
  late_arrival_gap smallint check (late_arrival_gap between 0 and 20),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (specialty_other is null or specialty_code = 'other'),
  check (specialty_code is distinct from 'other' or specialty_other is not null)
);
create index doctors_hospital_idx on public.doctors (hospital_id);
create index doctors_specialty_idx on public.doctors (specialty_code);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  code text not null unique check (code ~ '^[0-9A-HJKMNP-TV-Z]{8}$'),
  link_token text not null unique check (char_length(link_token) <= 200),
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) <= 200 and email = lower(email)),
  role public.member_role not null check (role <> 'owner'),
  doctor_id uuid references public.doctors on delete restrict,
  status public.invite_status not null default 'pending',
  expires_at timestamptz not null default now() + interval '7 days',
  invited_by uuid not null references public.hospital_members on delete restrict,
  accepted_by uuid references auth.users on delete restrict,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index invites_one_pending_idx on public.invites (hospital_id, email) where status = 'pending';
create index invites_hospital_idx on public.invites (hospital_id);
create index invites_doctor_idx on public.invites (doctor_id);
create index invites_invited_by_idx on public.invites (invited_by);
create index invites_accepted_by_idx on public.invites (accepted_by);

create table public.audit_log (
  id bigint generated always as identity primary key,
  hospital_id uuid not null references public.hospitals on delete restrict,
  table_name text not null,
  row_id uuid not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  changes jsonb not null,
  actor_user_id uuid references auth.users on delete restrict,
  at timestamptz not null default now()
);
create index audit_log_row_idx on public.audit_log (hospital_id, table_name, row_id);
create index audit_log_actor_idx on public.audit_log (actor_user_id);

create trigger set_updated_at before update on public.hospitals
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.hospital_members
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.doctors
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.invites
  for each row execute function private.set_updated_at();

create trigger audit after insert or update or delete on public.hospitals
  for each row execute function private.audit();
create trigger audit after insert or update or delete on public.hospital_members
  for each row execute function private.audit();
create trigger audit after insert or update or delete on public.doctors
  for each row execute function private.audit();

create function private.keep_last_owner()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.role = 'owner' and old.status = 'active'
     and (tg_op = 'DELETE' or new.role <> 'owner' or new.status <> 'active')
     and not exists (
       select 1 from public.hospital_members
        where hospital_id = old.hospital_id and id <> old.id
          and role = 'owner' and status = 'active'
     ) then
    perform private.fail('last_owner');
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger keep_last_owner before update or delete on public.hospital_members
  for each row execute function private.keep_last_owner();

-- Row rule helpers. Rules run as the caller, so authenticated needs execute on
-- these; private isn't exposed by the Data API, so the app can't call them.
create function private.my_hospital_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.hospital_id
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid()) and m.status = 'active' and m.role <> 'display'
     and h.status in ('active', 'suspended')
$$;

create function private.my_display_hospital_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.hospital_id
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid()) and m.status = 'active' and m.role = 'display'
     and h.status in ('active', 'suspended')
$$;

create function private.my_role(p_hospital uuid)
returns public.member_role language sql stable security definer set search_path = '' as $$
  select m.role
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.hospital_id = p_hospital and m.user_id = (select auth.uid()) and m.status = 'active'
     and h.status in ('active', 'suspended')
$$;

create function private.my_admin_hospital_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.hospital_id
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid()) and m.status = 'active' and m.role in ('owner', 'admin')
     and h.status in ('active', 'suspended')
$$;

create function private.require_role(p_hospital uuid, p_roles public.member_role[])
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  v_member uuid;
  v_role public.member_role;
  v_status public.hospital_status;
begin
  select m.id, m.role, h.status into v_member, v_role, v_status
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.hospital_id = p_hospital and m.user_id = auth.uid() and m.status = 'active';

  if v_member is null or v_role <> all (p_roles) then
    perform private.fail('not_allowed', null, '42501');
  end if;
  if v_status = 'closed' then perform private.fail('hospital_closed'); end if;
  if v_status = 'suspended' then perform private.fail('hospital_suspended'); end if;
  return v_member;
end $$;

create function private.staff_roles()
returns public.member_role[] language sql immutable set search_path = '' as $$
  select array['owner', 'admin', 'doctor', 'staff']::public.member_role[]
$$;

-- "That doctor" means the member linked to the doctor row, whatever their role.
create function private.require_doctor_or(p_doctor uuid, p_roles public.member_role[])
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  v_doctor public.doctors;
  v_member uuid;
begin
  select * into v_doctor from public.doctors where id = p_doctor;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;

  v_member := private.require_role(v_doctor.hospital_id, private.staff_roles());
  if v_doctor.member_id is distinct from v_member
     and private.my_role(v_doctor.hospital_id) <> all (p_roles) then
    perform private.fail('not_allowed', null, '42501');
  end if;
  return v_member;
end $$;

-- Row locks fail fast as busy instead of waiting out a stuck transaction.
create function private.lock_hospital(p_hospital uuid)
returns public.hospitals language plpgsql set search_path = '' set lock_timeout = '2s' as $$
declare
  v_row public.hospitals;
begin
  select * into v_row from public.hospitals where id = p_hospital for update;
  return v_row;
exception when lock_not_available or deadlock_detected then
  perform private.fail('busy');
end $$;

alter table public.hospitals enable row level security;
alter table public.hospital_members enable row level security;
alter table public.specialties enable row level security;
alter table public.doctors enable row level security;
alter table public.invites enable row level security;
alter table public.audit_log enable row level security;

create policy "members read their hospitals" on public.hospitals
  for select to authenticated using (id in (select private.my_hospital_ids()));
create policy "members read staff records" on public.hospital_members
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));
create policy "signed-in users read specialties" on public.specialties
  for select to authenticated using (true);
create policy "members read doctors" on public.doctors
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));
create policy "admins read invites" on public.invites
  for select to authenticated using (hospital_id in (select private.my_admin_hospital_ids()));
-- Note edits are kept here for the record, but owners and admins can't read notes.
create policy "admins read audit log" on public.audit_log
  for select to authenticated using (
    hospital_id in (select private.my_admin_hospital_ids())
    and table_name <> 'consultation_notes'
  );

-- Onboarding
create function public.create_hospital(
  p_name text, p_city text, p_phone text, p_i_am_doctor boolean, p_client_request_id uuid
)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_name text := private.clean_text(p_name, 'name', 120, true);
  v_city text := private.clean_text(p_city, 'city', 200, true);
  v_phone text := private.clean_phone(p_phone);
  v_owner_name text;
  v_hospital public.hospitals;
  v_member uuid;
begin
  if v_user is null then perform private.fail('not_allowed', null, '42501'); end if;
  if char_length(v_name) < 2 then perform private.fail('too_short:name'); end if;
  if p_client_request_id is null then perform private.fail('required:client_request_id'); end if;

  select * into v_hospital from public.hospitals
   where created_by = v_user and client_request_id = p_client_request_id;
  if found then return v_hospital; end if;

  if (select count(*) from public.hospitals
       where created_by = v_user and verification_status <> 'verified' and status <> 'closed') >= 3 then
    perform private.fail('too_many_unverified_hospitals');
  end if;
  perform private.hit('create_hospital', 3, interval '1 day');

  insert into public.hospitals (name, city, phone, created_by, client_request_id)
  values (v_name, v_city, v_phone, v_user, p_client_request_id)
  on conflict (created_by, client_request_id) do nothing
  returning * into v_hospital;

  if not found then
    select * into v_hospital from public.hospitals
     where created_by = v_user and client_request_id = p_client_request_id;
    return v_hospital;
  end if;

  -- Sign-up metadata is display data here, never used for access.
  select coalesce(
           private.clean_text(left(raw_user_meta_data ->> 'full_name', 120), 'full_name', 120),
           split_part(email, '@', 1)
         )
    into v_owner_name from auth.users where id = v_user;

  insert into public.hospital_members (hospital_id, user_id, role, full_name)
  values (v_hospital.id, v_user, 'owner', v_owner_name)
  returning id into v_member;

  if coalesce(p_i_am_doctor, false) then
    insert into public.doctors (hospital_id, member_id, full_name)
    values (v_hospital.id, v_member, v_owner_name);
  end if;
  return v_hospital;
end $$;

-- Invites
create function private.new_link_token()
returns text language sql volatile set search_path = '' as $$
  select rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=')
$$;

create function public.invite_create(p_hospital uuid, p_full_name text, p_email text, p_role public.member_role)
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
    insert into public.doctors (hospital_id, full_name) values (p_hospital, v_name)
    returning id into v_doctor;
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

create function public.invite_revoke(p_invite uuid)
returns public.invites language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.invites;
begin
  select * into v_invite from public.invites where id = p_invite;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_role(v_invite.hospital_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  update public.invites set status = 'revoked' where id = p_invite and status = 'pending'
  returning * into v_invite;
  if not found then perform private.fail('status_changed'); end if;
  return v_invite;
end $$;

create function public.invite_renew(p_invite uuid)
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
      return v_invite;
    exception when unique_violation then
      null;  -- code collision: try another
    end;
  end loop;
end $$;

create function public.invite_preview(p_link_token text)
returns table (hospital_name text, role public.member_role)
language sql stable security definer set search_path = '' as $$
  select h.name, i.role
    from public.invites i
    join public.hospitals h on h.id = i.hospital_id
   where i.link_token = p_link_token and i.status = 'pending'
     and i.expires_at > now() and h.status = 'active'
$$;

-- Takes the typed code or the link token. Failures return instead of raising,
-- because a raised error would roll back the wrong-attempt counter.
create function public.invite_accept(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_key text := btrim(coalesce(p_code, ''));
  v_invite public.invites;
  v_email text;
  v_hospital public.hospitals;
  v_member uuid;
begin
  if v_user is null then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.check_limit('invite_accept', 10, interval '1 hour');

  select lower(email) into v_email from auth.users where id = v_user;
  select * into v_invite from public.invites
   where (code = upper(replace(v_key, '-', '')) or link_token = v_key)
     and status = 'pending' and expires_at > now() and email = v_email;

  if not found then
    perform private.bump('invite_accept', interval '1 hour');
    return jsonb_build_object('ok', false, 'error', 'invite_invalid');
  end if;

  v_hospital := private.lock_hospital(v_invite.hospital_id);
  if v_hospital.status = 'closed' then perform private.fail('hospital_closed'); end if;
  if v_hospital.status = 'suspended' then perform private.fail('hospital_suspended'); end if;

  update public.invites
     set status = 'accepted', accepted_by = v_user, accepted_at = now()
   where id = v_invite.id and status = 'pending'
  returning * into v_invite;
  if not found then perform private.fail('status_changed'); end if;

  -- Someone who left and was invited back gets their old record again.
  insert into public.hospital_members (hospital_id, user_id, role, full_name)
  values (v_invite.hospital_id, v_user, v_invite.role, v_invite.full_name)
  on conflict (hospital_id, user_id) do update
    set role = case when public.hospital_members.status = 'active'
                    then public.hospital_members.role else excluded.role end,
        status = 'active',
        deactivated_at = null
  returning id into v_member;

  if v_invite.doctor_id is not null then
    update public.doctors set member_id = null
     where member_id = v_member and id <> v_invite.doctor_id;
    update public.doctors set member_id = v_member, is_active = true
     where id = v_invite.doctor_id;
  end if;

  return jsonb_build_object('ok', true, 'hospital_id', v_invite.hospital_id, 'member_id', v_member);
end $$;

-- Staff
create function private.refuse_if_booked(p_doctor uuid)
returns void language plpgsql set search_path = '' as $$
declare
  v_count integer := private.doctor_future_bookings(p_doctor);
begin
  if v_count > 0 then perform private.fail('doctor_has_bookings', v_count::text); end if;
end $$;

-- Common start for changing another member: caller's rights, then the hospital lock.
create function private.open_member(p_member uuid)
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
  v_caller := private.my_role(v_target.hospital_id);
  if v_caller is null or (v_target.role = 'owner' and v_caller <> 'owner') then
    perform private.fail('not_allowed', null, '42501');
  end if;
  return v_target;
end $$;

create function public.member_set_role(p_member uuid, p_role public.member_role)
returns public.hospital_members language plpgsql security definer set search_path = '' as $$
declare
  v_target public.hospital_members := private.open_member(p_member);
  v_doctor public.doctors;
begin
  if p_role is null or p_role = 'owner' then perform private.fail('invalid_role'); end if;
  if v_target.role = p_role then return v_target; end if;

  select * into v_doctor from public.doctors where member_id = p_member;
  if v_doctor.id is not null and v_doctor.is_active and p_role <> 'doctor' then
    perform private.refuse_if_booked(v_doctor.id);
  end if;

  update public.hospital_members set role = p_role where id = p_member returning * into v_target;

  if p_role = 'doctor' and v_doctor.id is null then
    insert into public.doctors (hospital_id, member_id, full_name)
    values (v_target.hospital_id, p_member, v_target.full_name);
  elsif p_role = 'doctor' then
    update public.doctors set is_active = true where id = v_doctor.id and not is_active;
  elsif p_role in ('staff', 'display') and v_doctor.id is not null then
    update public.doctors set is_active = false where id = v_doctor.id and is_active;
  end if;
  return v_target;
end $$;

create function public.member_deactivate(p_member uuid)
returns public.hospital_members language plpgsql security definer set search_path = '' as $$
declare
  v_target public.hospital_members := private.open_member(p_member);
  v_doctor uuid;
begin
  select id into v_doctor from public.doctors where member_id = p_member and is_active;
  if v_doctor is not null then perform private.refuse_if_booked(v_doctor); end if;

  update public.hospital_members set status = 'deactivated', deactivated_at = now()
   where id = p_member and status = 'active'
  returning * into v_target;
  if not found then perform private.fail('status_changed'); end if;

  update public.doctors set is_active = false where id = v_doctor;
  return v_target;
end $$;

create function public.member_make_owner(p_member uuid)
returns public.hospital_members language plpgsql security definer set search_path = '' as $$
declare
  v_target public.hospital_members;
begin
  select * into v_target from public.hospital_members where id = p_member;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;

  perform private.require_role(v_target.hospital_id, array['owner']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  perform private.lock_hospital(v_target.hospital_id);
  perform private.require_role(v_target.hospital_id, array['owner']::public.member_role[]);

  update public.hospital_members set role = 'owner'
   where id = p_member and status = 'active'
  returning * into v_target;
  if not found then perform private.fail('status_changed'); end if;
  return v_target;
end $$;

create function public.member_update_self(p_hospital uuid, p_full_name text)
returns public.hospital_members language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles() || 'display'::public.member_role);
  v_row public.hospital_members;
begin
  perform private.hit('write', 120, interval '1 minute');
  update public.hospital_members
     set full_name = private.clean_text(p_full_name, 'full_name', 120, true)
   where id = v_member
  returning * into v_row;
  return v_row;
end $$;

create function public.member_touch(p_hospital uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles() || 'display'::public.member_role);
begin
  update public.hospital_members set last_seen_at = now() where id = v_member;
end $$;

create function public.set_i_am_doctor(p_hospital uuid, p_on boolean)
returns public.doctors language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, array['owner', 'admin']::public.member_role[]);
  v_doctor public.doctors;
begin
  perform private.hit('write', 120, interval '1 minute');
  select * into v_doctor from public.doctors where member_id = v_member;

  if p_on and v_doctor.id is null then
    insert into public.doctors (hospital_id, member_id, full_name)
    select p_hospital, v_member, full_name from public.hospital_members where id = v_member
    returning * into v_doctor;
  elsif v_doctor.id is not null and v_doctor.is_active is distinct from p_on then
    if not p_on then perform private.refuse_if_booked(v_doctor.id); end if;
    update public.doctors set is_active = p_on where id = v_doctor.id returning * into v_doctor;
  end if;
  return v_doctor;
end $$;

-- Hospital. Only keys present in p_fields change.
create function private.clean_local_names(p_value jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_key text;
  v_out jsonb := '{}';
begin
  if p_value is null or p_value = 'null'::jsonb then return null; end if;
  if jsonb_typeof(p_value) <> 'object' then perform private.fail('invalid_name_local'); end if;
  for v_key in select jsonb_object_keys(p_value) loop
    if v_key not in ('hi', 'mr') then perform private.fail('invalid_name_local'); end if;
    v_out := v_out || jsonb_build_object(v_key, private.clean_text(p_value ->> v_key, 'name_local', 120, true));
  end loop;
  return v_out;
end $$;

create function public.hospital_update(p_hospital uuid, p_fields jsonb)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_row public.hospitals;
  v_old_window smallint;
  v_key text;
begin
  perform private.require_role(p_hospital, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  v_row := private.lock_hospital(p_hospital);
  v_old_window := v_row.booking_window_days;

  for v_key in select jsonb_object_keys(p_fields) loop
    case v_key
      when 'name' then v_row.name := private.clean_text(p_fields ->> v_key, 'name', 120, true);
      when 'name_local' then v_row.name_local := private.clean_local_names(p_fields -> v_key);
      when 'city' then v_row.city := private.clean_text(p_fields ->> v_key, 'city', 200, true);
      when 'phone' then v_row.phone := private.clean_phone(p_fields ->> v_key);
      when 'type' then v_row.type := (p_fields ->> v_key)::public.hospital_type;
      when 'address_line' then v_row.address_line := private.clean_text(p_fields ->> v_key, 'address_line', 300);
      when 'state' then v_row.state := private.clean_text(p_fields ->> v_key, 'state', 200);
      when 'pin' then v_row.pin := private.clean_pin(p_fields ->> v_key, false);
      when 'logo_path' then
        v_row.logo_path := private.clean_text(p_fields ->> v_key, 'logo_path', 200);
        if v_row.logo_path is not null and v_row.logo_path not like p_hospital::text || '/%' then
          perform private.fail('invalid_path');
        end if;
      when 'time_zone' then
        v_row.time_zone := private.clean_text(p_fields ->> v_key, 'time_zone', 200, true);
        if not exists (select 1 from pg_catalog.pg_timezone_names where name = v_row.time_zone) then
          perform private.fail('invalid_time_zone');
        end if;
      when 'languages' then
        v_row.languages := array(select jsonb_array_elements_text(p_fields -> v_key));
        if cardinality(v_row.languages) = 0 or not v_row.languages <@ array['en', 'hi', 'mr'] then
          perform private.fail('invalid_languages');
        end if;
      when 'booking_window_days' then
        v_row.booking_window_days := private.latin_digits(p_fields ->> v_key)::smallint;
        if v_row.booking_window_days not between 1 and 90 then
          perform private.fail('invalid_booking_window');
        end if;
      when 'late_arrival_gap' then
        v_row.late_arrival_gap := private.latin_digits(p_fields ->> v_key)::smallint;
        if v_row.late_arrival_gap not between 0 and 20 then
          perform private.fail('invalid_late_arrival_gap');
        end if;
      else
        perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;

  update public.hospitals set
    name = v_row.name, name_local = v_row.name_local, city = v_row.city, phone = v_row.phone,
    type = v_row.type, address_line = v_row.address_line, state = v_row.state, pin = v_row.pin,
    logo_path = v_row.logo_path, time_zone = v_row.time_zone, languages = v_row.languages,
    booking_window_days = v_row.booking_window_days, late_arrival_gap = v_row.late_arrival_gap
  where id = p_hospital
  returning * into v_row;

  if v_row.booking_window_days <> v_old_window then
    perform private.generate_sessions(p_hospital);
  end if;
  return v_row;
end $$;

create function public.submit_verification(p_hospital uuid, p_doc_path text)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_path text := private.clean_text(p_doc_path, 'doc_path', 200, true);
  v_row public.hospitals;
begin
  perform private.require_role(p_hospital, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  if v_path not like p_hospital::text || '/%' then perform private.fail('invalid_path'); end if;

  update public.hospitals set verification_doc_path = v_path, verification_status = 'pending'
   where id = p_hospital
  returning * into v_row;
  return v_row;
end $$;

create function public.hospital_close(p_hospital uuid, p_confirm_name text)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_row public.hospitals;
begin
  perform private.require_role(p_hospital, array['owner']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  v_row := private.lock_hospital(p_hospital);

  if btrim(normalize(coalesce(p_confirm_name, ''), nfc)) <> v_row.name then
    perform private.fail('name_mismatch');
  end if;

  update public.hospitals set status = 'closed', closed_at = now(), closed_by = auth.uid()
   where id = p_hospital
  returning * into v_row;
  return v_row;
end $$;

-- Doctors
create function public.doctor_update(p_doctor uuid, p_fields jsonb)
returns public.doctors language plpgsql security definer set search_path = '' as $$
declare
  v_row public.doctors;
  v_key text;
begin
  perform private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  select * into v_row from public.doctors where id = p_doctor for update;

  for v_key in select jsonb_object_keys(p_fields) loop
    case v_key
      when 'full_name' then v_row.full_name := private.clean_text(p_fields ->> v_key, 'full_name', 120, true);
      when 'name_local' then v_row.name_local := private.clean_local_names(p_fields -> v_key);
      when 'specialty_code' then v_row.specialty_code := private.clean_text(p_fields ->> v_key, 'specialty_code', 200);
      when 'specialty_other' then v_row.specialty_other := private.clean_text(p_fields ->> v_key, 'specialty_other', 80);
      when 'qualification' then v_row.qualification := private.clean_text(p_fields ->> v_key, 'qualification', 200);
      when 'registration_no' then v_row.registration_no := private.clean_text(p_fields ->> v_key, 'registration_no', 200);
      when 'late_arrival_gap' then
        v_row.late_arrival_gap := private.latin_digits(p_fields ->> v_key)::smallint;
        if v_row.late_arrival_gap not between 0 and 20 then
          perform private.fail('invalid_late_arrival_gap');
        end if;
      when 'is_active' then
        v_row.is_active := (p_fields ->> v_key)::boolean;
        if not v_row.is_active then perform private.refuse_if_booked(p_doctor); end if;
      else
        perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;

  if v_row.specialty_code is not null
     and not exists (select 1 from public.specialties where code = v_row.specialty_code and is_active) then
    perform private.fail('invalid_specialty');
  end if;
  if (v_row.specialty_code = 'other' and v_row.specialty_other is null)
     or (v_row.specialty_code is distinct from 'other' and v_row.specialty_other is not null) then
    perform private.fail('invalid_specialty');
  end if;

  update public.doctors set
    full_name = v_row.full_name, name_local = v_row.name_local, specialty_code = v_row.specialty_code,
    specialty_other = v_row.specialty_other, qualification = v_row.qualification,
    registration_no = v_row.registration_no, late_arrival_gap = v_row.late_arrival_gap,
    is_active = v_row.is_active
  where id = p_doctor
  returning * into v_row;
  return v_row;
end $$;

grant select on public.hospitals, public.hospital_members, public.specialties,
  public.doctors, public.invites, public.audit_log to authenticated;
grant all on public.hospitals, public.hospital_members, public.specialties,
  public.doctors, public.invites, public.audit_log to service_role;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_hospital_ids(), private.my_display_hospital_ids(),
  private.my_admin_hospital_ids(), private.my_role(uuid) to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
grant execute on function public.invite_preview(text) to anon;
