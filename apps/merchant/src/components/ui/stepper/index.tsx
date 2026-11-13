import { Minus, Plus, type LucideIcon } from '@/components/icons';
import React from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  decrementLabel: string;
  incrementLabel: string;
  // plain: on the page (white pill, resting shadow). field: inside a white card
  // (20, 21): tonal track with white round buttons.
  variant?: 'plain' | 'field';
  className?: string;
};

function StepButton({
  icon,
  label,
  disabled,
  onPress,
  round,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onPress: () => void;
  round: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={round ? 3 : 6}
      onPress={onPress}
      className={`items-center justify-center active:opacity-60 ${
        round ? 'h-[38px] w-[38px] rounded-full bg-card' : 'h-11 w-11'
      } ${disabled ? 'opacity-40' : ''}`}
    >
      <Icon as={icon} size="md" />
    </Pressable>
  );
}

function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  decrementLabel,
  incrementLabel,
  variant = 'plain',
  className,
}: StepperProps) {
  const field = variant === 'field';
  return (
    <View
      accessibilityRole="adjustable"
      accessibilityValue={{ now: value, min, max }}
      className={`flex-row items-center justify-between rounded-full ${
        field ? 'gap-1 bg-tonal p-1' : 'bg-card px-1 shadow-rest'
      } ${className ?? ''}`}
    >
      <StepButton
        icon={Minus}
        label={decrementLabel}
        disabled={value <= min}
        onPress={() => onChange(value - 1)}
        round={field}
      />
      <Text variant="section" className={field ? 'min-w-7 text-center' : undefined}>
        {value}
      </Text>
      <StepButton
        icon={Plus}
        label={incrementLabel}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
        round={field}
      />
    </View>
  );
}

export { Stepper };
