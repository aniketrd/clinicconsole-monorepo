import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { HOLDING } from "@/hooks/use-doctor";
import { AppError } from "@/lib/app-error";
import { callRpc } from "@/lib/rpc";
import { supabase } from "@/lib/supabase";

// Booking (plan 16). Reads under the row rules; writes through book_appointment,
// reschedule_appointment, cancel_appointment and check_in. Nothing is saved on the phone.

function throwIf(error: { message: string } | null) {
  if (error) throw new AppError("unknown", error.message);
}

const PATIENT_FIELDS = "id, full_name, gender, dob, age_years, age_recorded_on, phone, patient_code, preferred_language";
const DOCTOR_FIELDS = "id, full_name, specialty_code, specialty_other, chamber, consultation_fee";

// 12: active doctors, A–Z.
export function useBookableDoctors(hospitalId: string | undefined) {
  return useQuery({
    queryKey: ["bookable-doctors", hospitalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select(DOCTOR_FIELDS)
        .eq("hospital_id", hospitalId as string)
        .eq("is_active", true)
        .order("full_name");
      throwIf(error);
      return data ?? [];
    },
    enabled: Boolean(hospitalId),
  });
}

export type BookableDoctor = NonNullable<ReturnType<typeof useBookableDoctors>["data"]>[number];

async function fetchBooking(id: string) {
  const { data, error } = await supabase
    .from("appointments")
    .select(
      `id, token, status, booking_code, session_id, patient_id, doctor_id, rescheduled_to_id, follow_up_of_id,
       priority_at, priority_reason, priority_note, checked_in_at, called_at, completed_at, fee,
       events:appointment_events(action, at, to_status),
       payments(id, amount, method, status, recorded_at, recorded_by, recorder:hospital_members!recorded_by(full_name)),
       patient:patients!inner(${PATIENT_FIELDS}),
       doctor:doctors!inner(${DOCTOR_FIELDS}),
       session:sessions!inner(id, session_date, start_time, end_time, name, status, block:schedule_blocks(name))`,
    )
    .eq("id", id)
    .maybeSingle();
  throwIf(error);
  if (!data) throw new AppError("not_found");

  // Where a rescheduled booking went: its date and session, for "Moved to …".
  let movedTo: { id: string; session_date: string; start_time: string; name: string | null } | null = null;
  if (data.rescheduled_to_id) {
    const moved = await supabase
      .from("appointments")
      .select("id, session:sessions!inner(session_date, start_time, name)")
      .eq("id", data.rescheduled_to_id)
      .maybeSingle();
    throwIf(moved.error);
    if (moved.data) movedTo = { id: moved.data.id, ...moved.data.session };
  }
  // Plan 31: a booking is paid when it has a recorded payment (voided ones stay in history).
  const payment = (data.payments ?? []).find((row) => row.status === "recorded") ?? null;
  return { ...data, movedTo, payment };
}

// 13, 15, 12b: one booking with its patient, doctor and session.
export function useBooking(id: string | undefined) {
  return useQuery({
    queryKey: ["booking", id],
    queryFn: () => fetchBooking(id as string),
    enabled: Boolean(id),
  });
}

export type Booking = Awaited<ReturnType<typeof fetchBooking>>;

async function fetchDayBookings(hospitalId: string, day: string) {
  const { data, error } = await supabase
    .from("sessions")
    .select(
      `id, doctor_id, session_date, start_time, end_time, name, status, token_limit,
       doctor:doctors!inner(id, full_name, specialty_code, specialty_other),
       appointments(id, token, status, priority_at, patient:patients!inner(${PATIENT_FIELDS}))`,
    )
    .eq("hospital_id", hospitalId)
    .eq("session_date", day)
    .order("start_time");
  throwIf(error);
  return (data ?? [])
    .map((session) => {
      const rows = [...(session.appointments ?? [])].sort((a, b) => a.token - b.token);
      return {
        ...session,
        appointments: rows,
        booked: rows.filter((row) => HOLDING.includes(row.status)).length,
      };
    })
    .filter((session) => session.appointments.length > 0)
    .sort((a, b) => a.start_time.localeCompare(b.start_time) || a.doctor.full_name.localeCompare(b.doctor.full_name));
}

// 28: every session on a hospital day that has bookings, grouped, in token order.
export function useDayBookings(hospitalId: string | undefined, day: string | undefined) {
  return useQuery({
    queryKey: ["bookings", hospitalId, day],
    queryFn: () => fetchDayBookings(hospitalId as string, day as string),
    enabled: Boolean(hospitalId && day),
  });
}

export type DayBookingSession = Awaited<ReturnType<typeof fetchDayBookings>>[number];
export type DayBooking = DayBookingSession["appointments"][number];

// After any booking change: the booking, the day lists, the doctor's sessions and the
// patient's visits all move together.
export function useRefreshBookings() {
  const queryClient = useQueryClient();
  return useCallback(
    (patientId?: string) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["booking"] }),
        queryClient.invalidateQueries({ queryKey: ["bookings"] }),
        queryClient.invalidateQueries({ queryKey: ["today-board"] }),
        queryClient.invalidateQueries({ queryKey: ["doctor-sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["doctor-openings"] }),
        queryClient.invalidateQueries({ queryKey: ["day-session"] }),
        patientId ? queryClient.invalidateQueries({ queryKey: ["patient", patientId] }) : null,
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
      ]),
    [queryClient],
  );
}

