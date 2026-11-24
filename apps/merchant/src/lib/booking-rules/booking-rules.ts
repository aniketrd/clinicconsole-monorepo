import type { DaySession } from "@/hooks/use-doctor";

// The one canonical status list — all hooks and RPCs should use this.
export const HOLDING = ["booked", "checked_in", "in_consultation", "skipped", "completed"];

/**
 * canCheckIn — whether a booking can move to checked_in from its current status.
 * A booking can check in if its status is in HOLDING and it hasn't already
 * been checked in or completed.
 */
export function canCheckIn(booking: { status: string } | null | undefined, session?: DaySession | null): boolean {
  if (!booking?.status) return false;
  // Can check in only if currently in a pre-checkin holding status
  return HOLDING.includes(booking.status as string) && booking.status !== "checked_in" && booking.status !== "completed";
}

/**
 * canCompleteVisit — whether a visit can be marked completed.
 * A visit can complete if its status is in HOLDING and it's not already completed.
 */
export function canCompleteVisit(booking: { status: string } | null | undefined): boolean {
  if (!booking?.status) return false;
  return HOLDING.includes(booking.status as string) && booking.status !== "completed";
}

/**
 * getNextTokenOffset — calculate the next token number for a session.
 * bookCount = number of patients already booked (in HOLDING status)
 * tokenCount = current next_token value from the session
 */
export function getNextTokenOffset(bookCount: number, tokenCount: number): number {
  // The next token starts after the last booked patient
  // If there are N booked patients and the last token was M, the next is M + 1 (or bookCount + 1 if no tokens assigned yet)
  return Math.max(bookCount + 1, tokenCount + 1);
}

/**
 * getCallOrder — order visits by call order (token order), falling back to insertion order.
 * Used by the "Call Next" action to pick the next patient in token order.
 */
export function getCallOrder(visits: { token: number; status: string }[], doctorSessions: DaySession[]): readonly { token: number; status: string }[] {
  // Filter to only patients in holding status, then sort by token
  const holdingVisits = visits.filter((v) => HOLDING.includes(v.status));
  return holdingVisits.sort((a, b) => a.token - b.token);
}

export type { DaySession };