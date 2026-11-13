-- Doctors and schedules (plan 10): a chamber per doctor, a doctor's name edit renames
-- their staff record too, and weekly blocks are fixed parts (morning, afternoon,
-- evening), at most one active block per part per doctor.

alter table public.doctors add column chamber text check (char_length(chamber) <= 40);

-- Existing blocks get a part from their start time; a second active block in the same
-- part is archived (its empty future sessions are cancelled, booked ones are kept).
do $$
declare
  v_block public.schedule_blocks;
begin
  update public.schedule_blocks
     set name = case when start_time < '12:00' then 'morning'
                     when start_time < '17:00' then 'afternoon'
                     else 'evening' end
   where name is null or name not in ('morning', 'afternoon', 'evening');

  for v_block in
    select b.* from public.schedule_blocks b
     where b.is_active and exists (
       select 1 from public.schedule_blocks o
        where o.doctor_id = b.doctor_id and o.name = b.name and o.is_active
          and (o.created_at, o.id) < (b.created_at, b.id))
  loop
    update public.schedule_blocks set is_active = false where id = v_block.id returning * into v_block;
    perform private.sync_block_sessions(v_block);
  end loop;

  update public.sessions s set name = b.name
    from public.schedule_blocks b
   where s.block_id = b.id and s.name is distinct from b.name;
end $$;

alter table public.schedule_blocks
  add constraint schedule_blocks_part check (name in ('morning', 'afternoon', 'evening'));
create unique index schedule_blocks_one_per_part on public.schedule_blocks (doctor_id, name) where is_active;

create or replace function public.block_save(
  p_doctor uuid, p_weekdays smallint[], p_start_time time, p_end_time time,
  p_name text default null, p_token_limit smallint default null, p_block uuid default null
)
returns public.schedule_blocks language plpgsql security definer set search_path = '' as $$
declare
  v_hospital uuid;
  v_block public.schedule_blocks;
begin
  perform private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');
  select hospital_id into v_hospital from public.doctors where id = p_doctor;

  if p_name is null or p_name not in ('morning', 'afternoon', 'evening') then
    perform private.fail('invalid_part');
  end if;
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

  begin
    if p_block is null then
      insert into public.schedule_blocks (hospital_id, doctor_id, weekdays, start_time, end_time, name, token_limit)
      values (v_hospital, p_doctor, p_weekdays, p_start_time, p_end_time, p_name, p_token_limit)
      returning * into v_block;
    else
      update public.schedule_blocks
         set weekdays = p_weekdays, start_time = p_start_time, end_time = p_end_time,
             name = p_name, token_limit = p_token_limit
       where id = p_block and doctor_id = p_doctor and is_active
      returning * into v_block;
      if not found then perform private.fail('not_allowed', null, '42501'); end if;
      perform private.sync_block_sessions(v_block);
    end if;
  exception when unique_violation then
    perform private.fail('part_exists');
  end;

  perform private.generate_sessions(v_hospital, p_doctor);
  return v_block;
end $$;

create or replace function public.doctor_update(p_doctor uuid, p_fields jsonb)
returns public.doctors language plpgsql security definer set search_path = '' as $$
declare
  v_row public.doctors;
  v_old_name text;
  v_key text;
begin
  perform private.require_doctor_or(p_doctor, array['owner', 'admin']::public.member_role[]);
  perform private.hit('write', 120, interval '1 minute');

  select * into v_row from public.doctors where id = p_doctor for update;
  v_old_name := v_row.full_name;

  for v_key in select jsonb_object_keys(p_fields) loop
    case v_key
      when 'full_name' then v_row.full_name := private.clean_text(p_fields ->> v_key, 'full_name', 120, true);
      when 'name_local' then v_row.name_local := private.clean_local_names(p_fields -> v_key);
      when 'specialty_code' then v_row.specialty_code := private.clean_text(p_fields ->> v_key, 'specialty_code', 200);
      when 'specialty_other' then v_row.specialty_other := private.clean_text(p_fields ->> v_key, 'specialty_other', 80);
      when 'qualification' then v_row.qualification := private.clean_text(p_fields ->> v_key, 'qualification', 200);
      when 'registration_no' then v_row.registration_no := private.clean_text(p_fields ->> v_key, 'registration_no', 200);
      when 'chamber' then v_row.chamber := private.clean_text(p_fields ->> v_key, 'chamber', 40);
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
    registration_no = v_row.registration_no, chamber = v_row.chamber,
    late_arrival_gap = v_row.late_arrival_gap, is_active = v_row.is_active
  where id = p_doctor
  returning * into v_row;

  -- One name for the person: Staff and the schedule show the same (plan 10).
  if v_row.member_id is not null and v_row.full_name is distinct from v_old_name then
    update public.hospital_members set full_name = v_row.full_name where id = v_row.member_id;
  end if;
  return v_row;
end $$;
