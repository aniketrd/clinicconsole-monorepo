-- Plan 17: search patients as you type, by name (contains, and sound-alike across
-- scripts), the start of a phone number, or the start of a Patient ID. Replaces plan
-- 03's "names are never typed to search" (user, 14 Nov 2026).

create extension if not exists pg_trgm with schema extensions;

-- Include hospital_id in trigram indexes for efficient cross-hospital queries at scale.
create index patients_name_key_trgm_idx on public.patients
  using gin (hospital_id, name_key extensions.gin_trgm_ops) where not is_archived;
create index patients_name_phonetic_trgm_idx on public.patients
  using gin (hospital_id, name_phonetic extensions.gin_trgm_ops) where not is_archived;

-- Runs as definer because name matching needs private.phonetic_key; it checks the
-- caller's role first and reads only that hospital's patients. At most 20, A–Z.
create function public.search_patients(p_hospital uuid, p_query text)
returns setof public.patients language plpgsql stable security definer set search_path = '' as $$
declare
  v_raw text := btrim(translate(coalesce(p_query, ''), '०१२३४५६७८९', '0123456789'));
  v_compact text;
  v_digits text;
  v_name text;
  v_phonetic text;
begin
  perform private.require_role(p_hospital, private.staff_roles());
  if char_length(v_raw) > 120 then v_raw := left(v_raw, 120); end if;

  v_compact := upper(regexp_replace(v_raw, '[\s()+\-]', '', 'g'));
  -- Wildcards are text here, never patterns.
  v_name := replace(replace(private.name_key(v_raw), '%', ''), '_', '');

  if v_compact ~ '^[0-9]+$' then
    -- Digits: the start of a phone (a leading 91 or 0 dropped), or of a Patient ID.
    v_digits := v_compact;
    if char_length(v_digits) > 10 and left(v_digits, 2) = '91' then v_digits := substr(v_digits, 3); end if;
    if char_length(v_digits) > 10 and left(v_digits, 1) = '0' then v_digits := substr(v_digits, 2); end if;
    if char_length(v_digits) < 3 then return; end if;
    return query
      select p.* from public.patients p
       where p.hospital_id = p_hospital and not p.is_archived
         and (p.phone like v_digits || '%' or p.patient_code like v_compact || '%')
       order by p.full_name collate "und-x-icu"
       limit 20;
    return;
  end if;

  if char_length(v_name) < 2 then return; end if;
  v_phonetic := private.phonetic_key(v_raw);

  return query
    select p.* from public.patients p
     where p.hospital_id = p_hospital and not p.is_archived
       and (
         p.name_key like '%' || v_name || '%'
         or (char_length(v_phonetic) >= 2 and p.name_phonetic like '%' || v_phonetic || '%')
         or (v_compact ~ '^[0-9A-Z]{2,8}$' and p.patient_code like v_compact || '%')
       )
     order by p.full_name collate "und-x-icu"
     limit 20;
end $$;

grant execute on function public.search_patients(uuid, text) to authenticated, service_role;
