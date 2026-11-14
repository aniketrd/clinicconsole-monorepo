import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { AppError } from "@/lib/app-error";
import { supabase } from "@/lib/supabase";

// Doctors, their weekly blocks and generated sessions (plan 10). Read under the row
// rules; written only through RPCs. Nothing here is saved on the phone.

export const PARTS = ["morning", "afternoon", "evening"] as const;
export type Part = (typeof PARTS)[number];

// Times a part starts with when it is first set up (user, 10 Nov 2026).
export const PART_DEFAULTS: Record<Part, { start: string; end: string }> = {
  morning: { start: "09:00", end: "13:00" },
  afternoon: { start: "14:00", end: "17:00" },
  evening: { start: "17:00", end: "20:00" },
};

// Appointments that hold a place in a session ("{booked}/{limit} booked"). The server
// counts the same ones toward the token limit (plan 16).
export const HOLDING = ["booked", "checked_in", "in_consultation", "skipped", "completed"];

function throwIf(error: { message: string } | null) {
  if (error) throw new AppError("unknown", error.message);
}

export function useDoctor(doctorId: string | undefined) {
  return useQuery({
    queryKey: ["doctor", doctorId],
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("*").eq("id", doctorId as string).single();
      throwIf(error);
      return data!;
    },
    enabled: Boolean(doctorId),
  });
}

// The doctor record behind a staff member (25c), if any.
export function useDoctorForMember(memberId: string | undefined) {
  return useQuery({
    queryKey: ["doctor-for-member", memberId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("id, specialty_code, specialty_other, chamber, is_active")
        .eq("member_id", memberId as string)
        .maybeSingle();
      throwIf(error);
      return data;
    },
    enabled: Boolean(memberId),
  });
}

export function useDoctorBlocks(doctorId: string | undefined) {
  return useQuery({
    queryKey: ["doctor-blocks", doctorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedule_blocks")
        .select("id, name, weekdays, start_time, end_time, token_limit")
        .eq("doctor_id", doctorId as string)
        .eq("is_active", true);
      throwIf(error);
      return data ?? [];
    },
    enabled: Boolean(doctorId),
  });
}

export type Block = NonNullable<ReturnType<typeof useDoctorBlocks>["data"]>[number];

export function useSpecialties() {
  return useQuery({
    queryKey: ["specialties"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("specialties")
        .select("code, sort_order")
        .eq("is_active", true)
        .order("sort_order");
      throwIf(error);
      return (data ?? []).map((row) => row.code);
    },
    staleTime: Infinity,
  });
}

// The hospital's today, booking window and default late-arrival gap.
export function useHospitalSchedule(hospitalId: string | undefined) {
  return useQuery({
    queryKey: ["hospital-schedule", hospitalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hospitals")
        .select("time_zone, booking_window_days, late_arrival_gap")
        .eq("id", hospitalId as string)
        .single();
      throwIf(error);
      return data!;
    },
    enabled: Boolean(hospitalId),
  });
}

