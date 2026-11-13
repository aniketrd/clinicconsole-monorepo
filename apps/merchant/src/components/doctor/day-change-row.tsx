import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { CircleX, Clock } from "@/components/icons";
import { dayMonth, shortDay, timeRange } from "@/components/doctor/doctor-format";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import type { DaySession } from "@/hooks/use-doctor";

// 20 "Changes to one day" and 29 "Coming up": a cancelled day or a new time.
// Tapping opens 22 on that date (and on the session, unless it was cancelled).
export function DayChangeRow({ session, base }: { session: DaySession; base?: string }) {
  const { t, i18n } = useTranslation();
  const part = t(`parts.${session.name ?? "morning"}`);
  const cancelled = session.status === "cancelled";
  const detail = cancelled
    ? [
        session.cancel_note,
        session.rescheduled ? t("doctor.rescheduledCount", { count: session.rescheduled }) : null,
        session.cancelledPatients ? t("doctor.cancelledCount", { count: session.cancelledPatients }) : null,
      ]
    : [timeRange(session.start_time, session.end_time)];
  const caption = detail.filter(Boolean).join(" · ");

  const open = () =>
    router.push(
      `${base}/day?date=${session.session_date}${cancelled ? "" : `&session=${session.id}`}` as Href,
    );

  const row = (
    <Card className="flex-row items-center gap-3 py-3 pl-3.5 pr-3">
      <View className="min-h-14 min-w-[58px] items-center justify-center rounded-lg bg-tonal px-2 py-1.5">
        <Text variant="caption" className="text-muted-foreground">
          {shortDay(t, session.session_date)}
        </Text>
        <Text variant="row-title">{dayMonth(session.session_date, i18n.language)}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text variant="row-title">
          {t(cancelled ? "doctor.partCancelled" : "doctor.partNewTime", { part })}
        </Text>
        {caption ? (
          <Text variant="caption" numberOfLines={2} className="text-muted-foreground">
            {caption}
          </Text>
        ) : null}
      </View>
      <Badge variant={cancelled ? "rose" : "butter"}>
        <BadgeIcon as={cancelled ? CircleX : Clock} />
        <BadgeText>{t(cancelled ? "doctor.badgeCancelled" : "doctor.badgeNewTime")}</BadgeText>
      </Badge>
    </Card>
  );
  if (!base) return row;
  return (
    <PressableScale
      pressedScale={0.98}
      onPress={open}
      accessibilityRole="button"
      accessibilityHint={t("changeDay.tapToChange")}
    >
      {row}
    </PressableScale>
  );
}
