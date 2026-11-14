import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Check } from "@/components/icons";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

export type TimelineStep = {
  label: string;
  time: string | null;
  // done: mint check; now: peach dot with a Now badge; pending: grey; end: an ending off
  // the usual path (cancelled, no-show…), shown with its status badge.
  state: "done" | "now" | "pending" | "end";
  badge?: React.ReactNode;
};

// 10's "Status": one row per step, joined by a line, with the time on the right.
export function StatusTimeline({ steps }: { steps: TimelineStep[] }) {
  const { t } = useTranslation();
  return (
    <Card className="gap-0 px-4 py-3">
      {steps.map((step, index) => (
        <View key={`${step.label}-${index}`} className="flex-row gap-3">
          <View className="items-center">
            <Dot state={step.state} />
            {index < steps.length - 1 ? <View className="w-[2px] flex-1 bg-border" /> : null}
          </View>
          <View className="min-h-12 flex-1 flex-row items-start justify-between gap-2 pb-3 pt-1.5">
            <View className="flex-1 flex-row flex-wrap items-center gap-2">
              <Text
                variant={step.state === "now" ? "row-title" : "label"}
                className={step.state === "pending" ? "text-muted-foreground" : ""}
              >
                {step.label}
              </Text>
              {step.state === "now" ? (
                <Badge variant="peach">
                  <BadgeText>{t("detail.now")}</BadgeText>
                </Badge>
              ) : null}
              {step.badge}
            </View>
            <Text
              variant={step.state === "now" ? "label" : "body"}
              className={step.state === "now" ? "" : "text-muted-foreground"}
            >
              {step.time ?? "—"}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

function Dot({ state }: { state: TimelineStep["state"] }) {
  if (state === "done") {
    return (
      <View className="h-8 w-8 items-center justify-center rounded-full bg-mint">
        <Icon as={Check} size="xs" className="text-mint-foreground" />
      </View>
    );
  }
  if (state === "now") {
    return (
      <View className="h-8 w-8 items-center justify-center rounded-full bg-primary">
        <View className="h-2.5 w-2.5 rounded-full bg-foreground" />
      </View>
    );
  }
  return (
    <View className="h-8 w-8 items-center justify-center rounded-full bg-neutral">
      <View className="h-2 w-2 rounded-full bg-neutral-foreground opacity-50" />
    </View>
  );
}
