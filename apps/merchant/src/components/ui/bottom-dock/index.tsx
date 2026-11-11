import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Plus, type LucideIcon } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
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
  accessibilityLabel: string;
  onPress: () => void;
  // Plus by default; Add Staff (23) uses UserPlus.
  icon?: LucideIcon;
};

// The round + button: New Booking, New Patient, Add Staff. Bottom-right,
// above the tab bar.
function Fab({ accessibilityLabel, onPress, icon = Plus }: FabProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="absolute bottom-4 right-4 h-[62px] w-[62px] items-center justify-center rounded-full bg-primary shadow-fab"
    >
      <Icon as={icon} size="xl" className="text-primary-foreground" />
    </PressableScale>
  );
}

export { BottomDock, Fab };
