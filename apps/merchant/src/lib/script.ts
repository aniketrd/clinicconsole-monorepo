import { Children, isValidElement, type ReactNode } from "react";

export type Script = "latin" | "devanagari";

export type TypeVariant =
  | "token-hero"
  | "token"
  | "splash-name"
  | "brand"
  | "page-title"
  | "inner-title"
  | "section"
  | "section-eyebrow"
  | "sheet-title"
  | "button"
  | "button-sm"
  | "row-title"
  | "body"
  | "label"
  | "caption"
  | "badge"
  | "token-label"
  | "tagline"
  | "staff-pill"
  | "invite-code";

// Add an entry here, plus its fonts and type-*-<script> classes in global.css,
// to support another script.
const SCRIPT_RANGES: { script: Script; pattern: RegExp }[] = [
  { script: "devanagari", pattern: /[\u0900-\u097F]/ },
];

// Written out in full so Tailwind's scanner sees every class name.
const TYPE_CLASSES: Record<TypeVariant, Record<Script, string>> = {
  "token-hero": { latin: "type-token-hero", devanagari: "type-token-hero-deva" },
  token: { latin: "type-token", devanagari: "type-token-deva" },
  "splash-name": { latin: "type-splash-name", devanagari: "type-splash-name-deva" },
  brand: { latin: "type-brand", devanagari: "type-brand-deva" },
  "page-title": { latin: "type-page-title", devanagari: "type-page-title-deva" },
  "inner-title": { latin: "type-inner-title", devanagari: "type-inner-title-deva" },
  section: { latin: "type-section", devanagari: "type-section-deva" },
  "section-eyebrow": { latin: "type-section-eyebrow", devanagari: "type-section-eyebrow-deva" },
  "sheet-title": { latin: "type-sheet-title", devanagari: "type-sheet-title-deva" },
  button: { latin: "type-button", devanagari: "type-button-deva" },
  "button-sm": { latin: "type-button-sm", devanagari: "type-button-sm-deva" },
  "row-title": { latin: "type-row-title", devanagari: "type-row-title-deva" },
  body: { latin: "type-body", devanagari: "type-body-deva" },
  label: { latin: "type-label", devanagari: "type-label-deva" },
  caption: { latin: "type-caption", devanagari: "type-caption-deva" },
  badge: { latin: "type-badge", devanagari: "type-badge-deva" },
  "token-label": { latin: "type-token-label", devanagari: "type-token-label-deva" },
  tagline: { latin: "type-tagline", devanagari: "type-tagline-deva" },
  "staff-pill": { latin: "type-staff-pill", devanagari: "type-staff-pill-deva" },
  "invite-code": { latin: "type-invite-code", devanagari: "type-invite-code" },
};

// DESIGN.md section 9: token stubs, badges and tab labels stop growing at 1.3x
// so they keep their shape. Everything else scales without limit.
const MAX_FONT_SCALE: Partial<Record<TypeVariant, number>> = {
  "token-hero": 1.3,
  token: 1.3,
  "token-label": 1.3,
  badge: 1.3,
  "splash-name": 1.3,
  brand: 1.3,
  "staff-pill": 1.3,
  "invite-code": 1.3,
};

function collectText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(collectText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return Children.toArray(node.props.children).map(collectText).join("");
  }
  return "";
}

export function detectScript(content: ReactNode): Script {
  const text = collectText(content);
  const match = SCRIPT_RANGES.find(({ pattern }) => pattern.test(text));
  return match?.script ?? "latin";
}

export function maxFontScale(variant: TypeVariant): number | undefined {
  return MAX_FONT_SCALE[variant];
}

export function typeClass(variant: TypeVariant, content: ReactNode): string {
  return TYPE_CLASSES[variant][detectScript(content)];
}
