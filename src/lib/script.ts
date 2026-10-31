import { Children, isValidElement, type ReactNode } from "react";

export type Script = "latin" | "devanagari";

export type TypeVariant =
  | "token-xl"
  | "token-lg"
  | "display"
  | "heading"
  | "section"
  | "label"
  | "button"
  | "button-sm"
  | "body"
  | "caption"
  | "badge";

// Add an entry here, plus its fonts and type-*-<script> classes in global.css,
// to support another script.
const SCRIPT_RANGES: { script: Script; pattern: RegExp }[] = [
  { script: "devanagari", pattern: /[\u0900-\u097F]/ },
];

// Written out in full so Tailwind's scanner sees every class name.
const TYPE_CLASSES: Record<TypeVariant, Record<Script, string>> = {
  "token-xl": { latin: "type-token-xl", devanagari: "type-token-xl-deva" },
  "token-lg": { latin: "type-token-lg", devanagari: "type-token-lg-deva" },
  display: { latin: "type-display", devanagari: "type-display-deva" },
  heading: { latin: "type-heading", devanagari: "type-heading-deva" },
  section: { latin: "type-section", devanagari: "type-section-deva" },
  label: { latin: "type-label", devanagari: "type-label-deva" },
  button: { latin: "type-button", devanagari: "type-button-deva" },
  "button-sm": { latin: "type-button-sm", devanagari: "type-button-sm-deva" },
  body: { latin: "type-body", devanagari: "type-body-deva" },
  caption: { latin: "type-caption", devanagari: "type-caption-deva" },
  badge: { latin: "type-badge", devanagari: "type-badge-deva" },
};

// Only oversized styles are capped, because they otherwise break mid-word at
// the largest accessibility sizes. Everything else scales without limit.
const MAX_FONT_SCALE: Partial<Record<TypeVariant, number>> = {
  "token-xl": 1.2,
  "token-lg": 1.5,
  display: 1.5,
  heading: 2,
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
