import type { TFunction } from "i18next";

import { dayMonth, hhmm, shortDay, timeRange } from "@/components/doctor/doctor-format";
import { hospitalDay, PARTS, type Part } from "@/hooks/use-doctor";

// Booking (plan 16): the small rules every booking screen shares.

// "R4HX-9M"
export const formatBookingCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

// "₹500", Indian digit grouping, Latin digits in every language.
export const formatFee = (fee: number) => fee.toLocaleString("en-IN");

// A session's part: its block's code, else its name, else from its start time.
export function sessionPart(session: { start_time: string; name: string | null; block?: { name: string | null } | null }): Part {
  const code = session.block?.name ?? session.name;
  if (code && PARTS.includes(code as Part)) return code as Part;
  return session.start_time < "12:00" ? "morning" : session.start_time < "17:00" ? "afternoon" : "evening";
}

// "Today, 6 Nov" / "Tomorrow, 7 Nov" / "Mon, 9 Nov"
export function dayLabel(t: TFunction, day: string, today: string, locale: string) {
  const tomorrow = nextDay(today);
  const first = day === today ? t("booking.today") : day === tomorrow ? t("booking.tomorrow") : shortDay(t, day);
  return `${first}, ${dayMonth(day, locale)}`;
}

function nextDay(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

// "Morning · Today, 6 Nov · 09:00 – 13:00"
// The session's day and times without its part, for lines that show the part as a tag
// (plan 24): "Today, 15 Nov · 10:00 – 13:00".
export function sessionWhen(
  t: TFunction,
  session: { session_date: string; start_time: string; end_time: string },
  today: string,
  locale: string,
) {
  return `${dayLabel(t, session.session_date, today, locale)} · ${timeRange(session.start_time, session.end_time)}`;
}

export function sessionLine(
  t: TFunction,
  session: { session_date: string; start_time: string; end_time: string; name: string | null; block?: { name: string | null } | null },
  today: string,
  locale: string,
) {
  return `${t(`parts.${sessionPart(session)}`)} · ${dayLabel(t, session.session_date, today, locale)} · ${timeRange(session.start_time, session.end_time)}`;
}

// Date chips from today to the end of the booking window (12, 28).
export function bookingDays(t: TFunction, timeZone: string, windowDays: number, locale: string) {
  return Array.from({ length: windowDays + 1 }, (_, offset) => {
    const key = hospitalDay(timeZone, offset);
    return {
      key,
      top: offset === 0 ? t("booking.today") : offset === 1 ? t("booking.tomorrow") : shortDay(t, key),
      middle: dayMonth(key, locale),
    };
  });
}

export { hhmm };
