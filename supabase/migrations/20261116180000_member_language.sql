-- Plan 28: the app follows the person's language, on any phone. The language is saved on
-- each staff record (one per hospital) and applied after sign-in; null means not saved yet
-- (the phone's choice is saved on first sign-in).

alter table public.hospital_members
  add column app_language text check (app_language in ('en', 'hi', 'mr'));

-- Your own staff record: full_name, phone and now app_language.
create or replace function public.member_update_self(p_hospital uuid, p_fields jsonb)
returns public.hospital_members language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles() || 'display'::public.member_role);
  v_row public.hospital_members;
  v_key text;
begin
  perform private.hit('write', 120, interval '1 minute');
  select * into v_row from public.hospital_members where id = v_member for update;

  for v_key in select jsonb_object_keys(coalesce(p_fields, '{}'::jsonb)) loop
    case v_key
      when 'full_name' then v_row.full_name := private.clean_text(p_fields ->> v_key, 'full_name', 120, true);
      when 'phone' then v_row.phone := private.clean_phone(p_fields ->> v_key, false);
      when 'app_language' then
        v_row.app_language := p_fields ->> v_key;
        if v_row.app_language is null or v_row.app_language not in ('en', 'hi', 'mr') then
          perform private.fail('invalid_language');
        end if;
      else perform private.fail('unknown_field:' || left(v_key, 40));
    end case;
  end loop;

  update public.hospital_members
     set full_name = v_row.full_name, phone = v_row.phone, app_language = v_row.app_language
   where id = v_member
  returning * into v_row;
  update public.doctors set full_name = v_row.full_name
   where member_id = v_member and full_name is distinct from v_row.full_name;
  return v_row;
end $$;

-- The caller's memberships, now with the saved language (applied at start-up, offline too).
drop function public.my_memberships();
create function public.my_memberships()
returns table (
  member_id uuid,
  hospital_id uuid,
  hospital_name text,
  hospital_city text,
  role public.member_role,
  member_status public.member_status,
  hospital_status public.hospital_status,
  last_seen_at timestamptz,
  full_name text,
  app_language text
)
language sql stable security definer set search_path = '' as $$
  select m.id, h.id, h.name, h.city, m.role, m.status, h.status, m.last_seen_at, m.full_name, m.app_language
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid())
   order by m.last_seen_at desc nulls last, h.name
$$;
revoke execute on function public.my_memberships() from public, anon;
grant execute on function public.my_memberships() to authenticated, service_role;
