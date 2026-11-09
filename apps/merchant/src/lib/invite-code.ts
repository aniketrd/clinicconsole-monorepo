import { toLatinDigits } from "@/lib/format-date";

// Invite codes: 8 Crockford characters (no I, L, O, U), shown as XXXX-XXXX.
// Typed text is upper-cased, Devanagari digits become Latin and anything else drops.
export function cleanInviteCode(text: string): string {
  return toLatinDigits(text).toUpperCase().replace(/[^0-9A-HJKMNP-TV-Z]/g, "").slice(0, 8);
}

export function formatInviteCode(code: string): string {
  const clean = cleanInviteCode(code);
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
}

// Hospital IDs: AAA-AA-9999 (plan 08). Dashes are added as the person types.
export function formatHospitalCode(text: string): string {
  const clean = toLatinDigits(text).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 9);
  return [clean.slice(0, 3), clean.slice(3, 5), clean.slice(5)].filter(Boolean).join("-");
}
