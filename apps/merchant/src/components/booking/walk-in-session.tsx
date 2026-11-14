import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { sessionPart } from "@/components/booking/booking-format";
import { specialtyName, timeRange } from "@/components/doctor/doctor-format";
import { Lock, Moon, Sun, Sunset, Ticket } from "@/components/icons";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { summarise, type BoardSession } from "@/hooks/use-today";
import { formatToken } from "@/lib/format-token";

const PART_ICONS = { morning: Sun, afternoon: Sunset, evening: Moon } as const;
const STATUS_BADGE = { live: "mint", paused: "butter", upcoming: "neutral", ended: "neutral" } as const;

// 12d Walk In: the session from the board, locked. Doctor, status, part and times,
// x/limit booked, and the token the walk-in will get, checked in on Book.
export function WalkInSession({ session, loading }: { session: BoardSession | undefined; loading: boolean }) {
  const { t, i18n } = useTranslation();
  return (
    <View className="gap-2">
      <View className="min-h-7 flex-row items-center justify-between gap-3">
        <Text variant="section" accessibilityRole="header">
          {t("walkIn.session")}
        </Text>
        <View className="flex-row items-center gap-1">
          <Icon as={Lock} size="xs" className="text-muted-foreground" />
          <Text variant="caption" className="text-muted-foreground">
            {t("walkIn.fromBoard")}
          </Text>
        </View>
      </View>
      {!session ? (
        loading ? <Skeleton className="h-[132px] rounded-xl" /> : (
          <Text variant="body" className="text-muted-foreground">
            {t("board.notFound")}
          </Text>
        )
      ) : (
        <WalkInCard session={session} locale={i18n.language} />
      )}
    </View>
  );
}

function WalkInCard({ session, locale }: { session: BoardSession; locale: string }) {
  const { t } = useTranslation();
  const summary = summarise(session);
  const part = sessionPart(session);
  const { doctor } = session;
  const caption = [specialtyName(t, doctor), doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <View className="w-full gap-2.5 rounded-xl border-2 border-strong bg-selected-fill p-[13.5px]">
      <View className="flex-row items-center gap-3">
        <SpecialtyTile specialty={doctor.specialty_code ?? ""} />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title" numberOfLines={2}>
            {doctor.full_name}
          </Text>
          {caption ? (
            <Text variant="caption" className="text-muted-foreground">
              {caption}
            </Text>
          ) : null}
        </View>
        <Badge variant={STATUS_BADGE[summary.status]} dot>
          <BadgeText>{t(`enums.session_status.${session.status}`)}</BadgeText>
        </Badge>
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
          <Icon as={PART_ICONS[part]} size="sm" className="text-strong" />
          <Text variant="label">{t(`parts.${part}`)} ·</Text>
          <Text variant="label" className="text-strong">
            {timeRange(session.start_time, session.end_time)}
          </Text>
        </View>
        <Text variant="caption" className="text-muted-foreground">
          {summary.limit == null
            ? t("booking.bookedCount", { booked: summary.booked })
            : t("booking.bookedOf", { booked: summary.booked, limit: summary.limit })}
        </Text>
      </View>
      <View className="flex-row items-center gap-1.5">
        <Icon as={Ticket} size="sm" className="text-strong" />
        <Text variant="body" className="flex-1">
          {t("walkIn.nextToken", { token: formatToken(session.next_token, locale) })}
        </Text>
      </View>
    </View>
  );
}