// A walk-in (12d) books and checks in at once: checkInNow.
// A walk-in (12d) books and checks in at once; a follow-up (17, 10c) links to the visit.
export const bookAppointment = (
  sessionId: string,
  patientId: string,
  requestId: string,
  checkInNow = false,
  followUpOf?: string | null,
) =>
  callRpc("book_appointment", {
    p_session: sessionId,
    p_patient: patientId,
    p_client_request_id: requestId,
    p_check_in_now: checkInNow,
    p_follow_up_of: followUpOf ?? undefined,
  });

// 16 Mark Priority: Other needs a note (the server refuses it without one).
export const markPriority = (
  appointmentId: string,
  reason: "emergency" | "elderly" | "pregnancy" | "other",
  note: string | null,
) => callRpc("mark_priority", { p_appointment: appointmentId, p_reason: reason, p_note: note ?? undefined });

// 10c and 17: the doctor's note. Empty for owners and admins (their row rule hides notes).
export function useBookingNote(appointmentId: string | undefined) {
  return useQuery({
    queryKey: ["booking-note", appointmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("consultation_notes")
        .select("body")
        .eq("appointment_id", appointmentId as string)
        .maybeSingle();
      throwIf(error);
      return data?.body ?? null;
    },
    enabled: Boolean(appointmentId),
  });
}

export const rescheduleAppointment = (appointmentId: string, sessionId: string, requestId: string) =>
  callRpc("reschedule_appointment", {
    p_appointment: appointmentId,
    p_new_session: sessionId,
    p_client_request_id: requestId,
  });

export const cancelAppointment = (
  appointmentId: string,
  reason: "patient_request" | "doctor_unavailable" | "duplicate" | "other",
  note: string | null,
) => callRpc("cancel_appointment", { p_appointment: appointmentId, p_reason: reason, p_note: note ?? undefined });

export const checkIn = (appointmentId: string) => callRpc("check_in", { p_appointment: appointmentId });
export const undoCheckIn = (appointmentId: string) => callRpc("undo_check_in", { p_appointment: appointmentId });
// Plan 24: the fee for this visit (null = no fee).
// Plan 31: record a cash payment for the booking's fee (full amount; UPI later adds a method).
export const recordPayment = (appointmentId: string, amount: number, requestId: string) =>
  callRpc("record_payment", {
    p_appointment: appointmentId,
    p_amount: amount,
    p_method: "cash",
    // Cash has no reference; the generated type wants a string, the function takes null.
    p_reference: null as unknown as string,
    p_client_request_id: requestId,
  });

// Undo a payment with a reason; the payment stays in history as voided.
export const voidPayment = (paymentId: string, reason: "mistake" | "refunded" | "other", note: string | null) =>
  callRpc("void_payment", { p_payment: paymentId, p_reason: reason, p_note: note ?? (null as unknown as string) });

export const setFee = (appointmentId: string, fee: number | null) =>
  callRpc("set_fee", { p_appointment: appointmentId, p_fee: fee as number });
export const clearPriority = (appointmentId: string) => callRpc("clear_priority", { p_appointment: appointmentId });

// After duplicate_booking: the patient's active booking in that session, to open it.
export async function findActiveBooking(sessionId: string, patientId: string) {
  const { data, error } = await supabase
    .from("appointments")
    .select("id")
    .eq("session_id", sessionId)
    .eq("patient_id", patientId)
    .in("status", ["booked", "checked_in", "in_consultation", "skipped"])
    .maybeSingle();
  throwIf(error);
  return data?.id ?? null;
}

export type Opening = {
  session_date: string;
  start_time: string;
  name: string | null;
  block: { name: string | null } | null;
  // Places left, or null when the session has no limit.
  left: number | null;
};

// 12: each doctor's next bookable session between two hospital days: open (scheduled,
// live, paused), not over yet, and not full (HOLDING counts toward the limit, as the
// server does).
export function useDoctorOpenings(
  hospitalId: string | undefined,
  from: string | undefined,
  to: string | undefined,
  now: string,
  // Reschedule (12b): the session being moved from is not an opening.
  excludeSessionId?: string,
) {
  return useQuery({
    queryKey: ["doctor-openings", hospitalId, from, to, excludeSessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sessions")
        .select("id, doctor_id, session_date, start_time, end_time, name, token_limit, block:schedule_blocks(name), appointments(status)")
        .eq("hospital_id", hospitalId as string)
        .in("status", ["scheduled", "live", "paused"])
        .gte("session_date", from as string)
        .lte("session_date", to as string)
        .order("session_date")
        .order("start_time");
      throwIf(error);
      return data ?? [];
    },
    enabled: Boolean(hospitalId && from && to),
    select: (rows) => {
      const openings: Record<string, Opening> = {};
      for (const row of rows) {
        if (openings[row.doctor_id] || row.id === excludeSessionId) continue;
        if (row.session_date === from && row.end_time.slice(0, 5) <= now) continue;
        const booked = (row.appointments ?? []).filter((a) => HOLDING.includes(a.status)).length;
        if (row.token_limit != null && booked >= row.token_limit) continue;
        openings[row.doctor_id] = {
          session_date: row.session_date,
          start_time: row.start_time,
          name: row.name,
          block: row.block,
          left: row.token_limit == null ? null : row.token_limit - booked,
        };
      }
      return openings;
    },
  });
}
