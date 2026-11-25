import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { hospitalDay, useHospitalSchedule } from "@/hooks/use-doctor";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { AppError } from "@/lib/app-error";
import { HOLDING } from "@/lib/booking-rules";
import { todayBoardKey, todayBoardSessionKey, pastVisitsKey } from "@/lib/data-keys";
import { callRpc } from "@/lib/rpc";
import { supabase } from "@/lib/supabase";
import { sessionTopic, todayTopic } from "@/lib/topics";

// Today (06) and the Session Board (07), plan 18. One select feeds both screens; the
// queue order is the server's (priority_at is null, priority_at, queue_key). Patient
// data stays in memory: no meta.persist.

function throwIf(error: { message: string } | null) {
  if (error) throw new AppError("unknown", error.message);
}

const PATIENT_FIELDS = "id, full_name, gender, dob, age_years, age_recorded_on, phone, patient_code, preferred_language";

const BOARD_FIELDS = `id, doctor_id, session_date, start_time, end_time, name, status, token_limit, next_token, started_at, paused_at, ended_at,
       block:schedule_blocks(name),
       doctor:doctors!inner(id, full_name, specialty_code, specialty_other, chamber, consultation_fee),
       appointments(id, token, status, booking_code, priority_at, priority_reason, queue_key, is_late, checked_in_at, called_at, completed_at, visit_reason,
         patient:patients!inner(${PATIENT_FIELDS}))`;

async function fetchTodayBoard(hospitalId: string, day: string) {
  const { data, error } = await supabase
    .from("sessions")
    .select(
      BOARD_FIELDS,
    )
    .eq("hospital_id", hospitalId)
    .eq("session_date", day)
    .neq("status", "cancelled")
    .order("start_time");
  throwIf(error);
  return data ?? [];
}

export type BoardSession = Awaited<ReturnType<typeof fetchTodayBoard>>[number];
export type BoardRow = BoardSession["appointments"][number];
export type BoardStatus = "live" | "paused" | "upcoming" | "ended";

export const boardStatus = (session: Pick<BoardSession, "status">): BoardStatus =>
  session.status === "scheduled" ? "upcoming" : (session.status as BoardStatus);

// The server's call order for checked-in patients: priority first (by when marked),
// then queue_key; token breaks ties.
export function byCallOrder(a: BoardRow, b: BoardRow) {
  if ((a.priority_at == null) !== (b.priority_at == null)) return a.priority_at == null ? 1 : -1;
  if (a.priority_at && b.priority_at && a.priority_at !== b.priority_at) return a.priority_at < b.priority_at ? -1 : 1;
  const ka = Number(a.queue_key ?? a.token);
  const kb = Number(b.queue_key ?? b.token);
  return ka - kb || a.token - b.token;
}

const byToken = (a: BoardRow, b: BoardRow) => a.token - b.token;

export type SessionSummary = {
  status: BoardStatus;
  done: number;
  waiting: number;
  booked: number;
  notArrived: number;
  limit: number | null;
  nowServing: BoardRow | null;
  // Checked in (call order), then booked (token), then not here (token).
  nextInLine: BoardRow[];
  // Checked in only, in call order: callOrder[0] is who Call Next calls.
  callOrder: BoardRow[];
};

export function summarise(session: BoardSession): SessionSummary {
  const rows = session.appointments ?? [];
  const of = (status: string) => rows.filter((row) => row.status === status);
  const callOrder = of("checked_in").sort(byCallOrder);
  return {
    status: boardStatus(session),
    done: of("completed").length,
    waiting: callOrder.length,
    booked: rows.filter((row) => HOLDING.includes(row.status)).length,
    notArrived: of("booked").length,
    limit: session.token_limit,
    nowServing: rows.find((row) => row.status === "in_consultation") ?? null,
    nextInLine: [...callOrder, ...of("booked").sort(byToken), ...of("skipped").sort(byToken)],
    callOrder,
  };
}

// By start time, then doctor; never by status, so a card stays put when its session is
// started, paused or ended (plan 25). The status chips filter.
export function sortSessions(sessions: BoardSession[]) {
  return [...sessions].sort(
    (a, b) => a.start_time.localeCompare(b.start_time) || a.doctor.full_name.localeCompare(b.doctor.full_name),
  );
}

// A doctor runs one session at a time (plan 25, the server's doctor_busy): their other
// session that day still live or paused, if any.
export function doctorBusyWith(sessions: BoardSession[], session: BoardSession) {
  return (
    sessions.find(
      (other) =>
        other.id !== session.id &&
        other.doctor_id === session.doctor_id &&
        other.session_date === session.session_date &&
        (other.status === "live" || other.status === "paused"),
    ) ?? null
  );
}

