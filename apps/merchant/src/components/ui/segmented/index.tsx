import React from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { detectScript } from '@/lib/script';

type SegmentedProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

// Two or three exclusive options (language, gender, Active/Pending): a tonal
// track with the selected segment white, ringed in strong. Text picks its
// script from the label, so हिंदी and मराठी render in Noto Sans Devanagari.
function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      className={`flex-row gap-1 rounded-md bg-tonal p-1 ${className ?? ''}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-11 flex-1 items-center justify-center rounded-[11px] px-1.5 ${
              selected ? 'border-[1.5px] border-strong bg-card' : 'border-[1.5px] border-transparent'
            }`}
          >
            <Text
              variant="button-sm"
              numberOfLines={1}
              // Devanagari sits high in its line box; nudge it to the optical centre.
              className={`${selected ? 'text-strong' : 'text-foreground'} ${
                detectScript(option.label) === 'devanagari' ? 'pt-[3px]' : ''
              }`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export { Segmented };
