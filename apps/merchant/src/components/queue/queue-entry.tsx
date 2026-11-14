import { memo } from "react";
import { useTranslation } from "react-i18next";

import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { Check, ClipboardCheck, Megaphone, Star } from "@/components/icons";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { QueueRow } from "@/components/ui/queue-row";
import type { BoardRow } from "@/hooks/use-today";

type QueueEntryProps = {
  row: BoardRow;
  // Today's card shows Call Next on the first checked-in row (06); the board keeps it
  // in the dock (07).
  callNext?: boolean;
  // An ended session lists every visit with its status badge.
  ended?: boolean;
  busy: string | null;
  onOpen: (row: BoardRow) => void;
  onCheckIn: (row: BoardRow) => void;
  onCallNext?: () => void;
};

// One patient in Next in line: tapping opens the slip (13). Trailing: Call Next, Check
// In for a booking, or a badge (Priority, Checked In, Not here).
function QueueEntryBase({ row, callNext = false, ended = false, busy, onOpen, onCheckIn, onCallNext }: QueueEntryProps) {
  const { t } = useTranslation();
  const name = row.patient.full_name;
  const meta = ageGender(t, row.patient.gender, ageOf(row.patient));

  let trailing: React.ReactNode;
  if (ended) {
    trailing = <BookingStatusBadge status={row.status} />;
  } else if (callNext && onCallNext) {
    trailing = (
      <Button
        variant="add"
        size="sm"
        onPress={onCallNext}
        isDisabled={busy !== null}
        hitSlop={HIT_SLOP}
        accessibilityLabel={`${t("today.callNext")}, ${name}`}
      >
        {busy === "call-next" ? <ButtonSpinner /> : <ButtonIcon as={Megaphone} />}
        <ButtonText maxFontSizeMultiplier={1.3}>{t("today.callNext")}</ButtonText>
      </Button>
    );
  } else if (row.status === "booked") {
    trailing = (
      <Button
        variant="add"
        size="sm"
        onPress={() => onCheckIn(row)}
        isDisabled={busy === `check-in:${row.id}`}
        hitSlop={HIT_SLOP}
        accessibilityLabel={`${t("today.checkIn")}, ${name}`}
      >
        {busy === `check-in:${row.id}` ? <ButtonSpinner /> : <ButtonIcon as={ClipboardCheck} />}
        <ButtonText maxFontSizeMultiplier={1.3}>{t("today.checkIn")}</ButtonText>
      </Button>
    );
  } else if (row.status === "checked_in" && row.priority_at) {
    trailing = (
      <Badge variant="rose">
        <BadgeIcon as={Star} />
        <BadgeText>{t("today.priority")}</BadgeText>
      </Badge>
    );
  } else if (row.status === "checked_in") {
    trailing = (
      <Badge variant="mint">
        <BadgeIcon as={Check} />
        <BadgeText>{t("enums.appointment_status.checked_in")}</BadgeText>
      </Badge>
    );
  } else {
    trailing = <BookingStatusBadge status={row.status} />;
  }

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t("token.label")} ${row.token}, ${name}`}
      onPress={() => onOpen(row)}
    >
      <QueueRow token={row.token} name={name} meta={meta} trailing={trailing} />
    </PressableScale>
  );
}

export const QueueEntry = memo(QueueEntryBase);
