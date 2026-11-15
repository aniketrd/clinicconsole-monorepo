import { useTranslation } from "react-i18next";

import { sessionPart } from "@/components/booking/booking-format";
import { dayDate, specialtyName, timeRange } from "@/components/doctor/doctor-format";
import { formatDate } from "@/lib/format-date";
import { SessionCard } from "@/components/ui/session-card";
import type { BoardSession, SessionSummary } from "@/hooks/use-today";

type BoardCardProps = {
  session: BoardSession;
  summary: SessionSummary;
  // The board (07): "Today · 09:00 – 13:00", or the date on another day (07d, 07e).
  day?: string;
  children?: React.ReactNode;
};

// The doctor's session card (06, 07): edges and badge by status, times and chamber,
// progress and Done / Waiting / Booked x/limit.
export function BoardCard({ session, summary, day, children }: BoardCardProps) {
  const { t, i18n } = useTranslation();
  const { doctor } = session;
  const times = timeRange(session.start_time, session.end_time);
  return (
    <SessionCard
      status={summary.status}
      statusLabel={t(`enums.session_status.${session.status}`)}
      specialty={doctor.specialty_code ?? ""}
      specialtyLabel={specialtyName(t, doctor) ?? ""}
      doctorName={doctor.full_name}
      time={
        !day
          ? times
          : session.session_date === day
            ? t("board.todayTimes", { time: times })
            : `${formatDate(dayDate(session.session_date), i18n.language)} · ${times}`
      }
      chamber={doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : ""}
      part={{ code: sessionPart(session), label: t(`parts.${sessionPart(session)}`) }}
      counts={{
        done: summary.done,
        waiting: summary.waiting,
        booked: summary.booked - summary.done - summary.waiting,
        limit: summary.limit,
      }}
      countLabels={{ done: t("session.done"), waiting: t("session.waiting"), booked: t("session.booked") }}
    >
      {children}
    </SessionCard>
  );
}
