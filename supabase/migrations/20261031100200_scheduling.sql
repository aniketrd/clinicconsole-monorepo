-- Weekly blocks, dated sessions, the session generator and scheduled jobs. See plan 04.

create table public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  doctor_id uuid not null references public.doctors on delete restrict,
  weekdays smallint[] not null check (cardinality(weekdays) > 0 and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  start_time time not null,
  end_time time not null,
  name text check (char_length(name) <= 200),
  token_limit smallint check (token_limit > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index schedule_blocks_hospital_idx on public.schedule_blocks (hospital_id);
create index schedule_blocks_doctor_idx on public.schedule_blocks (doctor_id);

-- is_custom: changed by hand for one date, so the block no longer rewrites it.
-- auto_cancelled: cancelled by a block change, so a later block change can bring
-- it back. A day cancelled on purpose stays cancelled.
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals on delete restrict,
  doctor_id uuid not null references public.doctors on delete restrict,
  block_id uuid references public.schedule_blocks on delete restrict,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  name text check (char_length(name) <= 200),
  token_limit smallint check (token_limit > 0),
  status public.session_status not null default 'scheduled',
  next_token integer not null default 1,
  is_custom boolean not null default false,
  auto_cancelled boolean not null default false,
  started_at timestamptz,
  ended_at timestamptz,
  cancel_note text check (char_length(cancel_note) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  unique (doctor_id, session_date, start_time)
);
create index sessions_hospital_date_idx on public.sessions (hospital_id, session_date);
create index sessions_block_date_idx on public.sessions (block_id, session_date);

create trigger set_updated_at before update on public.schedule_blocks
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.sessions
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.schedule_blocks
  for each row execute function private.audit();

alter table public.schedule_blocks enable row level security;
alter table public.sessions enable row level security;

create policy "members read schedule blocks" on public.schedule_blocks
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));
create policy "members read sessions" on public.sessions
  for select to authenticated using (hospital_id in (select private.my_hospital_ids()));

create function private.local_today(p_time_zone text)
returns date language sql stable set search_path = '' as $$
  select (now() at time zone p_time_zone)::date
$$;

create function private.hospital_today(p_hospital uuid)
returns date language sql stable security definer set search_path = '' as $$
  select private.local_today(time_zone) from public.hospitals where id = p_hospital
$$;

create function private.lock_session(p_session uuid)
returns public.sessions language plpgsql set search_path = '' set lock_timeout = '2s' as $$
declare
  v_row public.sessions;
begin
  select * into v_row from public.sessions where id = p_session for update;
  return v_row;
exception when lock_not_available or deadlock_detected then
  perform private.fail('busy');
end $$;

create function private.generate_sessions(p_hospital uuid, p_doctor uuid default null)
returns void language plpgsql set search_path = '' as $$
declare
  v_hospital public.hospitals;
  v_block public.schedule_blocks;
  v_from date;
  v_to date;
begin
  select * into v_hospital from public.hospitals where id = p_hospital;
  v_from := private.local_today(v_hospital.time_zone);
  v_to := v_from + v_hospital.booking_window_days;

  for v_block in
    select b.* from public.schedule_blocks b
      join public.doctors d on d.id = b.doctor_id
     where b.hospital_id = p_hospital and b.is_active and d.is_active
       and (p_doctor is null or b.doctor_id = p_doctor)
  loop
    update public.sessions s
       set status = 'scheduled', auto_cancelled = false, start_time = v_block.start_time,
           end_time = v_block.end_time, name = v_block.name, token_limit = v_block.token_limit
     where s.block_id = v_block.id and s.auto_cancelled and not s.is_custom
       and s.session_date between v_from and v_to
       and extract(isodow from s.session_date)::smallint = any (v_block.weekdays)
       and not exists (
         select 1 from public.sessions o
          where o.doctor_id = s.doctor_id and o.session_date = s.session_date
            and o.start_time = v_block.start_time and o.id <> s.id
       );

    insert into public.sessions (hospital_id, doctor_id, block_id, session_date, start_time, end_time, name, token_limit)
    select p_hospital, v_block.doctor_id, v_block.id, day::date,
           v_block.start_time, v_block.end_time, v_block.name, v_block.token_limit
      from generate_series(v_from::timestamp, v_to::timestamp, interval '1 day') day
     where extract(isodow from day)::smallint = any (v_block.weekdays)
       and not exists (
         select 1 from public.sessions s where s.block_id = v_block.id and s.session_date = day::date
       )
    on conflict (doctor_id, session_date, start_time) do nothing;
  end loop;
end $$;

-- Brings a block's empty future sessions in line with it. Each session is locked
-- and re-checked, so a booking landing at the same moment keeps its session.
create function private.sync_block_sessions(p_block public.schedule_blocks)
returns void language plpgsql set search_path = '' as $$
declare
  v_id uuid;
  v_session public.sessions;
  v_keep boolean;
