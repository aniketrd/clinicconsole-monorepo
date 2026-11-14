import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { hhmm } from "@/components/doctor/doctor-format";
import { LogOut } from "@/components/icons";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { hospitalTime } from "@/hooks/use-doctor";
import { minutesSince, type BoardRow, type BoardStatus } from "@/hooks/use-today";

type NowServingProps = {
  status: BoardStatus;
  row: BoardRow | null;
  waiting: number;
  startTime: string;
  pausedAt: string | null;
  endedAt: string | null;
  timeZone: string;
  now: Date;
  onCheckout?: () => void;
  checkingOut?: boolean;
};

// 06 and 07: who is with the doctor. Live with a patient: a tint panel with the NOW
// token and a tonal Checkout. Otherwise a field panel with an empty NOW stub and why:
// nobody called yet, on a break, not started, or ended.
export function NowServing({
  status,
  row,
  waiting,
  startTime,
  pausedAt,
  endedAt,
  timeZone,
  now,
  onCheckout,
  checkingOut = false,
}: NowServingProps) {
  const { t } = useTranslation();

  // Paused shows the break, as the server's now_serving does, even if a visit is open.
  if (row && status === "live") {
    const meta = `${ageGender(t, row.patient.gender, ageOf(row.patient))} · ${t("today.minutes", {
      n: minutesSince(row.called_at, now),
    })}`;
    return (
      <View className="flex-row items-center gap-3.5 rounded-xl bg-tint p-3.5 shadow-card">
        <TokenStub value={row.token} now notchClassName="bg-tint" />
        <View className="flex-1 gap-0.5">
          <Text variant="caption" className="text-muted-foreground">
            {t("token.nowServing")}
          </Text>
          <Text variant="row-title" numberOfLines={1}>
            {row.patient.full_name}
          </Text>
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {meta}
          </Text>
        </View>
        {onCheckout ? (
          <Button
            variant="tonal"
            size="sm"
            onPress={onCheckout}
            isDisabled={checkingOut}
            hitSlop={HIT_SLOP}
            accessibilityLabel={`${t("today.checkout")}, ${row.patient.full_name}`}
          >
            {checkingOut ? <ButtonSpinner /> : <ButtonIcon as={LogOut} />}
            <ButtonText maxFontSizeMultiplier={1.3}>{t("today.checkout")}</ButtonText>
          </Button>
        ) : null}
      </View>
    );
  }

  const [title, caption] =
    status === "paused"
      ? [t("today.onBreak"), t("today.pausedAgo", { n: minutesSince(pausedAt, now) })]
      : status === "upcoming"
        ? [t("today.notStarted"), t("today.startsAt", { time: hhmm(startTime) })]
        : status === "ended"
          ? [t("today.sessionEnded"), endedAt ? t("today.endedAt", { time: hospitalTime(timeZone, new Date(endedAt)) }) : ""]
          : [t("today.nobodyWithDoctor"), t("today.waitingCount", { count: waiting })];

  return (
    <View className="flex-row items-center gap-3.5 rounded-xl bg-field p-3.5">
      <TokenStub value={0} empty notchClassName="bg-field" />
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={2}>
          {title}
        </Text>
        {caption ? (
          <Text variant="caption" className="text-muted-foreground">
            {caption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
