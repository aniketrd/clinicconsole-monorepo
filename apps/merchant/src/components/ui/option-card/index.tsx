import React from 'react';
import { View } from 'react-native';

import { MapPin } from '@/components/icons';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { HospitalTile } from '@/components/ui/person-icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type OptionCardProps = {
  title: string;
  caption?: string;
  selected: boolean;
  onPress: () => void;
  // A PatientIcon, SpecialtyTile, HospitalTile or reason tile.
  leading?: React.ReactNode;
  // Richer lines under the title, e.g. a hospital's city and role badge.
  children?: React.ReactNode;
  titleLines?: number;
  className?: string;
};

// Radio card for patients, doctors, reasons, roles and hospitals. Selected is
// a 2px strong border on selected-fill; the padding drops by the extra half
// pixel so the card doesn't grow.
function OptionCard({
  title,
  caption,
  selected,
  onPress,
  leading,
  children,
  titleLines = 1,
  className,
}: OptionCardProps) {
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
        <Text variant="row-title" numberOfLines={titleLines}>
          {title}
        </Text>
        {caption ? (
          <Text variant="caption" className="text-muted-foreground">
            {caption}
          </Text>
        ) : null}
        {children}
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

type HospitalOptionProps = {
  name: string;
  city: string;
  role: { badge: NonNullable<React.ComponentProps<typeof Badge>['variant']>; label: string };
  selected: boolean;
  onPress: () => void;
};

// 02b hospital card: peach hospital tile, name, pin + city, role badge.
function HospitalOption({ name, city, role, selected, onPress }: HospitalOptionProps) {
  return (
    <OptionCard title={name} titleLines={2} selected={selected} onPress={onPress} leading={<HospitalTile />}>
      <View className="mt-0.5 flex-row items-center gap-1.5">
        <Icon as={MapPin} size="sm" className="text-muted-foreground" />
        <Text variant="caption" className="flex-1 text-muted-foreground" numberOfLines={1}>
          {city}
        </Text>
      </View>
      <View className="mt-1 flex-row">
        <Badge variant={role.badge}>
          <BadgeText>{role.label}</BadgeText>
        </Badge>
      </View>
    </OptionCard>
  );
}

export { HospitalOption, OptionCard };
