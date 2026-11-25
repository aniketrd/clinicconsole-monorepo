import type { QueryKey } from "@tanstack/react-query";

// Typed query key factories for TanStack Query data keys.
// These prevent typos and ensure consistent key structure across the app.

// Booking-related keys
export function bookingKey(id: string | undefined): QueryKey {
  return ["booking", id];
}

export function bookingsKey(hospitalId: string | undefined, day?: string): QueryKey {
  return day ? ["bookings", hospitalId, day] : ["bookings", hospitalId];
}

export function todayBoardKey(hospitalId: string | undefined, day?: string): QueryKey {
  return ["today-board", hospitalId, day];
}

export function todayBoardSessionKey(sessionId: string | undefined): QueryKey {
  return ["today-board", "session", sessionId];
}

export function doctorSessionsKey(
  doctorId: string | undefined,
  from: string | undefined,
  to: string | undefined,
): QueryKey {
  return ["doctor-sessions", doctorId, from, to];
}

export function doctorOpeningsKey(
  hospitalId: string | undefined,
  from: string | undefined,
  to: string | undefined,
  excludeSessionId?: string | undefined,
): QueryKey {
  return ["doctor-openings", hospitalId, from, to, excludeSessionId];
}

export function daySessionKey(sessionId: string | undefined): QueryKey {
  return ["day-session", sessionId];
}

// Doctor-related keys
export function doctorKey(doctorId: string | undefined): QueryKey {
  return ["doctor", doctorId];
}

export function doctorBlocksKey(doctorId: string | undefined): QueryKey {
  return ["doctor-blocks", doctorId];
}

export function doctorForMemberKey(memberId: string | undefined): QueryKey {
  return ["doctor-for-member", memberId];
}

// Patient-related keys
export function patientKey(patientId: string | undefined): QueryKey {
  return ["patient", patientId];
}

export function patientsKey(hospitalId: string | undefined): QueryKey {
  return ["patients", hospitalId];
}

export function pastVisitsKey(patientId: string | undefined, today: string | undefined): QueryKey {
  return ["past-visits", patientId, today];
}

// Membership-related keys
export function membershipsKey(): QueryKey {
  return ["memberships"];
}

export function devTodayKey(hospitalId: string | null): QueryKey {
  return ["dev-today", hospitalId];
}

export function myProfileKey(memberId: string | undefined): QueryKey {
  return ["my-profile", memberId];
}

// Session-related keys
export function sessionPatientsKey(sessionId: string | undefined): QueryKey {
  return ["session-patients", sessionId];
}

// Staff-related keys
export function staffKey(hospitalId: string | undefined): QueryKey {
  return ["staff", hospitalId];
}

export function invitesKey(hospitalId: string | undefined): QueryKey {
  return ["invites", hospitalId];
}

// Hospital-related keys
export function hospitalProfileKey(hospitalId: string | undefined): QueryKey {
  return ["hospital-profile", hospitalId];
}

export function hospitalScheduleKey(hospitalId: string | undefined): QueryKey {
  return ["hospital-schedule", hospitalId];
}

export function registeredHospitalKey(hospitalId: string | null): QueryKey {
  return ["registered-hospital", hospitalId];
}

export function registeredInvitesKey(hospitalId: string | null): QueryKey {
  return ["registered-invites", hospitalId];
}

export function hospitalCodeKey(hospitalId: string | undefined): QueryKey {
  return ["hospital-code", hospitalId];
}

// Misc keys
export function specialtiesKey(): QueryKey {
  return ["specialties"];
}

export function patientCountKey(hospitalId: string | undefined): QueryKey {
  return ["patients", hospitalId, "count"];
}

// Patients list with different views
export function patientsAzKey(hospitalId: string | undefined): QueryKey {
  return ["patients", hospitalId, "a-z"];
}

export function patientsSearchKey(
  hospitalId: string | undefined,
  mode: "phone" | "text" | "empty" | undefined,
  value: string | undefined,
): QueryKey {
  return ["patients", hospitalId, "search", mode ?? "text", value];
}

export function patientsByPhoneKey(hospitalId: string | undefined, phone: string | undefined): QueryKey {
  return ["patients", hospitalId, "phone", phone];
}

export function bookingNoteKey(appointmentId: string | undefined): QueryKey {
  return ["booking-note", appointmentId];
}

// Bookable doctors for booking screen
export function bookableDoctorsKey(hospitalId: string | undefined): QueryKey {
  return ["bookable-doctors", hospitalId];
}

// Patient visits (for patient detail screen)
export function patientVisitsKey(patientId: string | undefined, visitsId?: string): QueryKey {
  return ["patient", patientId, visitsId ?? "visits"];
}

// Rejoin invites for member
export function rejoinInvitesKey(userId: string | undefined): QueryKey {
  return ["rejoin-invites", userId];
}

// Given a topic, returns the query keys that should be invalidated when a live
// update is received on that topic. Topics follow the pattern:
// - "h:${hospitalId}:today" → today-board queries with that hospitalId
// - "h:${hospitalId}:session:${sessionId}" → today-board session queries
export function keysForTopic(topic: string): QueryKey[] {
  // Parse today topic: h:${hospitalId}:today
  const todayMatch = topic.match(/^h:([^:]+):today$/);
  if (todayMatch) {
    const hospitalId = todayMatch[1];
    return [["today-board", hospitalId]];
  }

  // Parse session topic: h:${hospitalId}:session:${sessionId}
  const sessionMatch = topic.match(/^h:([^:]+):session:(.+)$/);
  if (sessionMatch) {
    const hospitalId = sessionMatch[1];
    const sessionId = sessionMatch[2];
    // Invalidate session board and hospital's today view
    return [
      ["today-board", hospitalId],
      ["today-board", "session", sessionId],
    ];
  }

  return [];
}

// After booking save: the booking, the day lists, the doctor's sessions and the patient's visits
export function afterBookingSaveKeys(patientId?: string): QueryKey[] {
  return [
    bookingKey(undefined),
    bookingsKey(undefined),
    todayBoardKey(undefined),
    doctorSessionsKey(undefined, undefined, undefined),
    doctorOpeningsKey(undefined, undefined, undefined),
    daySessionKey(undefined),
    patientKey(patientId),
    patientsKey(undefined),
  ].filter(Boolean) as QueryKey[];
}

// After doctor save: all related queries
export function afterDoctorSaveKeys(doctorId?: string): QueryKey[] {
  return [
    doctorKey(doctorId),
    doctorBlocksKey(doctorId),
    doctorSessionsKey(doctorId, undefined, undefined),
    doctorForMemberKey(undefined),
    sessionPatientsKey(undefined),
    daySessionKey(undefined),
    staffKey(undefined),
    membershipsKey(),
  ].filter(Boolean) as QueryKey[];
}

// After staff save: staff list, invites, memberships
export function afterStaffSaveKeys(hospitalId?: string): QueryKey[] {
  return [
    staffKey(hospitalId),
    invitesKey(hospitalId),
    membershipsKey(),
  ];
}

// After patients save: patients list and optionally a specific patient
export function afterPatientsSaveKeys(hospitalId?: string, patientId?: string): QueryKey[] {
  return [
    patientsKey(hospitalId),
    ...(patientId ? [patientKey(patientId)] : []),
  ];
}