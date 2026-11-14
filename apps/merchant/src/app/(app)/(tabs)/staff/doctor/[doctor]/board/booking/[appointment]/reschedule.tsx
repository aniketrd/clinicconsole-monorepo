import { useLocalSearchParams } from "expo-router";

import { RescheduleBooking } from "@/components/booking/reschedule-booking";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in Staff → doctor, so every link stays in this tab.
// 12b Reschedule.
export default function BoardRescheduleRoute() {
  const { doctor, appointment } = useLocalSearchParams<{ doctor: string; appointment: string }>();
  return <RescheduleBooking id={appointment} root={stackBoardPaths(`/staff/doctor/${doctor}/board`, `/staff/doctor/${doctor}/schedule`).bookingRoot} />;
}
