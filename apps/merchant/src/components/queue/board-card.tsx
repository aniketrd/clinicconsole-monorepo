import { useTranslation } from "react-i18next";

import { specialtyName, timeRange } from "@/components/doctor/doctor-format";
import { SessionCard } from "@/components/ui/session-card";
import type { BoardSession, SessionSummary } from "@/hooks/use-today";

type BoardCardProps = {
  session: BoardSession;
  summary: SessionSummary;
  // "Today · " before the times on the board (07).
  today?: boolean;
  children?: React.ReactNode;
};

// The doctor's session card (06, 07): edges and badge by status, times and chamber,
// progress and Done / Waiting / Booked x/limit.
export function BoardCard({ session, summary, today = false, children }: BoardCardProps) {
  const { t } = useTranslation();
  const { doctor } = session;
  const times = timeRange(session.start_time, session.end_time);
  return (
    <SessionCard
      status={summary.status}
      statusLabel={t(`enums.session_status.${session.status}`)}
      specialty={doctor.specialty_code ?? ""}
      specialtyLabel={specialtyName(t, doctor) ?? ""}
      doctorName={doctor.full_name}
      time={today ? t("board.todayTimes", { time: times }) : times}
      chamber={doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : ""}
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
