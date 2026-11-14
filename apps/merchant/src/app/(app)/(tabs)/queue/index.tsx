import { useTranslation } from "react-i18next";

import { dayDate } from "@/components/doctor/doctor-format";
import { MyQueue } from "@/components/queue/my-queue";
import { AppHeader } from "@/components/ui/app-header";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useHospitalSchedule, hospitalDay } from "@/hooks/use-doctor";
import { formatDate } from "@/lib/format-date";

// 08 My Queue, the doctor's home tab (plan 19).
export default function QueueTab() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const schedule = useHospitalSchedule(member?.hospital_id);
  const day = schedule.data ? hospitalDay(schedule.data.time_zone) : undefined;
  return (
    <MyQueue
      top={
        <AppHeader
          variant="tab"
          hospitalName={member?.hospital_name}
          title={t("myQueue.title")}
          aside={day ? formatDate(dayDate(day), i18n.language) : undefined}
          userName={member?.hospital_name}
        />
      }
      endHref={(sessionId) => `/queue/end?session=${sessionId}`}
      scheduleHref={() => "/schedule"}
    />
  );
}
