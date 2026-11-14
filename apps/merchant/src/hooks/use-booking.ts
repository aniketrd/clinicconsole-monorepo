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
      `id, token, status, booking_code, session_id, patient_id, doctor_id, rescheduled_to_id,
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
  return { ...data, movedTo };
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
        queryClient.invalidateQueries({ queryKey: ["doctor-sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["day-session"] }),
        patientId ? queryClient.invalidateQueries({ queryKey: ["patient", patientId] }) : null,
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
      ]),
    [queryClient],
  );
}

export const bookAppointment = (sessionId: string, patientId: string, requestId: string) =>
  callRpc("book_appointment", { p_session: sessionId, p_patient: patientId, p_client_request_id: requestId });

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
