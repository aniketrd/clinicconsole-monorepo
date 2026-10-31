import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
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
  className?: string;
};

function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center active:opacity-60 ${
        disabled ? 'opacity-40' : ''
      }`}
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
  className,
}: StepperProps) {
  return (
    <View
      accessibilityRole="adjustable"
      accessibilityValue={{ now: value, min, max }}
      className={`flex-row items-center justify-between rounded-full border-[1.5px] border-border bg-card px-1 ${
        className ?? ''
      }`}
    >
      <StepButton
        icon={Minus}
        label={decrementLabel}
        disabled={value <= min}
        onPress={() => onChange(value - 1)}
      />
      <Text variant="section">{value}</Text>
      <StepButton
        icon={Plus}
        label={incrementLabel}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}

export { Stepper };
