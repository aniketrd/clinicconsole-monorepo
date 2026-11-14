import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Plus, type LucideIcon } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { PressableScale } from '@/components/ui/pressable-scale';

type BottomDockProps = {
  // The screen's one primary button.
  primary: React.ReactNode;
  // An optional tonal or destructive pair below it.
  secondary?: React.ReactNode;
  // Tab screens already end at the tab bar; stack screens need the inset.
  aboveTabBar?: boolean;
};

// The pinned dock, for the live queue only (07, 08); other inner screens end
// with their buttons (DESIGN.md, 10 Nov). Solid bg, so content scrolling under it
// stays legible on Android and with reduced transparency.
function BottomDock({ primary, secondary, aboveTabBar = true }: BottomDockProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="absolute inset-x-0 bottom-0 gap-2 bg-background px-4 pt-3"
      style={{ paddingBottom: 12 + (aboveTabBar ? 0 : insets.bottom) }}
    >
      {primary}
      {secondary ? <View className="flex-row gap-2">{secondary}</View> : null}
    </View>
  );
}

type FabProps = {
  // One short verb: "Book", "Add". The icon says what is added.
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  icon?: LucideIcon;
};

// The floating action, the same on every screen that has one (Today, Bookings,
// Patients, Patient, Staff): bottom-right above the tab bar, a peach pill with an icon
// and one short verb. Press feedback only, no other motion: it is used all day
// (emil-design-eng). The label grows with Hindi and Marathi and caps at 1.3x text size.
function Fab({ label, accessibilityLabel, onPress, icon = Plus }: FabProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="absolute bottom-4 right-4 min-h-[58px] flex-row items-center gap-2.5 rounded-full bg-primary pl-[18px] pr-[22px] shadow-fab"
    >
      <Icon as={icon} size="lg" className="text-primary-foreground" />
      <Text variant="button" maxFontSizeMultiplier={1.3} numberOfLines={1} className="text-primary-foreground">
        {label}
      </Text>
    </PressableScale>
  );
}

export { BottomDock, Fab };
