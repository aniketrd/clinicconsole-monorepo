import { Fragment } from "react";
import { View } from "react-native";

import { ChevronRight } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { Icon } from "@/components/ui/icon";
import { SettingTile, type Setting } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import type { LucideIcon } from "@/components/icons";

type SettingRowProps = {
  setting: Setting;
  title: string;
  caption?: string;
  // A row that opens something gets a chevron and is one touch target.
  onPress?: () => void;
  // Shown on the right instead of the chevron (a switch).
  right?: React.ReactNode;
  // Shown under the title row, full width (the language and appearance pills).
  below?: React.ReactNode;
};

// One row on Account (26): tile, title, caption, then a chevron, a switch, or a control
// under it. Rows that open a screen are whole touch targets ("links are whole cards or
// rows with a chevron").
export function SettingRow({ setting, title, caption, onPress, right, below }: SettingRowProps) {
  const content = (
    <View className="gap-3 py-3">
      <View className="min-h-11 flex-row items-center gap-3">
        <SettingTile setting={setting} />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title">{title}</Text>
          {caption ? (
            <Text variant="caption" className="text-muted-foreground">
              {caption}
            </Text>
          ) : null}
        </View>
        {right ?? (onPress ? <Icon as={ChevronRight} size="lg" className="text-muted-foreground" /> : null)}
      </View>
      {below}
    </View>
  );
  if (!onPress) return content;
  return (
    <PressableScale pressedScale={0.98} accessibilityRole="button" accessibilityLabel={title} onPress={onPress}>
      {content}
    </PressableScale>
  );
}

// A headed section (DESIGN.md "Section heading") holding rows in one white card,
// split by dividers.
export function SettingSection({ icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  const rows = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View className="gap-2">
      <SectionHeading icon={icon} title={title} />
      <Card className="px-4 py-1">
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <Divider /> : null}
            {row}
          </Fragment>
        ))}
      </Card>
    </View>
  );
}
