import type { Database } from "@clinicconsole/db-types";
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import type { PatientQuery } from "@/components/patient/patient-format";
import { useDebounced } from "@/hooks/use-debounced";
import { hospitalDay, useHospitalSchedule } from "@/hooks/use-doctor";
import { AppError } from "@/lib/app-error";
import { callRpc } from "@/lib/rpc";
import {
  patientCountKey,
  patientsAzKey,
  patientsByPhoneKey,
  patientsKey,
  patientsSearchKey,
  patientKey,
  patientVisitsKey,
} from "@/lib/data-keys";
import { supabase } from "@/lib/supabase";

// Patients (plan 15). Read under the row rules; written only through patient_create and
// patient_update. Patient data is never saved on the phone (no meta.persist).

export type Patient = Database["public"]["Tables"]["patients"]["Row"];

// A–Z loads a page at a time as the list scrolls (plan 17); search returns at most 20.
export const PAGE_SIZE = 20;
const VISIT_LIMIT = 20;

function throwIf(error: { message: string } | null) {
  if (error) throw new AppError("unknown", error.message);
}

// "1,428 registered": patients who aren't archived.
export function usePatientCount(hospitalId: string | undefined) {
  return useQuery({
    queryKey: patientCountKey(hospitalId),
    queryFn: async () => {
      const { count, error } = await supabase
        .from("patients")
        .select("id", { count: "exact", head: true })
        .eq("hospital_id", hospitalId as string)
        .eq("is_archived", false);
      throwIf(error);
      return count ?? 0;
    },
    enabled: Boolean(hospitalId),
  });
}

// 11: every patient A to Z, a page at a time as the list scrolls (plan 17).
export function usePatientsAZ(hospitalId: string | undefined) {
  return useInfiniteQuery({
    queryKey: patientsAzKey(hospitalId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .eq("hospital_id", hospitalId as string)
        .eq("is_archived", false)
        .order("full_name")
        .order("id")
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      throwIf(error);
      return data ?? [];
    },
    getNextPageParam: (last, pages) => (last.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE),
    enabled: Boolean(hospitalId),
  });
}

// Latest completed visit on or before the hospital's today, per patient.
async function lastVisits(patientIds: string[], today: string) {
  if (patientIds.length === 0) return {};
  const { data, error } = await supabase
    .from("appointments")
    .select("patient_id, session:sessions!inner(session_date)")
    .in("patient_id", patientIds)
    .eq("status", "completed")
    .lte("session.session_date", today)
    // shortcut: newest first, so the row cap only drops visits older than 200 newer ones
    // in the same search; move to SQL (like possible_duplicates) if a family ever gets there.
    .order("completed_at", { ascending: false, nullsFirst: false });
  throwIf(error);
  const latest: Record<string, string> = {};
  for (const row of data ?? []) {
    const day = row.session.session_date;
    if (!latest[row.patient_id] || day > latest[row.patient_id]) latest[row.patient_id] = day;
  }
  return latest;
}

export type FoundPatient = Patient & { last_visit: string | null };

// 11b/11c and typed searches: a complete phone lists everyone on it (find_patients);
// anything else searches names, phone starts and Patient ID starts (search_patients,
// at most 20), once typing pauses. Results stay on screen while the next ones load.
export function usePatientSearch(hospitalId: string | undefined, query: PatientQuery) {
  const hospital = useHospitalSchedule(hospitalId);
  const timeZone = hospital.data?.time_zone;
  const typed = query.kind === "search" ? query.value : null;
  const settled = useDebounced(typed);
  const phone = query.kind === "phone" ? query.value : null;
  const value = phone ?? (typed === null ? null : settled);
  const result = useQuery({
    queryKey: patientsSearchKey(hospitalId, phone ? "phone" : typed ? "text" : undefined, value ?? undefined),
    queryFn: async (): Promise<FoundPatient[]> => {
      const found = phone
        ? await callRpc("find_patients", { p_hospital: hospitalId as string, p_query: phone })
        : await callRpc("search_patients", { p_hospital: hospitalId as string, p_query: value as string });
      // Only a phone search shows "Last visit" (11b), so only it loads visits.
      const visits: Record<string, string> = phone
        ? await lastVisits(
            found.map((patient) => patient.id),
            hospitalDay(timeZone as string),
          )
        : {};
      return found.map((patient) => ({ ...patient, last_visit: visits[patient.id] ?? null }));
    },
    enabled: Boolean(hospitalId && value && timeZone),
    placeholderData: keepPreviousData,
  });
  // Stale: the rows shown answer an earlier query (still typing, or the next search is in
  // flight). Screens narrow them locally until the answer for this query arrives.
  const stale = result.isPlaceholderData || (typed !== null && typed !== settled);
  return { ...result, stale };
}

