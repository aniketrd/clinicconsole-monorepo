-- Extensions, private schema, enums, shared helpers. See plan 04.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists fuzzystrmatch with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- Nothing new in public is reachable until a migration grants it.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.member_role as enum ('owner', 'admin', 'doctor', 'staff', 'display');
create type public.member_status as enum ('active', 'deactivated');
create type public.hospital_type as enum ('clinic', 'hospital', 'nursing_home');
create type public.hospital_status as enum ('active', 'suspended', 'closed');
create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type public.invite_status as enum ('pending', 'accepted', 'revoked');
create type public.session_status as enum ('scheduled', 'live', 'paused', 'ended', 'cancelled');
create type public.appointment_status as enum (
  'booked', 'checked_in', 'in_consultation', 'completed', 'cancelled',
  'no_show', 'not_seen', 'skipped', 'rescheduled'
);
create type public.gender as enum ('male', 'female', 'other');
create type public.cancel_reason as enum ('patient_request', 'doctor_unavailable', 'duplicate', 'other');
create type public.priority_reason as enum ('emergency', 'elderly', 'other');

-- Errors carry a code the app maps to a message, never submitted data.
create function private.fail(p_code text, p_detail text default null, p_state text default 'P0001')
returns void language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = p_state, message = p_code, detail = coalesce(p_detail, '');
end $$;

create function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Row id and hospital come from the row, so one function serves every audited table.
create function private.audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  v_new jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  v_row jsonb := case when tg_op = 'DELETE' then v_old else v_new end;
  v_changes jsonb;
begin
  select coalesce(jsonb_object_agg(k, jsonb_build_object('old', v_old -> k, 'new', v_new -> k)), '{}'::jsonb)
    into v_changes
    from (select jsonb_object_keys(v_old || v_new) as k) keys
   where k not in ('created_at', 'updated_at', 'last_seen_at', 'name_key', 'name_phonetic')
     and (v_old -> k) is distinct from (v_new -> k);

  if v_changes = '{}'::jsonb then
    return null;
  end if;

  insert into public.audit_log (hospital_id, table_name, row_id, action, changes, actor_user_id)
  values (
    coalesce(v_row ->> 'hospital_id', v_row ->> 'id')::uuid,
    tg_table_name,
    coalesce(v_row ->> 'appointment_id', v_row ->> 'id')::uuid,
    lower(tg_op),
    v_changes,
    auth.uid()
  );
  return null;
end $$;

-- Input cleaning. Every RPC validates through these, whatever the app checked.
create function private.latin_digits(p_value text)
returns text language sql immutable set search_path = '' as $$
  select translate(p_value, '०१२३४५६७८९', '0123456789')
$$;

create function private.clean_text(p_value text, p_field text, p_max integer, p_required boolean default false)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_text text := nullif(btrim(normalize(p_value, nfc)), '');
begin
  if v_text is null then
    if p_required then perform private.fail('required:' || p_field); end if;
    return null;
  end if;
  if char_length(v_text) > p_max then perform private.fail('too_long:' || p_field); end if;
  return v_text;
end $$;

create function private.clean_phone(p_value text, p_required boolean default true)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_digits text := regexp_replace(private.latin_digits(coalesce(p_value, '')), '[\s()+-]', '', 'g');
begin
  if v_digits = '' and not p_required then return null; end if;
  if char_length(v_digits) = 12 and left(v_digits, 2) = '91' then
    v_digits := substr(v_digits, 3);
  elsif char_length(v_digits) = 11 and left(v_digits, 1) = '0' then
    v_digits := substr(v_digits, 2);
  end if;
  if v_digits !~ '^[6-9][0-9]{9}$' then perform private.fail('invalid_phone'); end if;
  return v_digits;
end $$;

create function private.clean_pin(p_value text, p_required boolean default true)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_pin text := regexp_replace(private.latin_digits(coalesce(p_value, '')), '\s', '', 'g');
begin
  if v_pin = '' and not p_required then return null; end if;
  if v_pin !~ '^[0-9]{6}$' then perform private.fail('invalid_pin'); end if;
  return v_pin;
end $$;

create function private.clean_email(p_value text, p_required boolean default true)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_value, '')));
begin
  if v_email = '' and not p_required then return null; end if;
  if char_length(v_email) > 200 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform private.fail('invalid_email');
  end if;
  return v_email;
end $$;

-- Patient IDs and invite codes: 8 Crockford base32 characters (no I, L, O, U).
-- Bytes 6 to 8 of a v4 uuid are skipped because they hold fixed bits.
create function private.new_code()
returns text language plpgsql volatile set search_path = '' as $$
declare
  v_alphabet constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  v_bytes bytea := uuid_send(gen_random_uuid());
  v_index integer;
  v_code text := '';
begin
  foreach v_index in array array[0, 1, 2, 3, 4, 5, 9, 10] loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_index) & 31) + 1, 1);
  end loop;
  return v_code;
end $$;

-- Name keys. Immutable, so name_key can be a generated column.
create function private.name_key(p_name text)
returns text language sql immutable set search_path = '' as $$
  select lower(btrim(regexp_replace(
    translate(normalize(p_name, nfc), U&'\200C\200D', ''),
    '\s+', ' ', 'g'
  )))
$$;

