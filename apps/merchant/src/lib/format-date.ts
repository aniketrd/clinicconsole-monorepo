const DEVANAGARI_ZERO = 0x0966;

// en-IN gives the design's "Fri, 6 Nov" order; en-US would give "Fri, Nov 6".
const INTL_LOCALES: Record<string, string> = {
  en: "en-IN-u-nu-latn",
  hi: "hi-u-nu-latn",
  mr: "mr-u-nu-latn",
};

// Dates and times stay Latin 0-9 in every language (DESIGN.md 3a). Marathi
// defaults to Devanagari digits, and not every engine honours -u-nu-latn,
// so any that slip through are converted back.
export function toLatinDigits(text: string): string {
  return text.replace(/[०-९]/g, (digit) =>
    String(digit.codePointAt(0)! - DEVANAGARI_ZERO),
  );
}

function intlLocale(locale: string): string {
  return INTL_LOCALES[locale.split("-")[0]] ?? INTL_LOCALES.en;
}

// "Fri, 6 Nov" / "शुक्र, 6 नव॰" / "शुक्र, 6 नोव्हें"
export function formatDate(date: Date, locale = "en"): string {
  return toLatinDigits(
    new Intl.DateTimeFormat(intlLocale(locale), {
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(date),
  );
}

// "09:00", 24-hour in every language
export function formatTime(date: Date, locale = "en"): string {
  return toLatinDigits(
    new Intl.DateTimeFormat(intlLocale(locale), {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date),
  );
}
