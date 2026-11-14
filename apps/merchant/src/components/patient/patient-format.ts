import type { TFunction } from "i18next";

import type { PatientGroup } from "@/components/ui/person-figure";
import { toLatinDigits } from "@/lib/format-date";

// Patients (plan 15): the small rules every patient screen shares.

type Gender = "male" | "female" | "other";

type AgeFields = {
  dob: string | null;
  age_years: number | null;
  age_recorded_on: string | null;
};

// Patient ID: 8 characters, no I/L/O/U, shown as K7M2-X9QA. Case-insensitive.
const PATIENT_ID = /^[0-9A-HJKMNP-TV-Z]{8}$/;

export const formatPatientId = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

// "98220 44109". Phone numbers stay Latin in every language.
export const formatPhone = (phone: string) => (phone.length === 10 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone);

function yearsBetween(from: string, to: Date) {
  const [y, m, d] = from.split("-").map(Number);
  let years = to.getFullYear() - y;
  if (to.getMonth() + 1 < m || (to.getMonth() + 1 === m && to.getDate() < d)) years -= 1;
  return Math.max(0, years);
}

// Age today: from the date of birth, else the age given plus the years since it was given
// (the server's private.age_of).
export function ageOf(patient: AgeFields, now = new Date()): number | null {
  if (patient.dob) return yearsBetween(patient.dob, now);
  if (patient.age_years == null) return null;
  return patient.age_years + (patient.age_recorded_on ? yearsBetween(patient.age_recorded_on, now) : 0);
}

// Figure tiles by group (DESIGN.md): child under 13, senior from 60. "Other" uses the
// man tile until a figure is designed for it.
export function patientGroup(gender: Gender, age: number | null): PatientGroup {
  if (age != null && age < 13) return "child";
  if (age != null && age >= 60) return "senior";
  return gender === "female" ? "woman" : "man";
}

// "54 M"
export function ageGender(t: TFunction, gender: Gender, age: number | null) {
  const letter = t(`genderShort.${gender}`);
  // Ages are whole years, so a newborn reads "<1", never "0".
  return age == null ? letter : `${age === 0 ? "<1" : age} ${letter}`;
}

// "54 M · ID K7M2-X9QA"
export const patientLine = (
  t: TFunction,
  patient: AgeFields & { gender: Gender; patient_code: string },
) => `${ageGender(t, patient.gender, ageOf(patient))} · ${t("patients.idShort")} ${formatPatientId(patient.patient_code)}`;

// Digits as typed, Devanagari converted, separators dropped. A pasted +91 or leading 0
// on a 10-digit number is dropped; anything else longer is kept, so the form can say
// it's too long instead of quietly cutting digits.
export function cleanPhoneInput(text: string) {
  const digits = toLatinDigits(text).replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export type PatientQuery =
  | { kind: "empty" }
  // Under 2 letters or 3 digits: too little to search.
  | { kind: "short" }
  // A complete phone number: everyone on it (11b), or no one (11c).
  | { kind: "phone"; value: string }
  // Anything else: a name (anywhere in it, sound-alike across scripts), the start of a
  // phone, or the start of a Patient ID (plan 17). `code` is set when the text is a
  // whole Patient ID, so a single exact match can be chosen at once.
  | { kind: "search"; value: string; code: string | null };

// The one search box (11, 12, 28).
export function parsePatientQuery(text: string): PatientQuery {
  const raw = toLatinDigits(text).trim();
  if (!raw) return { kind: "empty" };
  const compact = raw.toUpperCase().replace(/[\s()+\-]/g, "");

  if (/^[0-9]+$/.test(compact)) {
    let phone = compact;
    if (phone.length === 12 && phone.startsWith("91")) phone = phone.slice(2);
    else if (phone.length === 11 && phone.startsWith("0")) phone = phone.slice(1);
    if (phone.length === 10 && /^[6-9]/.test(phone)) return { kind: "phone", value: phone };
    if (compact.length < 3) return { kind: "short" };
    return { kind: "search", value: raw, code: PATIENT_ID.test(compact) ? compact : null };
  }

  if (raw.replace(/\s/g, "").length < 2) return { kind: "short" };
  return { kind: "search", value: raw, code: PATIENT_ID.test(compact) ? compact : null };
}

// Bookings (28) filters a loaded day the same way, without a server call.
export function matchesPatientQuery(
  query: PatientQuery,
  patient: { full_name: string; phone: string; patient_code: string },
): boolean {
  if (query.kind === "empty" || query.kind === "short") return true;
  if (query.kind === "phone") return patient.phone === query.value;
  const compact = query.value.toUpperCase().replace(/[\s()+\-]/g, "");
  if (/^[0-9]+$/.test(compact) && (patient.phone.startsWith(compact) || patient.patient_code.startsWith(compact))) return true;
  if (patient.patient_code.startsWith(compact)) return true;
  const name = (value: string) => value.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  return name(patient.full_name).includes(name(query.value));
}

// Stored codes; the screen shows "−" for the ASCII minus.
export const BLOOD_GROUPS = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-", "not_known"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const bloodLabel = (t: TFunction, code: string) =>
  code === "not_known" ? t("patients.bloodNotKnown") : code.replace("-", "−");

export const GUARDIAN_RELATIONS = ["mother", "father", "other"] as const;

export const isMinor = (age: number | null) => age != null && age < 18;