// The Session Board and Bookings (28) filter rows already loaded. Typed text also asks the
// server for names that sound alike across scripts (search_patients, plan 17), so "Sunita"
// finds सुनीता. A row shows when it matches locally or is one of these. Stale answers (still
// typing) are ignored, so an earlier search never adds rows. At most 20 per hospital.
export function useSoundAlikeIds(hospitalId: string | undefined, query: PatientQuery) {
  const search = usePatientSearch(hospitalId, query.kind === "search" ? query : { kind: "empty" });
  const data = search.stale ? undefined : search.data;
  return useMemo(() => new Set((data ?? []).map((patient) => patient.id)), [data]);
}

export function usePatient(patientId: string | undefined) {
  return useQuery({
    queryKey: patientKey(patientId),
    queryFn: async () => {
      const { data, error } = await supabase.from("patients").select("*").eq("id", patientId as string).maybeSingle();
      throwIf(error);
      if (!data) throw new AppError("not_found");
      return data;
    },
    enabled: Boolean(patientId),
  });
}

// 19 Visits: newest session first, up to 20.
export function usePatientVisits(patientId: string | undefined) {
  return useQuery({
    queryKey: patientVisitsKey(patientId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select(
          "id, token, status, follow_up_of_id, session:sessions!inner(session_date, start_time, name, block:schedule_blocks(name)), doctor:doctors!inner(full_name, specialty_code)",
        )
        .eq("patient_id", patientId as string)
        .order("created_at", { ascending: false })
        .limit(50);
      throwIf(error);
      return (data ?? [])
        .sort(
          (a, b) =>
            b.session.session_date.localeCompare(a.session.session_date) ||
            b.session.start_time.localeCompare(a.session.start_time),
        )
        .slice(0, VISIT_LIMIT);
    },
    enabled: Boolean(patientId),
  });
}

export type PatientVisit = NonNullable<ReturnType<typeof usePatientVisits>["data"]>[number];

// 19 Others on this number.
export function usePatientsOnPhone(hospitalId: string | undefined, phone: string | undefined, excludeId: string) {
  return useQuery({
    queryKey: patientsByPhoneKey(hospitalId, phone),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .eq("hospital_id", hospitalId as string)
        .eq("phone", phone as string)
        .eq("is_archived", false)
        .order("full_name");
      throwIf(error);
      return data ?? [];
    },
    enabled: Boolean(hospitalId && phone),
    select: (rows) => rows.filter((row) => row.id !== excludeId),
  });
}

export type PossibleDuplicate = {
  id: string;
  full_name: string;
  gender: "male" | "female" | "other";
  age: number | null;
  patient_code: string;
  last_visit: string | null;
};

export type SaveResult =
  | { kind: "saved"; patient: Patient }
  | { kind: "existing"; patient: Patient }
  | { kind: "duplicates"; matches: PossibleDuplicate[] };

type SaveReply = { patient?: Patient; existing?: boolean; possible_duplicates?: PossibleDuplicate[] };

// patient_create / patient_update. Without confirmNew, a similar name on the number
// comes back as possible duplicates (19d) and nothing is written.
export async function savePatient(args: {
  hospitalId: string;
  patientId?: string;
  fields: Record<string, string | number | null>;
  confirmNew: boolean;
}): Promise<SaveResult> {
  const reply = (
    args.patientId
      ? await callRpc("patient_update", { p_patient: args.patientId, p_fields: args.fields, p_confirm_new: args.confirmNew })
      : await callRpc("patient_create", { p_hospital: args.hospitalId, p_fields: args.fields, p_confirm_new: args.confirmNew })
  ) as SaveReply;
  if (reply.possible_duplicates) return { kind: "duplicates", matches: reply.possible_duplicates };
  if (!reply.patient) throw new AppError("unknown");
  return { kind: reply.existing ? "existing" : "saved", patient: reply.patient };
}

// After a save: every patient list in this hospital, and the patient.
export function useRefreshPatients(hospitalId: string | undefined) {
  const queryClient = useQueryClient();
  return useCallback(
    (patientId?: string) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: patientsKey(hospitalId) }),
        patientId ? queryClient.invalidateQueries({ queryKey: patientKey(patientId) }) : null,
      ]),
    [queryClient, hospitalId],
  );
}
