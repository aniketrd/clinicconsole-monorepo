import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { sessionPart } from "@/components/booking/booking-format";
import { timeRange } from "@/components/doctor/doctor-format";
import { Moon, Sun, Sunset, Ticket, type LucideIcon } from "@/components/icons";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import type { Part } from "@/hooks/use-doctor";
import { formatToken } from "@/lib/format-token";

const PART_ICONS: Record<Part, LucideIcon> = { morning: Sun, afternoon: Sunset, evening: Moon };

type SessionOptionProps = {
  session: {
    start_time: string;
    end_time: string;
    name: string | null;
    token_limit: number | null;
    next_token: number;
    booked: number;
  };
  selected: boolean;
  // The next open part that day, named on a full card.
  nextOpen?: string;
  onPress: () => void;
};

// A session on New Booking (12): part, times, "x/limit booked", Available or Full, and
// the next token once chosen. A full session is greyed and can't be chosen.
export function SessionOption({ session, selected, nextOpen, onPress }: SessionOptionProps) {
  const { t, i18n } = useTranslation();
  const part = sessionPart(session);
  const full = session.token_limit != null && session.booked >= session.token_limit;
  const tone = selected ? "text-strong" : "text-foreground";
  const count =
    session.token_limit == null
      ? t("booking.bookedCount", { booked: session.booked })
      : t("booking.bookedOf", { booked: session.booked, limit: session.token_limit });

  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: full }}
      accessibilityLabel={`${t(`parts.${part}`)}, ${timeRange(session.start_time, session.end_time)}, ${count}`}
      onPress={onPress}
      disabled={full}
      pressedScale={0.98}
      className={`w-full gap-1.5 rounded-[18px] ${
        selected
          ? "border-2 border-strong bg-selected-fill p-[13.5px]"
          : full
            ? "border-[1.5px] border-transparent bg-tonal p-3.5 opacity-60"
            : "border-[1.5px] border-transparent bg-card p-3.5 shadow-rest"
      }`}
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-2">
          <Icon as={PART_ICONS[part]} size="md" className={selected ? "text-strong" : "text-muted-foreground"} />
          <Text variant="label">{t(`parts.${part}`)}</Text>
        </View>
        <Badge variant={full ? "rose" : "mint"} dot>
          <BadgeText>{full ? t("booking.full") : t("booking.available")}</BadgeText>
        </Badge>
      </View>
      <View className="flex-row items-baseline justify-between gap-3">
        <Text variant="row-title" className={tone}>
          {timeRange(session.start_time, session.end_time)}
        </Text>
        <Text variant="caption" className="text-muted-foreground">
          {count}
        </Text>
      </View>
      {full ? (
        <Text variant="caption" className="text-muted-foreground">
          {nextOpen ? t("booking.fullNext", { part: nextOpen }) : t("booking.fullNone")}
        </Text>
      ) : selected ? (
        <View className="flex-row items-center gap-2">
          <Icon as={Ticket} size="sm" className="text-strong" />
          <Text variant="caption">
            {t("booking.nextToken")} <Text variant="label">{formatToken(session.next_token, i18n.language)}</Text>
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}
