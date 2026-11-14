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
  | { kind: "partial" }
  | { kind: "phone"; value: string }
  | { kind: "id"; value: string }
  | { kind: "invalid" };

// The one search box (11): a 10-digit phone, or an 8-character Patient ID. Names are
// never searched. Eight digits on their own read as an unfinished phone number.
export function parsePatientQuery(text: string): PatientQuery {
  const cleaned = toLatinDigits(text).toUpperCase().replace(/[\s()+\-]/g, "");
  if (!cleaned) return { kind: "empty" };

  if (/^[0-9]+$/.test(cleaned)) {
    let phone = cleaned;
    if (phone.length === 12 && phone.startsWith("91")) phone = phone.slice(2);
    else if (phone.length === 11 && phone.startsWith("0")) phone = phone.slice(1);
    if (phone.length < 10) return { kind: "partial" };
    return phone.length === 10 && /^[6-9]/.test(phone) ? { kind: "phone", value: phone } : { kind: "invalid" };
  }

  if (!/^[0-9A-Z]+$/.test(cleaned)) return { kind: "invalid" };
  if (cleaned.length < 8) return { kind: "partial" };
  return PATIENT_ID.test(cleaned) ? { kind: "id", value: cleaned } : { kind: "invalid" };
}

// Stored codes; the screen shows "−" for the ASCII minus.
export const BLOOD_GROUPS = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-", "not_known"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const bloodLabel = (t: TFunction, code: string) =>
  code === "not_known" ? t("patients.bloodNotKnown") : code.replace("-", "−");

export const GUARDIAN_RELATIONS = ["mother", "father", "other"] as const;

export const isMinor = (age: number | null) => age != null && age < 18;
