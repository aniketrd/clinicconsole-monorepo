import React from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

type WeekdayDotsProps = {
  // ISO weekdays that are on, 1 = Monday.
  days: number[];
  // One letter per day, Monday first ("M" … "S").
  letters: string[];
  // Full names for screen readers ("Mon" … "Sun").
  names: string[];
};

// 20 Doctor: which days a session runs. On is tint with a strong ring; off is tonal.
function WeekdayDots({ days, letters, names }: WeekdayDotsProps) {
  const on = names.filter((_, index) => days.includes(index + 1)).join(', ');
  return (
    <View className="flex-row gap-1.5" accessible accessibilityLabel={on}>
      {letters.map((letter, index) => {
        const active = days.includes(index + 1);
        return (
          <View
            key={index}
            className={`h-[34px] w-[34px] items-center justify-center rounded-full ${
              active ? 'border-[1.5px] border-strong bg-tint' : 'bg-tonal'
            }`}
          >
            <Text variant="badge" maxFontSizeMultiplier={1.3} className={active ? 'text-strong' : 'text-muted-foreground'}>
              {letter}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export { WeekdayDots };