begin
  for v_id in
    select id from public.sessions
     where block_id = p_block.id and status = 'scheduled'
       and session_date >= private.hospital_today(p_block.hospital_id)
     order by id
  loop
    v_session := private.lock_session(v_id);
    continue when v_session.status <> 'scheduled' or private.session_has_bookings(v_id);

    v_keep := p_block.is_active
      and extract(isodow from v_session.session_date)::smallint = any (p_block.weekdays)
      and (v_session.is_custom or v_session.start_time = p_block.start_time);

    if not v_keep then
      update public.sessions set status = 'cancelled', auto_cancelled = true where id = v_id;
    elsif not v_session.is_custom then
      update public.sessions
         set end_time = p_block.end_time, name = p_block.name, token_limit = p_block.token_limit
       where id = v_id;
    end if;
  end loop;
end $$;

create function public.block_save(
  p_doctor uuid, p_weekdays smallint[], p_start_time time, p_end_time time,
  p_name text default null, p_token_limit smallint default null, p_block uuid default null
)
returns public.schedule_blocks language plpgsql security definer set search_path = '' as $$
declare
  v_name text := private.clean_text(p_name, 'name', 200);
  v_hospital uuid;
  v_block public.schedule_blocks;
begin
  perform private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  select hospital_id into v_hospital from public.doctors where id = p_doctor;

  if p_weekdays is null or cardinality(p_weekdays) = 0
     or not p_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[] then
    perform private.fail('invalid_weekdays');
  end if;
  if p_start_time is null or p_end_time is null or p_end_time <= p_start_time then
    perform private.fail('invalid_times');
  end if;
  if p_token_limit is not null and p_token_limit < 1 then
    perform private.fail('invalid_token_limit');
  end if;

  if p_block is null then
    insert into public.schedule_blocks (hospital_id, doctor_id, weekdays, start_time, end_time, name, token_limit)
    values (v_hospital, p_doctor, p_weekdays, p_start_time, p_end_time, v_name, p_token_limit)
    returning * into v_block;
  else
    update public.schedule_blocks
       set weekdays = p_weekdays, start_time = p_start_time, end_time = p_end_time,
           name = v_name, token_limit = p_token_limit
     where id = p_block and doctor_id = p_doctor and is_active
    returning * into v_block;
    if not found then perform private.fail('not_allowed', null, '42501'); end if;
    perform private.sync_block_sessions(v_block);
  end if;

  perform private.generate_sessions(v_hospital, p_doctor);
  return v_block;
end $$;

create function public.block_archive(p_block uuid)
returns public.schedule_blocks language plpgsql security definer set search_path = '' as $$
declare
  v_block public.schedule_blocks;
begin
  select * into v_block from public.schedule_blocks where id = p_block;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_doctor_or(v_block.doctor_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  update public.schedule_blocks set is_active = false where id = p_block returning * into v_block;
  perform private.sync_block_sessions(v_block);
  return v_block;
end $$;

create function public.session_change_day(
  p_session uuid, p_start_time time, p_end_time time, p_token_limit smallint default null
)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare
  v_session public.sessions;
begin
  select * into v_session from public.sessions where id = p_session;
  if not found then perform private.fail('not_allowed', null, '42501'); end if;
  perform private.require_doctor_or(v_session.doctor_id, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  if p_start_time is null or p_end_time is null or p_end_time <= p_start_time then
    perform private.fail('invalid_times');
  end if;
  if p_token_limit is not null and p_token_limit < 1 then
    perform private.fail('invalid_token_limit');
  end if;

  v_session := private.lock_session(p_session);
  if v_session.status <> 'scheduled' then perform private.fail('status_changed', v_session.status::text); end if;

  begin
    update public.sessions
       set start_time = p_start_time, end_time = p_end_time, token_limit = p_token_limit, is_custom = true
     where id = p_session and status = 'scheduled'
    returning * into v_session;
  exception when unique_violation then
    perform private.fail('session_conflict');
  end;
  return v_session;
end $$;

-- Runs every hour; each hospital is handled at its own local midnight.
create function private.job_generate_sessions()
returns void language plpgsql set search_path = '' as $$
declare
  v_hospital uuid;
begin
  for v_hospital in
    select id from public.hospitals
     where status = 'active' and extract(hour from now() at time zone time_zone) = 0
  loop
    perform private.generate_sessions(v_hospital);
  end loop;
end $$;

create function private.job_rate_limit_cleanup()
returns void language sql set search_path = '' as $$
  delete from private.rate_limits where expires_at < now()
$$;

grant select on public.schedule_blocks, public.sessions to authenticated;
grant all on public.schedule_blocks, public.sessions to service_role;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_hospital_ids(), private.my_display_hospital_ids(),
  private.my_admin_hospital_ids(), private.my_role(uuid), private.local_today(text) to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
grant execute on function public.invite_preview(text) to anon;

select cron.schedule('generate-sessions', '5 * * * *', 'select private.job_generate_sessions()');
select cron.schedule('close-stale-sessions', '55 * * * *', 'select private.job_close_stale_sessions()');
select cron.schedule('rate-limit-cleanup', '20 * * * *', 'select private.job_rate_limit_cleanup()');
