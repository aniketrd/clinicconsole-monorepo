-- Hospital ID shown after registration, and optional address at sign-up. See plan 08.

-- PUN-CH: three letters of the city, then the initials of the first two words of
-- the name (or its first two letters). Devanagari is transliterated; gaps become X.
create function private.hospital_code_prefix(p_city text, p_name text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v_city text := upper(regexp_replace(private.translit_latin(coalesce(p_city, '')), '[^A-Za-z]', '', 'g'));
  v_words text[] := regexp_split_to_array(
    upper(btrim(regexp_replace(private.translit_latin(coalesce(p_name, '')), '[^A-Za-z]+', ' ', 'g'))), ' ');
  v_name text;
begin
  if cardinality(v_words) >= 2 then
    v_name := left(v_words[1], 1) || left(v_words[2], 1);
  else
    v_name := left(v_words[1], 2);
  end if;
  return rpad(left(v_city, 3), 3, 'X') || '-' || rpad(v_name, 2, 'X');
end $$;

-- Not a secret and never used for access, so random() is enough.
create function private.new_hospital_code(p_city text, p_name text)
returns text language sql volatile set search_path = '' as $$
  select private.hospital_code_prefix(p_city, p_name) || '-' || lpad(floor(random() * 10000)::int::text, 4, '0')
$$;

alter table public.hospitals add column code text;

do $$
declare
  v_row record;
begin
  for v_row in select id, city, name from public.hospitals loop
    loop
      update public.hospitals set code = private.new_hospital_code(v_row.city, v_row.name) where id = v_row.id;
      exit when not exists (
        select 1 from public.hospitals h
         where h.code = (select code from public.hospitals where id = v_row.id) and h.id <> v_row.id
      );
    end loop;
  end loop;
end $$;

alter table public.hospitals
  alter column code set not null,
  add constraint hospitals_code_key unique (code),
  add constraint hospitals_code_check check (code ~ '^[A-Z]{3}-[A-Z]{2}-[0-9]{4}$');

drop function public.create_hospital(text, text, text, boolean, uuid);

create function public.create_hospital(
  p_name text, p_city text, p_phone text, p_i_am_doctor boolean, p_client_request_id uuid,
  p_address_line text default null, p_state text default null, p_pin text default null
)
returns public.hospitals language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_name text := private.clean_text(p_name, 'name', 120, true);
  v_city text := private.clean_text(p_city, 'city', 200, true);
  v_phone text := private.clean_phone(p_phone);
  v_address text := private.clean_text(p_address_line, 'address_line', 300);
  v_state text := private.clean_text(p_state, 'state', 200);
  v_pin text := private.clean_pin(p_pin, false);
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

  loop
    begin
      insert into public.hospitals (name, city, phone, address_line, state, pin, code, created_by, client_request_id)
      values (v_name, v_city, v_phone, v_address, v_state, v_pin, private.new_hospital_code(v_city, v_name),
              v_user, p_client_request_id)
      on conflict (created_by, client_request_id) do nothing
      returning * into v_hospital;
      exit;
    exception when unique_violation then
      null;  -- code clash: try another
    end;
  end loop;

  if v_hospital.id is null then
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

revoke execute on function private.hospital_code_prefix(text, text), private.new_hospital_code(text, text)
  from public, anon, authenticated;
revoke execute on function public.create_hospital(text, text, text, boolean, uuid, text, text, text) from public, anon;
grant execute on function public.create_hospital(text, text, text, boolean, uuid, text, text, text) to authenticated, service_role;
