import { useLocalSearchParams } from "expo-router";

import { RescheduleBooking } from "@/components/booking/reschedule-booking";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// 12b Reschedule.
export default function BoardRescheduleRoute() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <RescheduleBooking id={appointment} root={stackBoardPaths("/schedule/board", "/schedule").bookingRoot} />;
}
