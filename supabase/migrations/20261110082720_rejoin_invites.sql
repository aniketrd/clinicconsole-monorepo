-- Access removed (02c) and Rejoin Hospital (02d). See plan 09b.

-- The member's name at each hospital, for the You card on 02c and 02d.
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
  full_name text
)
language sql stable security definer set search_path = '' as $$
  select m.id, h.id, h.name, h.city, m.role, m.status, h.status, m.last_seen_at, m.full_name
    from public.hospital_members m
    join public.hospitals h on h.id = m.hospital_id
   where m.user_id = (select auth.uid())
   order by m.last_seen_at desc nulls last, h.name
$$;

-- Pending invites for the caller's sign-in email, only at hospitals where the caller
-- has a deactivated membership. Sign-up gives a session without confirming the email,
-- so this condition is what stops anyone from signing up with someone's address and
-- learning who invited them where. Never returns the code: 02d asks for it.
create function public.my_rejoin_invites()
returns table (
  invite_id uuid,
  hospital_id uuid,
  hospital_name text,
  hospital_city text,
  role public.member_role,
  invited_by text,
  expires_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select i.id, h.id, h.name, h.city, i.role, inviter.full_name, i.expires_at
    from public.invites i
    join public.hospitals h on h.id = i.hospital_id
    join public.hospital_members m
      on m.hospital_id = i.hospital_id and m.user_id = (select auth.uid()) and m.status = 'deactivated'
    left join public.hospital_members inviter on inviter.id = i.invited_by
   where i.status = 'pending'
     and i.expires_at > now()
     and h.status <> 'closed'
     and i.email = (select lower(u.email) from auth.users u where u.id = (select auth.uid()))
   order by i.created_at desc
$$;

revoke execute on function public.my_memberships(), public.my_rejoin_invites() from public, anon;
grant execute on function public.my_memberships(), public.my_rejoin_invites() to authenticated, service_role;
