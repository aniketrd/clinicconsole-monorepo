import React from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { detectScript } from '@/lib/script';

type SegmentedProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  // pill: the small language switch on auth screens (02), sized to its labels:
  // 32px track, 24px pills, with hit slop so each still takes a 44pt tap.
  shape?: 'block' | 'pill';
  className?: string;
};

// Two or three exclusive options (language, gender, Active/Pending): a tonal
// track with the selected segment white, ringed in strong. Text picks its
// script from the label, so हिंदी and मराठी render in Noto Sans Devanagari.
function Segmented<T extends string>({
  options,
  value,
  onChange,
  shape = 'block',
  className,
}: SegmentedProps<T>) {
  const pill = shape === 'pill';
  return (
    <View
      accessibilityRole="tablist"
      className={`flex-row gap-1 bg-tonal p-1 ${pill ? 'rounded-full' : 'rounded-md'} ${className ?? ''}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            hitSlop={pill ? { top: 10, bottom: 10 } : undefined}
            onPress={() => onChange(option.value)}
            className={`items-center justify-center ${
              pill ? 'min-h-6 rounded-full px-2.5' : 'min-h-11 flex-1 rounded-[11px] px-1.5'
            } ${
              selected ? 'border-[1.5px] border-strong bg-card' : 'border-[1.5px] border-transparent'
            }`}
          >
            <Text
              variant={pill ? 'badge' : 'button-sm'}
              numberOfLines={1}
              // A control, like tab labels: grows only to 1.3x.
              maxFontSizeMultiplier={1.3}
              // Devanagari sits high in its line box; nudge it to the optical centre.
              className={`${selected ? 'text-strong' : pill ? 'text-muted-foreground' : 'text-foreground'} ${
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