// Every session today with its doctor and bookings, refetched on the today topic.
export function useTodayBoard(hospitalId: string | undefined) {
  const schedule = useHospitalSchedule(hospitalId);
  const timeZone = schedule.data?.time_zone;
  const day = timeZone ? hospitalDay(timeZone) : undefined;
  const query = useQuery({
    queryKey: todayBoardKey(hospitalId, day),
    queryFn: () => fetchTodayBoard(hospitalId as string, day as string),
    enabled: Boolean(hospitalId && day),
  });
  useLiveUpdates(hospitalId ? todayTopic(hospitalId) : null);
  return { ...query, isLoading: query.isLoading || schedule.isLoading, timeZone, day };
}

// Any day's sessions (plan 24: Today's date strip). Today uses the same key as
// useTodayBoard, so it shares its cache and live updates.
export function useDaySessions(hospitalId: string | undefined, day: string | undefined) {
  return useQuery({
    queryKey: todayBoardKey(hospitalId, day),
    queryFn: () => fetchTodayBoard(hospitalId as string, day as string),
    enabled: Boolean(hospitalId && day),
  });
}

// One session by id, any date (plan 21): the board for a later day (07e) or a past one
// (07d). Under the today-board key, so every queue invalidation refreshes it too.
async function fetchBoardSession(sessionId: string) {
  const { data, error } = await supabase.from("sessions").select(BOARD_FIELDS).eq("id", sessionId).maybeSingle();
  throwIf(error);
  if (!data) throw new AppError("not_found");
  return data;
}

export function useBoardSession(hospitalId: string | undefined, sessionId: string | undefined) {
  const query = useQuery({
    queryKey: todayBoardSessionKey(sessionId),
    queryFn: () => fetchBoardSession(sessionId as string),
    enabled: Boolean(sessionId),
  });
  // Every change to this session's bookings, whatever its date (sessionTopic).
  useLiveUpdates(hospitalId && sessionId ? sessionTopic(hospitalId, sessionId) : null);
  return query;
}

// Re-renders once a minute, for "4 min" and "Paused 12 min ago".
export function useMinuteTick() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export const minutesSince = (iso: string | null, now: Date) =>
  iso ? Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000)) : 0;

export const startSession = (sessionId: string) => callRpc("session_start", { p_session: sessionId });
export const pauseSession = (sessionId: string) => callRpc("session_pause", { p_session: sessionId });
export const resumeSession = (sessionId: string) => callRpc("session_resume", { p_session: sessionId });
// Finishes whoever is with the doctor and calls the next patient, in one transaction.
// p_finish_current: false prevents double-finish when two phones tap Call Next simultaneously.
// The called patient must complete their visit via Checkout, which marks them done separately.
export const callNext = (sessionId: string) => callRpc("call_next", { p_session: sessionId, p_finish_current: false });
export const markDone = (appointmentId: string) => callRpc("mark_done", { p_appointment: appointmentId });
export const markNotHere = (appointmentId: string) => callRpc("mark_not_here", { p_appointment: appointmentId });
export const returnToQueue = (appointmentId: string) => callRpc("return_to_queue", { p_appointment: appointmentId });
// The doctor's note; only that doctor may write it (plan 19: saved when the visit closes).
export const saveNote = (appointmentId: string, body: string) =>
  callRpc("note_save", { p_appointment: appointmentId, p_body: body });
// 18: waiting patients move to another session today (they go first), or are not seen.
export const endSession = (sessionId: string, moveTo?: string | null) =>
  callRpc("session_end", {
    p_session: sessionId,
    p_waiting_action: moveTo ? "move" : "not_seen",
    p_move_to_session: moveTo ?? undefined,
  });

// End Session's suggestion: the doctor's next session today that is still to come.
export function nextSessionToday(sessions: BoardSession[], session: BoardSession, now: string) {
  return (
    sessions
      .filter(
        (other) =>
          other.id !== session.id &&
          other.doctor_id === session.doctor_id &&
          other.status === "scheduled" &&
          other.start_time >= session.start_time &&
          other.end_time.slice(0, 5) > now,
      )
      .sort((a, b) => a.start_time.localeCompare(b.start_time))[0] ?? null
  );
}

// "3 past visits": completed visits before today (plan 19, Now seeing).
export function usePastVisits(patientId: string | undefined, today: string | undefined) {
  return useQuery({
    queryKey: pastVisitsKey(patientId, today),
    queryFn: async () => {
      const { count, error } = await supabase
        .from("appointments")
        .select("id, session:sessions!inner(session_date)", { count: "exact", head: true })
        .eq("patient_id", patientId as string)
        .eq("status", "completed")
        .lt("session.session_date", today as string);
      throwIf(error);
      return count ?? 0;
    },
    enabled: Boolean(patientId && today),
  });
}
