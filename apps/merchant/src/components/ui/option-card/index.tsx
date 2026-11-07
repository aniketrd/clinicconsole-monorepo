import React from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type OptionCardProps = {
  title: string;
  caption?: string;
  selected: boolean;
  onPress: () => void;
  // A PatientIcon, SpecialtyTile or reason tile.
  leading?: React.ReactNode;
  className?: string;
};

// Radio card for patients, doctors, reasons and roles. Selected is a 2px
// strong border on selected-fill; the padding drops by the extra half pixel
// so the card doesn't grow.
function OptionCard({ title, caption, selected, onPress, leading, className }: OptionCardProps) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      pressedScale={0.98}
      className={`w-full flex-row items-center gap-3 rounded-xl ${
        selected
          ? 'border-2 border-strong bg-selected-fill p-[13.5px]'
          : 'border-[1.5px] border-transparent bg-card p-3.5 shadow-rest'
      } ${className ?? ''}`}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={1}>
          {title}
        </Text>
        {caption ? (
          <Text variant="caption" className="text-muted-foreground">
            {caption}
          </Text>
        ) : null}
      </View>
      <View
        className={`h-6 w-6 items-center justify-center rounded-full border-2 bg-card ${
          selected ? 'border-strong' : 'border-switch-off'
        }`}
      >
        {selected ? <View className="h-3 w-3 rounded-full bg-strong" /> : null}
      </View>
    </PressableScale>
  );
}

export { OptionCard };
