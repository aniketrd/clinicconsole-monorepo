import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Ticket } from "@/components/icons";
import { timeRange, weekdayLetters, weekdayNames } from "@/components/doctor/doctor-format";
import { EditButton } from "@/components/ui/edit-button";
import { Icon } from "@/components/ui/icon";
import { SessionTile } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { WeekdayDots } from "@/components/ui/weekday-dots";
import type { Block, Part } from "@/hooks/use-doctor";

// 20 Weekly schedule: one card per part. Set up: times, token limit, days.
// Not set: "Not set · Tap to add days and times". The card and its pencil (top
// right, DESIGN.md "Pencil vs chevron") open 21.
export function PartCard({ part, block, onPress }: { part: Part; block: Block | undefined; onPress: () => void }) {
  const { t } = useTranslation();
  const name = t(`parts.${part}`);
  const label = block
    ? `${name}, ${timeRange(block.start_time, block.end_time)}`
    : `${name}, ${t("doctor.notSet")}`;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      pressedScale={0.98}
      className="w-full gap-3 rounded-2xl bg-card px-4 py-3.5 shadow-rest"
    >
      <View className="flex-row items-start gap-3">
        <SessionTile part={part} />
        <View className="flex-1 self-center">
          <Text variant="row-title">{name}</Text>
          <Text variant="caption" className="text-muted-foreground">
            {block ? timeRange(block.start_time, block.end_time) : t("doctor.notSet")}
          </Text>
        </View>
        {block?.token_limit ? (
          <View
            className="flex-row items-center gap-1 self-center"
            accessible
            accessibilityLabel={t("doctor.tokenLimitA11y", { count: block.token_limit })}
          >
            <Icon as={Ticket} size="sm" className="text-muted-foreground" />
            <Text variant="caption" className="text-muted-foreground">
              {block.token_limit}
            </Text>
          </View>
        ) : null}
        <EditButton label={t("schedule.editPart", { part: name })} onPress={onPress} />
      </View>
      {block ? <WeekdayDots days={block.weekdays} letters={weekdayLetters(t)} names={weekdayNames(t)} /> : null}
    </PressableScale>
  );
}
