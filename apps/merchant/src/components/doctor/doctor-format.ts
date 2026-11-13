import type { TFunction } from "i18next";

import { formatDayMonth } from "@/lib/format-date";

// "09:00:00" → "09:00". Times stay Latin in every language (DESIGN.md).
export const hhmm = (time: string) => time.slice(0, 5);
export const timeRange = (start: string, end: string) => `${hhmm(start)} – ${hhmm(end)}`;

// A hospital day "YYYY-MM-DD" as a local date at noon, so no time zone shifts it.
export const dayDate = (day: string) => new Date(`${day}T12:00:00`);

// ISO weekday, 1 = Monday.
export const isoWeekday = (day: string) => ((dayDate(day).getDay() + 6) % 7) + 1;

export const weekdayNames = (t: TFunction) => t("weekdays.short", { returnObjects: true }) as string[];
export const weekdayLetters = (t: TFunction) => t("weekdays.letter", { returnObjects: true }) as string[];

export const shortDay = (t: TFunction, day: string) => weekdayNames(t)[isoWeekday(day) - 1];
export const dayMonth = (day: string, locale: string) => formatDayMonth(dayDate(day), locale);

// "Specialty · Qualification" for the profile card; "Other" uses the typed name.
export function specialtyName(
  t: TFunction,
  doctor: { specialty_code: string | null; specialty_other: string | null },
): string | null {
  if (!doctor.specialty_code) return null;
  return doctor.specialty_code === "other" && doctor.specialty_other
    ? doctor.specialty_other
    : t(`specialties.${doctor.specialty_code}`);
}
