import type { RefObject } from "react";

import { reformat } from "@/lib/invite-code";

// TextInput has setSelection at runtime; its TypeScript types leave it out.
export type CaretTarget = { setSelection?: (start: number, end: number) => void };

// onChangeText for a TextInput whose value is re-formatted as the person types
// (Hospital ID, invite code). The caret is left to the field and only moved once,
// after the new value is drawn, to where the person was typing. Controlling it from
// state instead fights the field's own caret events and lands one place short.
export function useFormattedField(
  value: string,
  onChange: (value: string) => void,
  format: (text: string) => string,
  input: RefObject<CaretTarget | null>,
) {
  return (text: string) => {
    const next = reformat(value, text, format);
    onChange(next.value);
    // Typing at the end needs no help.
    if (next.caret === next.value.length && text.length >= value.length) return;
    requestAnimationFrame(() => input.current?.setSelection?.(next.caret, next.caret));
  };
}
