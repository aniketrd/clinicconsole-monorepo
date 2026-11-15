import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { Star } from "@/components/icons";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { PartTag } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import type { DayBooking } from "@/hooks/use-booking";

// Lists that mix doctors (28; plan 24) name the doctor and the session's part on every
// row, so a row makes sense on its own once headers scroll away.
export type BookingRowDoctor = { name: string; part: "morning" | "afternoon" | "evening" };

// One booking (plan 24, DESIGN.md "Booking row"): a full-height stub; the patient's name,
// "54 M · ★ Priority" and the doctor on the left; the status badge over the part tag on
// the right, so both line up in one column down the list. With the doctor reads Now.
export function BookingRow({ row, onPress, doctor }: { row: DayBooking; onPress: () => void; doctor?: BookingRowDoctor }) {
  const { t } = useTranslation();
  const age = ageGender(t, row.patient.gender, ageOf(row.patient));
  const priority = Boolean(row.priority_at);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[
        `${t("token.label")} ${row.token}`,
        row.patient.full_name,
        age,
        priority ? t("booking.priority") : null,
        doctor ? doctor.name : null,
        doctor ? t(`parts.${doctor.part}`) : null,
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
      pressedScale={0.98}
      className="w-full flex-row items-stretch gap-3 rounded-2xl bg-card px-3 py-2.5 shadow-card"
    >
      {/* The stub runs the row's full height, as on the Booking ticket. */}
      {/* One stub rule everywhere: peach NOW while with the doctor, tint TOKEN otherwise. */}
      <TokenStub value={row.token} now={row.status === "in_consultation"} className="self-stretch" />
      <View className="flex-1 justify-center gap-0.5">
        <Text variant="row-title" numberOfLines={2}>
          {row.patient.full_name}
        </Text>
        <View className="flex-row flex-wrap items-center gap-x-1">
          <Text variant="caption" className="text-muted-foreground">
            {age}
          </Text>
          {/* Priority keeps its word and icon (clinical warnings rule), as on the board. */}
          {priority ? (
            <>
              <Text variant="caption" className="text-muted-foreground">
                ·
              </Text>
              <Icon as={Star} size="xs" className="text-rose-foreground" />
              <Text variant="caption" className="font-semibold text-rose-foreground">
                {t("booking.priority")}
              </Text>
            </>
          ) : null}
        </View>
        {doctor ? (
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {doctor.name}
          </Text>
        ) : null}
      </View>
      <View className="items-end justify-between gap-2">
        {/* Badges align themselves to the start; a wrapper keeps them flush right. */}
        <View>
          {row.status === "in_consultation" ? (
            <Badge variant="peach" dot>
              <BadgeText>{t("booking.now")}</BadgeText>
            </Badge>
          ) : (
            <BookingStatusBadge status={row.status} />
          )}
        </View>
        {doctor ? <PartTag part={doctor.part} label={t(`parts.${doctor.part}`)} size="sm" /> : null}
      </View>
    </PressableScale>
  );
}
