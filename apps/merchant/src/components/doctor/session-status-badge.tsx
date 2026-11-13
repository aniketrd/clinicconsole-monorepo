import { useTranslation } from "react-i18next";

import { CircleCheck, CircleX, Clock } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import type { DaySession } from "@/hooks/use-doctor";

// A session's state on 22 and 29: Cancelled (rose), Live / Paused (dot), Ended,
// New Time (changed for that date), else Upcoming when `upcoming` asks for it.
export function SessionStatusBadge({ session, upcoming = false }: { session: DaySession; upcoming?: boolean }) {
  const { t } = useTranslation();
  if (session.status === "cancelled") {
    return (
      <Badge variant="rose">
        <BadgeIcon as={CircleX} />
        <BadgeText>{t("doctor.badgeCancelled")}</BadgeText>
      </Badge>
    );
  }
  if (session.status === "live" || session.status === "paused") {
    return (
      <Badge variant={session.status === "live" ? "mint" : "butter"} dot>
        <BadgeText>{t(`enums.session_status.${session.status}`)}</BadgeText>
      </Badge>
    );
  }
  if (session.status === "ended") {
    return (
      <Badge variant="neutral">
        <BadgeIcon as={CircleCheck} />
        <BadgeText>{t("enums.session_status.ended")}</BadgeText>
      </Badge>
    );
  }
  if (session.is_custom) {
    return (
      <Badge variant="butter">
        <BadgeIcon as={Clock} />
        <BadgeText>{t("doctor.badgeNewTime")}</BadgeText>
      </Badge>
    );
  }
  return upcoming ? (
    <Badge variant="neutral" dot>
      <BadgeText>{t("enums.session_status.scheduled")}</BadgeText>
    </Badge>
  ) : null;
}
