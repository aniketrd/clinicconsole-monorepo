const DEVANAGARI_ZERO = 0x0966;
const DEVANAGARI_LOCALES = new Set(["hi", "mr"]);

export function formatToken(value: number, locale = "en"): string {
  const digits = String(value);
  if (!DEVANAGARI_LOCALES.has(locale.split("-")[0])) {
    return digits;
  }
  return digits.replace(/\d/g, (digit) =>
    String.fromCodePoint(DEVANAGARI_ZERO + Number(digit)),
  );
}
