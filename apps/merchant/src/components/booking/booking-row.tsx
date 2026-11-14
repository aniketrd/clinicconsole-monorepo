import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { Badge, BadgeText } from "@/components/ui/badge";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import type { DayBooking } from "@/hooks/use-booking";

// One booking on Bookings (28): token, name, "54 M · Priority", and its status. The
// patient with the doctor reads Now (peach). Opens the slip (13).
export function BookingRow({ row, onPress }: { row: DayBooking; onPress: () => void }) {
  const { t } = useTranslation();
  const caption = [ageGender(t, row.patient.gender, ageOf(row.patient)), row.priority_at ? t("booking.priority") : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t("token.label")} ${row.token}, ${row.patient.full_name}, ${caption}`}
      onPress={onPress}
      pressedScale={0.98}
      className="w-full flex-row items-center gap-3 rounded-2xl bg-card px-3 py-2.5 shadow-card"
    >
      <TokenStub value={row.token} />
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={2}>
          {row.patient.full_name}
        </Text>
        <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
          {caption}
        </Text>
      </View>
      {/* Badges align themselves to the start; the row centres them, as designed. */}
      <View className="justify-center self-stretch">
        {row.status === "in_consultation" ? (
          <Badge variant="peach" dot>
            <BadgeText>{t("booking.now")}</BadgeText>
          </Badge>
        ) : (
          <BookingStatusBadge status={row.status} />
        )}
      </View>
    </PressableScale>
  );
}
