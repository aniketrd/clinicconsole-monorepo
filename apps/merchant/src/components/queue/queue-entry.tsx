import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { Check, ChevronRight, ClipboardCheck, Megaphone, RotateCcw, Star } from "@/components/icons";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { QueueRow } from "@/components/ui/queue-row";
import { RowMenu, type RowMenuActions } from "@/components/queue/row-menu";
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
  // The board (07c): a not-here row gets Return.
  onReturn?: (row: BoardRow) => void;
  // My Queue (08): badges only, no buttons.
  readOnly?: boolean;
  // Session history (07d): the visit times, appended to the meta line.
  detail?: string;
  // The ⋮ menu (07g, plan 22): where this stack's booking screens live, and its quick actions.
  bookingRoot?: string;
  menuActions?: RowMenuActions;
};

// One patient in Next in line: tapping opens Booking (10). Trailing: Call Next, Check
// In for a booking, or a badge (Priority, Checked In, Not here).
function QueueEntryBase({
  row,
  callNext = false,
  ended = false,
  busy,
  onOpen,
  onCheckIn,
  onCallNext,
  onReturn,
  readOnly = false,
  detail,
  bookingRoot,
  menuActions,
}: QueueEntryProps) {
  const { t } = useTranslation();
  const name = row.patient.full_name;
  const skipped = row.status === "skipped";
  // "68 F · Elderly" for a priority patient (07); "61 F · Not here" next to Return (07c).
  const meta = [
    ageGender(t, row.patient.gender, ageOf(row.patient)),
    row.priority_at && row.priority_reason && row.status === "checked_in"
      ? t(`enums.priority_reason.${row.priority_reason}`)
      : null,
    skipped && onReturn && !readOnly && !ended ? t("enums.appointment_status.skipped") : null,
    detail ?? null,
  ]
    .filter(Boolean)
    .join(" · ");

  let trailing: React.ReactNode;
  if (ended) {
    // Read-only boards (07d, 07e): the status, then a chevron to Booking detail.
    trailing = (
      <View className="flex-row items-center gap-1.5">
        <BookingStatusBadge status={row.status} />
        <Icon as={ChevronRight} size="md" className="text-muted-foreground" />
      </View>
    );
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
  } else if (skipped && onReturn && !readOnly) {
    trailing = (
      <Button
        variant="add"
        size="sm"
        onPress={() => onReturn(row)}
        isDisabled={busy === `return:${row.id}`}
        hitSlop={HIT_SLOP}
        accessibilityLabel={`${t("board.return")}, ${name}`}
      >
        {busy === `return:${row.id}` ? <ButtonSpinner /> : <ButtonIcon as={RotateCcw} />}
        <ButtonText maxFontSizeMultiplier={1.3}>{t("board.return")}</ButtonText>
      </Button>
    );
  } else if (row.status === "booked" && !readOnly) {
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
  } else if (row.status === "checked_in" && readOnly) {
    // The doctor's view (08): checked-in patients are waiting for them.
    trailing = (
      <Badge variant="butter" dot>
        <BadgeText>{t("session.waiting")}</BadgeText>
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

  const menu =
    !ended && !readOnly && bookingRoot && menuActions ? (
      <RowMenu row={row} bookingRoot={bookingRoot} actions={menuActions} />
    ) : null;
  const card = (
    <QueueRow
      token={row.token}
      name={name}
      meta={meta}
      trailing={
        menu ? (
          <View className="flex-row items-center gap-1">
            {trailing}
            {menu}
          </View>
        ) : (
          trailing
        )
      }
    />
  );
  // My Queue rows open nothing, so the doctor can't jump away mid-visit.
  if (readOnly) return card;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t("token.label")} ${row.token}, ${name}`}
      onPress={() => onOpen(row)}
    >
      {card}
    </PressableScale>
  );
}

export const QueueEntry = memo(QueueEntryBase);
