import { View } from "react-native";

import { ChevronRight } from "@/components/icons";
import { StaffBadges, StaffTile, type StaffLook } from "@/components/staff/staff-look";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";

type StaffRowProps = {
  person: StaffLook;
  name: string;
  caption: string;
  onPress: () => void;
  // Badges after the role ones, e.g. Invited on the Pending tab.
  extraBadges?: React.ReactNode;
};

// One person on Staff (23, 23b): tile, name, caption, badges, chevron.
export function StaffRow({ person, name, caption, onPress, extraBadges }: StaffRowProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${caption}`}
      onPress={onPress}
      pressedScale={0.98}
      className="w-full flex-row items-center gap-3 rounded-2xl bg-card py-3 pl-3.5 pr-3 shadow-rest"
    >
      <StaffTile person={person} size="row" />
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
          {caption}
        </Text>
        <View className="mt-1.5">
          <StaffBadges person={person}>{extraBadges}</StaffBadges>
        </View>
      </View>
      <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
    </PressableScale>
  );
}
