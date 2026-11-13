import React from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type DayChipsProps = {
  // ISO weekdays, 1 = Monday … 7 = Sunday.
  value: number[];
  onChange: (days: number[]) => void;
  // Short names, Monday first ("Mon" … "Sun").
  labels: string[];
  disabled?: boolean;
};

// 21 Session: the seven days as equal chips. Selected is a 2px strong border on
// selected-fill (never peach); several can be on.
function DayChips({ value, onChange, labels, disabled }: DayChipsProps) {
  const toggle = (day: number) =>
    onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day].sort((a, b) => a - b));
  return (
    <View className="flex-row gap-1.5">
      {labels.map((label, index) => {
        const day = index + 1;
        const on = value.includes(day);
        return (
          <PressableScale
            key={day}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on, disabled }}
            accessibilityLabel={label}
            disabled={disabled}
            onPress={() => toggle(day)}
            className={`min-h-12 min-w-0 flex-1 items-center justify-center rounded-md border-2 ${
              on ? 'border-strong bg-selected-fill' : 'border-transparent bg-card shadow-rest'
            }`}
          >
            <Text
              variant="button-sm"
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              className={on ? 'text-strong' : 'text-muted-foreground'}
            >
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export { DayChips };
