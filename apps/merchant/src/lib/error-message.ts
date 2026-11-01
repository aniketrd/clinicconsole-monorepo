import type { TFunction } from "i18next";

import { AppError } from "@/lib/app-error";

const FIELD_PREFIXES = new Set(["required", "too_long", "too_short"]);

export function errorMessage(error: unknown, t: TFunction): string {
  const code = error instanceof AppError ? error.code : "unknown";
  const [prefix, field] = code.split(":");

  if (field && FIELD_PREFIXES.has(prefix)) {
    return t(`errors.${prefix}`, { field: t(`fields.${field}`) });
  }
  return t(`errors.${prefix}`, { defaultValue: t("errors.unknown") });
}