create function private.translit_latin(p_text text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v_consonants constant jsonb := '{
    "क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"n","च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"n",
    "ट":"t","ठ":"th","ड":"d","ढ":"dh","ण":"n","त":"t","थ":"th","द":"d","ध":"dh","न":"n",
    "प":"p","फ":"ph","ब":"b","भ":"bh","म":"m","य":"y","र":"r","ल":"l","ळ":"l","व":"v",
    "श":"sh","ष":"sh","स":"s","ह":"h"}';
  v_vowels constant jsonb := '{
    "अ":"a","आ":"aa","इ":"i","ई":"ii","उ":"u","ऊ":"uu","ऋ":"ri","ए":"e","ऐ":"ai","ओ":"o","औ":"au","ऑ":"o"}';
  v_signs constant jsonb := '{
    "ा":"aa","ि":"i","ी":"ii","ु":"u","ू":"uu","ृ":"ri","े":"e","ै":"ai","ो":"o","ौ":"au","ॉ":"o","ॅ":"e"}';
  v_out text := '';
  v_char text;
  v_inherent boolean := false;  -- last consonant still carries its inherent a
begin
  foreach v_char in array regexp_split_to_array(p_text, '') loop
    if v_char = '़' then
      continue;  -- nukta
    elsif v_char = '्' then
      v_inherent := false;  -- virama
    elsif v_signs ? v_char then
      v_out := v_out || (v_signs ->> v_char);
      v_inherent := false;
    elsif v_char in ('ं', 'ँ') then
      v_out := v_out || case when v_inherent then 'a' else '' end || 'n';
      v_inherent := false;
    elsif v_char = 'ः' then
      v_out := v_out || case when v_inherent then 'a' else '' end || 'h';
      v_inherent := false;
    elsif v_consonants ? v_char then
      v_out := v_out || case when v_inherent then 'a' else '' end || (v_consonants ->> v_char);
      v_inherent := true;
    elsif v_vowels ? v_char then
      v_out := v_out || case when v_inherent then 'a' else '' end || (v_vowels ->> v_char);
      v_inherent := false;
    else
      v_out := v_out || v_char;  -- a word-final inherent a is dropped here
      v_inherent := false;
    end if;
  end loop;
  return v_out;
end $$;

create function private.phonetic_key(p_name text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v_key text := private.translit_latin(translate(normalize(p_name, nfc), U&'\200C\200D', ''));
begin
  v_key := regexp_replace(lower(v_key), '[^a-z ]', '', 'g');
  v_key := replace(v_key, 'chh', 'ch');
  v_key := replace(v_key, 'ksh', 'x');
  v_key := replace(replace(v_key, 'ee', 'i'), 'ii', 'i');
  v_key := replace(replace(v_key, 'oo', 'u'), 'uu', 'u');
  v_key := replace(v_key, 'w', 'v');
  v_key := replace(replace(replace(v_key, 'bh', 'b'), 'dh', 'd'), 'th', 't');
  v_key := replace(replace(replace(v_key, 'kh', 'k'), 'gh', 'g'), 'ph', 'f');
  v_key := replace(v_key, 'z', 'j');
  v_key := regexp_replace(v_key, '([a-z])\1+', '\1', 'g');
  v_key := regexp_replace(v_key, 'y\M', 'i', 'g');
  return btrim(regexp_replace(v_key, '\s+', ' ', 'g'));
end $$;

-- Rate limits. A raised error rolls back its own transaction, so a counter that
-- must survive a failure (wrong invite codes) goes through check_limit and bump
-- from a function that returns normally.
create table private.rate_limits (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  expires_at timestamptz not null,
  primary key (user_id, action, window_start)
);
create index rate_limits_expires_at_idx on private.rate_limits (expires_at);

create function private.window_start(p_window interval)
returns timestamptz language sql stable set search_path = '' as $$
  select to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window))
$$;

create function private.bump(p_action text, p_window interval)
returns integer language plpgsql set search_path = '' as $$
declare
  v_hits integer;
begin
  insert into private.rate_limits (user_id, action, window_start, expires_at)
  values (auth.uid(), p_action, private.window_start(p_window), now() + p_window)
  on conflict (user_id, action, window_start)
  do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits;
end $$;

create function private.limit_reached(p_action text)
returns void language plpgsql set search_path = '' as $$
begin
  -- raise log survives the rollback; it holds no patient data.
  raise log 'rate_limited user=% action=%', auth.uid(), p_action;
  perform private.fail('rate_limited');
end $$;

create function private.check_limit(p_action text, p_max integer, p_window interval)
returns void language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from private.rate_limits
     where user_id = auth.uid() and action = p_action
       and window_start = private.window_start(p_window) and hits >= p_max
  ) then
    perform private.limit_reached(p_action);
  end if;
end $$;

create function private.hit(p_action text, p_max integer, p_window interval)
returns void language plpgsql set search_path = '' as $$
begin
  if private.bump(p_action, p_window) > p_max then
    perform private.limit_reached(p_action);
  end if;
end $$;

-- Read timeouts for the Data API role. Lock helpers set their own lock_timeout.
alter role authenticated set statement_timeout = '5s';
alter role authenticated set lock_timeout = '2s';
notify pgrst, 'reload config';

revoke execute on all functions in schema private from public, anon, authenticated;
