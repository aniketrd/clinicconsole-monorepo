-- Plan 17: "starts with" searches on phone and Patient ID. The database collation
-- (en_US.UTF-8) keeps plain btree indexes from serving LIKE 'abc%', so these use
-- text_pattern_ops. Exact matches keep using the existing indexes.

create index patients_phone_prefix_idx on public.patients
  (hospital_id, phone text_pattern_ops) where not is_archived;
create index patients_code_prefix_idx on public.patients
  (hospital_id, patient_code text_pattern_ops) where not is_archived;
