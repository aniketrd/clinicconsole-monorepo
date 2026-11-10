import { useRef, type ComponentProps, type ComponentRef, type Ref } from "react";

import { InputField } from "@/components/ui/input";
import { useFormattedField, type CaretTarget } from "@/hooks/use-formatted-field";

type FormattedFieldProps = Omit<ComponentProps<typeof InputField>, "value" | "onChangeText" | "selection"> & {
  inputRef: Ref<ComponentRef<typeof InputField>>;
  value: string;
  onChange: (value: string) => void;
  format: (text: string) => string;
};

// An InputField that re-formats as the person types and keeps the caret in place.
export function FormattedField({ inputRef, value, onChange, format, ...rest }: FormattedFieldProps) {
  const input = useRef<CaretTarget | null>(null);
  const onChangeText = useFormattedField(value, onChange, format, input);
  return (
    <InputField
      {...rest}
      ref={(node) => {
        input.current = node as CaretTarget | null;
        if (typeof inputRef === "function") inputRef(node);
      }}
      value={value}
      onChangeText={onChangeText}
    />
  );
}
