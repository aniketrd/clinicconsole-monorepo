import type { Database } from "@clinicconsole/db-types";
import { useTranslation } from "react-i18next";

import { CalendarSync, Check, CircleCheck, CircleX, TimerOff, UserX } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";

type AppointmentStatus = Database["public"]["Enums"]["appointment_status"];

// Status colours by meaning (badge/index.tsx): mint done, butter waiting, neutral
// upcoming or over, rose cancelled, peach with the doctor now.
export function BookingStatusBadge({ status, confirmed = false }: { status: AppointmentStatus; confirmed?: boolean }) {
  const { t } = useTranslation();
  const label = t(`enums.appointment_status.${status}`);
  // On the token slip (13) a fresh booking reads Confirmed (mint), as designed.
  if (confirmed && status === "booked") {
    return (
      <Badge variant="mint">
        <BadgeIcon as={CircleCheck} />
        <BadgeText>{t("booking.confirmed")}</BadgeText>
      </Badge>
    );
  }
  switch (status) {
    case "completed":
      return (
        <Badge variant="mint">
          <BadgeIcon as={Check} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "cancelled":
      return (
        <Badge variant="rose">
          <BadgeIcon as={CircleX} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "rescheduled":
      return (
        <Badge variant="neutral">
          <BadgeIcon as={CalendarSync} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "no_show":
      return (
        <Badge variant="neutral">
          <BadgeIcon as={UserX} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "not_seen":
      return (
        <Badge variant="neutral">
          <BadgeIcon as={TimerOff} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "checked_in":
    case "skipped":
      return (
        <Badge variant="butter" dot>
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "in_consultation":
      return (
        <Badge variant="peach" dot>
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" dot>
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
  }
}
