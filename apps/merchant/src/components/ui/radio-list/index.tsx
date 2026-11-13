import React from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type RadioListProps = {
  // The group's accessible name ("Morning change").
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

// 22: a compact radio group inside an open card. A tonal panel; the chosen row is
// white with a semibold label and the strong radio (OptionCard's radio, smaller).
function RadioList({ label, options, value, onChange, disabled }: RadioListProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="rounded-md bg-field p-1">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <PressableScale
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            pressedScale={0.98}
            className={`min-h-11 flex-row items-center gap-2.5 rounded-sm px-3 py-2.5 ${on ? 'bg-card' : ''}`}
          >
            <View
              className={`h-[22px] w-[22px] items-center justify-center rounded-full border-2 bg-card ${
                on ? 'border-strong' : 'border-switch-off'
              }`}
            >
              {on ? <View className="h-2.5 w-2.5 rounded-full bg-strong" /> : null}
            </View>
            <Text variant={on ? 'label' : 'body'} className="flex-1">
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export { RadioList };
