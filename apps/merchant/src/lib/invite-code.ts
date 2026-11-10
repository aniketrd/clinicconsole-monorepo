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

const SIGNIFICANT = /[0-9A-Za-z०-९]/;

// Re-formats a field after an edit and says where the caret belongs, so typing or
// deleting in the middle of a dashed value stays where the person is editing.
// Backspacing over a dash deletes the character before it.
export function reformat(
  previous: string,
  text: string,
  format: (text: string) => string,
): { value: string; caret: number } {
  let prefix = 0;
  while (prefix < previous.length && prefix < text.length && previous[prefix] === text[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < previous.length - prefix &&
    suffix < text.length - prefix &&
    previous[previous.length - 1 - suffix] === text[text.length - 1 - suffix]
  ) {
    suffix++;
  }
  let raw = text;
  let rawCaret = text.length - suffix;
  const removed = previous.slice(prefix, previous.length - suffix);
  if (text.length < previous.length && removed.length > 0 && !SIGNIFICANT.test(removed)) {
    // Only separators were removed: take the character before them as well.
    let cut = prefix;
    while (cut > 0 && !SIGNIFICANT.test(text[cut - 1])) cut--;
    if (cut > 0) {
      raw = text.slice(0, cut - 1) + text.slice(cut);
      rawCaret = cut - 1;
    }
  }
  const value = format(raw);
  const before = [...raw.slice(0, rawCaret)].filter((c) => SIGNIFICANT.test(c)).length;
  let caret = 0;
  for (let seen = 0; caret < value.length && seen < before; caret++) {
    if (SIGNIFICANT.test(value[caret])) seen++;
  }
  // After typing, step over a dash the format just placed at the caret.
  if (text.length > previous.length && value[caret] === "-" && caret < value.length) caret++;
  return { value, caret };
}
