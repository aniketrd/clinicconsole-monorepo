-- Plan 15: "Last visit" is the latest completed visit on or before the hospital's
-- today, the same rule the app uses on Patients (11b). Same signature as before.

create or replace function private.possible_duplicates(
  p_hospital uuid, p_phone text, p_phonetic text, p_gender public.gender, p_age integer, p_exclude uuid default null
)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id, 'full_name', p.full_name, 'gender', p.gender,
           'age', private.age_of(p.dob, p.age_years, p.age_recorded_on),
           'patient_code', p.patient_code,
           'last_visit', (select max(s.session_date) from public.appointments a
                            join public.sessions s on s.id = a.session_id
                           where a.patient_id = p.id and a.status = 'completed'
                             and s.session_date <= private.hospital_today(p_hospital))
         )), '[]'::jsonb)
    from public.patients p
   where p.hospital_id = p_hospital and p.phone = p_phone and not p.is_archived
     and p.id is distinct from p_exclude
     and p.gender = p_gender
     and extensions.levenshtein(left(p.name_phonetic, 250), left(p_phonetic, 250))
         <= case when greatest(char_length(p.name_phonetic), char_length(p_phonetic)) <= 6 then 1 else 2 end
     and (
       p_age is null or private.age_of(p.dob, p.age_years, p.age_recorded_on) is null
       or abs(private.age_of(p.dob, p.age_years, p.age_recorded_on) - p_age) <= 3
     )
$$;
