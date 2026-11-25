import type { QueryKey } from "@tanstack/react-query";

// Typed query key factories for TanStack Query data keys.
// These prevent typos and ensure consistent key structure across the app.

// A key ends at its last given part, so a refresh key built with fewer parts
// (bookingKey(undefined) is ["booking"]) matches every key that starts the same way.
// An undefined slot would match nothing. npm run keys:check guards this.
function key(...parts: unknown[]): QueryKey {
  while (parts.length > 0 && parts[parts.length - 1] === undefined) parts.pop();
  return parts;
}

// Booking-related keys
export function bookingKey(id: string | undefined): QueryKey {
  return key("booking", id);
}

export function bookingsKey(hospitalId: string | undefined, day?: string): QueryKey {
  return key("bookings", hospitalId, day);
}

export function todayBoardKey(hospitalId: string | undefined, day?: string): QueryKey {
  return key("today-board", hospitalId, day);
}

export function todayBoardSessionKey(sessionId: string | undefined): QueryKey {
  return key("today-board", "session", sessionId);
}

export function doctorSessionsKey(
  doctorId: string | undefined,
  from: string | undefined,
  to: string | undefined,
): QueryKey {
  return key("doctor-sessions", doctorId, from, to);
}

export function doctorOpeningsKey(
  hospitalId: string | undefined,
  from: string | undefined,
  to: string | undefined,
  excludeSessionId?: string | undefined,
): QueryKey {
  return key("doctor-openings", hospitalId, from, to, excludeSessionId);
}

// Doctor-related keys
export function doctorKey(doctorId: string | undefined): QueryKey {
  return key("doctor", doctorId);
}

export function doctorBlocksKey(doctorId: string | undefined): QueryKey {
  return key("doctor-blocks", doctorId);
}

export function doctorForMemberKey(memberId: string | undefined): QueryKey {
  return key("doctor-for-member", memberId);
}

// Patient-related keys
export function patientKey(patientId: string | undefined): QueryKey {
  return key("patient", patientId);
}

export function patientsKey(hospitalId: string | undefined): QueryKey {
  return key("patients", hospitalId);
}

export function pastVisitsKey(patientId: string | undefined, today: string | undefined): QueryKey {
  return key("past-visits", patientId, today);
}

// Membership-related keys
export function membershipsKey(): QueryKey {
  return key("memberships");
}

export function devTodayKey(hospitalId: string | null): QueryKey {
  return key("dev-today", hospitalId);
}

export function myProfileKey(memberId: string | undefined): QueryKey {
  return key("my-profile", memberId);
}

// Session-related keys
export function sessionPatientsKey(sessionId: string | undefined): QueryKey {
  return key("session-patients", sessionId);
}

// Staff-related keys
export function staffKey(hospitalId: string | undefined): QueryKey {
  return key("staff", hospitalId);
}

export function invitesKey(hospitalId: string | undefined): QueryKey {
  return key("invites", hospitalId);
}

// Hospital-related keys
export function hospitalProfileKey(hospitalId: string | undefined): QueryKey {
  return key("hospital-profile", hospitalId);
}

export function hospitalScheduleKey(hospitalId: string | undefined): QueryKey {
  return key("hospital-schedule", hospitalId);
}

export function registeredHospitalKey(hospitalId: string | null): QueryKey {
  return key("registered-hospital", hospitalId);
}

export function registeredInvitesKey(hospitalId: string | null): QueryKey {
  return key("registered-invites", hospitalId);
}

export function hospitalCodeKey(hospitalId: string | undefined): QueryKey {
  return key("hospital-code", hospitalId);
}

// Misc keys
export function specialtiesKey(): QueryKey {
  return key("specialties");
}

export function patientCountKey(hospitalId: string | undefined): QueryKey {
  return key("patients", hospitalId, "count");
}

// Patients list with different views
export function patientsAzKey(hospitalId: string | undefined): QueryKey {
  return key("patients", hospitalId, "a-z");
}

export function patientsSearchKey(
  hospitalId: string | undefined,
  mode: "phone" | "text" | "empty" | undefined,
  value: string | undefined,
): QueryKey {
  return key("patients", hospitalId, "search", mode ?? "text", value);
}

export function patientsByPhoneKey(hospitalId: string | undefined, phone: string | undefined): QueryKey {
  return key("patients", hospitalId, "phone", phone);
}

export function bookingNoteKey(appointmentId: string | undefined): QueryKey {
  return key("booking-note", appointmentId);
}

// Bookable doctors for booking screen
export function bookableDoctorsKey(hospitalId: string | undefined): QueryKey {
  return key("bookable-doctors", hospitalId);
}

// Patient visits (for patient detail screen)
export function patientVisitsKey(patientId: string | undefined, visitsId?: string): QueryKey {
  return key("patient", patientId, visitsId ?? "visits");
}

// Rejoin invites for member
export function rejoinInvitesKey(userId: string | undefined): QueryKey {
  return key("rejoin-invites", userId);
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
    // Bookings (28) lists the same day's bookings, so it refreshes with the board.
    return [todayBoardKey(hospitalId), bookingsKey(hospitalId)];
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
    ...(patientId ? [patientKey(patientId)] : []),
    patientsKey(undefined),
  ];
}

// After doctor save: all related queries
export function afterDoctorSaveKeys(doctorId?: string): QueryKey[] {
  return [
    doctorKey(doctorId),
    doctorBlocksKey(doctorId),
    doctorSessionsKey(doctorId, undefined, undefined),
    doctorForMemberKey(undefined),
    sessionPatientsKey(undefined),
    staffKey(undefined),
    membershipsKey(),
  ];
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