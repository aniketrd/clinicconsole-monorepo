import { useLocalSearchParams } from "expo-router";

import { BookingView } from "@/components/booking/booking-view";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in Staff → doctor, so every link stays in this tab.
// 13 the token slip.
export default function BoardSlipRoute() {
  const { doctor, appointment } = useLocalSearchParams<{ doctor: string; appointment: string }>();
  return <BookingView id={appointment} root={stackBoardPaths(`/staff/doctor/${doctor}/board`, `/staff/doctor/${doctor}/schedule`).bookingRoot} />;
}
