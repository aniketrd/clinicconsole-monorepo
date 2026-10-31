import React from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';

type SegmentedProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <View accessibilityRole="tablist" className={`flex-row gap-1.5 ${className ?? ''}`}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-[46px] flex-1 items-center justify-center rounded-md px-3 active:opacity-70 ${
              selected ? 'bg-primary' : 'border-[1.5px] border-border bg-card'
            }`}
          >
            <Text
              variant="button-sm"
              className={selected ? 'text-primary-foreground' : 'text-foreground'}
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