// "YYYY-MM-DD" in the hospital's time zone, so days match the server's.
export function hospitalDay(timeZone: string, offsetDays = 0, now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  if (!offsetDays) return today;
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

async function fetchSessions(doctorId: string, from: string, to: string) {
  const { data, error } = await supabase
    .from("sessions")
    .select(
      "id, block_id, session_date, start_time, end_time, name, token_limit, next_token, status, is_custom, auto_cancelled, cancel_note, appointments(status)",
    )
    .eq("doctor_id", doctorId)
    .gte("session_date", from)
    .lte("session_date", to)
    .order("session_date")
    .order("start_time");
  throwIf(error);
  return (data ?? []).map(({ appointments, ...session }) => {
    const statuses = (appointments ?? []).map((row) => row.status as string);
    return {
      ...session,
      booked: statuses.filter((status) => HOLDING.includes(status)).length,
      rescheduled: statuses.filter((status) => status === "rescheduled").length,
      cancelledPatients: statuses.filter((status) => status === "cancelled").length,
    };
  });
}

export type DaySession = Awaited<ReturnType<typeof fetchSessions>>[number];

// One session for its details screen (30): with done and waiting counts, and its
// doctor, so a doctor's own tab can refuse someone else's session.
export function useDaySession(sessionId: string | undefined) {
  return useQuery({
    queryKey: ["day-session", sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sessions")
        .select(
          "id, doctor_id, block_id, session_date, start_time, end_time, name, token_limit, next_token, status, is_custom, auto_cancelled, cancel_note, appointments(status)",
        )
        .eq("id", sessionId as string)
        .maybeSingle();
      throwIf(error);
      if (!data) return null;
      const { appointments, ...session } = data;
      const statuses = (appointments ?? []).map((row) => row.status as string);
      return {
        ...session,
        booked: statuses.filter((status) => HOLDING.includes(status)).length,
        rescheduled: statuses.filter((status) => status === "rescheduled").length,
        cancelledPatients: statuses.filter((status) => status === "cancelled").length,
        done: statuses.filter((status) => status === "completed").length,
        waiting: statuses.filter((status) => status === "checked_in").length,
      };
    },
    enabled: Boolean(sessionId),
  });
}

// Sessions with counts between two hospital days, inclusive.
export function useDoctorSessions(doctorId: string | undefined, from: string | undefined, to: string | undefined) {
  return useQuery({
    queryKey: ["doctor-sessions", doctorId, from, to],
    queryFn: () => fetchSessions(doctorId as string, from as string, to as string),
    enabled: Boolean(doctorId && from && to),
  });
}

// "HH:MM" now in the hospital's time zone.
export function hospitalTime(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
}

// A cancelled session that hasn't ended yet can be restored for its date (22, 29).
export const canRestore = (session: DaySession, timeZone: string, now = new Date()) =>
  session.status === "cancelled" &&
  (session.session_date > hospitalDay(timeZone, 0, now) ||
    (session.session_date === hospitalDay(timeZone, 0, now) && session.end_time.slice(0, 5) > hospitalTime(timeZone, now)));

// A session's part: its name, else from its start (as the backfill did).
export const partOf = (session: DaySession): Part =>
  PARTS.includes(session.name as Part)
    ? (session.name as Part)
    : session.start_time < "12:00"
      ? "morning"
      : session.start_time < "17:00"
        ? "afternoon"
        : "evening";

// The session's end has passed in the hospital's time zone (plan 13): it can't change.
export const isPassed = (session: DaySession, timeZone: string, now = new Date()) => {
  const today = hospitalDay(timeZone, 0, now);
  return (
    session.session_date < today ||
    (session.session_date === today && session.end_time.slice(0, 5) <= hospitalTime(timeZone, now))
  );
};

// 22 can still change it: upcoming, live or paused before its end, or a restorable cancel.
export const canChange = (session: DaySession, timeZone: string, now = new Date()) =>
  (["scheduled", "live", "paused"].includes(session.status) && !isPassed(session, timeZone, now)) ||
  canRestore(session, timeZone, now);

// The patients holding a place in one session, in token order (22).
export function useSessionPatients(sessionId: string | undefined) {
  return useQuery({
    queryKey: ["session-patients", sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, token, status, patients(full_name, phone, gender, age_years)")
        .eq("session_id", sessionId as string)
        .in("status", ["booked", "checked_in", "skipped"])
        .order("token");
      throwIf(error);
      return data ?? [];
    },
    enabled: Boolean(sessionId),
  });
}

// After any schedule or doctor change.
export function useRefreshDoctor(doctorId: string | undefined) {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["doctor", doctorId] }),
        queryClient.invalidateQueries({ queryKey: ["doctor-blocks", doctorId] }),
        queryClient.invalidateQueries({ queryKey: ["doctor-sessions", doctorId] }),
        queryClient.invalidateQueries({ queryKey: ["doctor-for-member"] }),
        queryClient.invalidateQueries({ queryKey: ["session-patients"] }),
        queryClient.invalidateQueries({ queryKey: ["day-session"] }),
        queryClient.invalidateQueries({ queryKey: ["staff"] }),
        queryClient.invalidateQueries({ queryKey: ["memberships"] }),
      ]),
    [queryClient, doctorId],
  );
}
