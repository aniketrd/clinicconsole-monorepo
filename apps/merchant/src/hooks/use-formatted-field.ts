import { useState } from "react";
import type { TextInputSelectionChangeEvent } from "react-native";

import { reformat } from "@/lib/invite-code";

type Selection = { start: number; end: number };

// Props for a TextInput whose value is re-formatted as the person types (Hospital ID,
// invite code). The selection is controlled so the caret stays where they are editing.
export function useFormattedField(value: string, onChange: (value: string) => void, format: (text: string) => string) {
  const [selection, setSelection] = useState<Selection>({ start: value.length, end: value.length });
  return {
    value,
    selection,
    onChangeText: (text: string) => {
      const next = reformat(value, text, format);
      setSelection({ start: next.caret, end: next.caret });
      onChange(next.value);
    },
    onSelectionChange: (event: TextInputSelectionChangeEvent) => {
      const { start, end } = event.nativeEvent.selection;
      setSelection({ start: Math.min(start, value.length), end: Math.min(end, value.length) });
    },
  };
}
