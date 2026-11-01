-- Own memberships, and the missing rate limit on member_touch. See plan 06.

-- Row rules hide deactivated records, so a login can't otherwise tell "no hospital
-- yet" from "removed from every hospital", and a display login can't read its role.
-- Returns only the caller's own rows, so it needs no role check.
create function public.my_memberships()
returns table (
  member_id uuid,
  hospital_id uuid,
  hospital_name text,
  hospital_city text,
  role public.member_role,
  member_status public.member_status,
  hospital_status public.hospital_status,
  last_seen_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select m.id, h.id, h.name, h.city, m.role, m.status, h.status, m.last_seen_at
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid())
   order by m.last_seen_at desc nulls last, h.name
$$;

create or replace function public.member_touch(p_hospital uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_member uuid := private.require_role(p_hospital, private.staff_roles() || 'display'::public.member_role);
begin
  perform private.hit('write', 120, interval '1 minute');
  update public.hospital_members set last_seen_at = now() where id = v_member;
end $$;

revoke execute on function public.my_memberships() from public, anon;
grant execute on function public.my_memberships() to authenticated, service_role;
