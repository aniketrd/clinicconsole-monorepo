import { useLocalSearchParams } from "expo-router";

import { BookingDetail } from "@/components/booking/booking-detail";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in Staff → doctor, so every link stays in this tab.
// 10 Booking detail.
export default function BoardIndexRoute() {
  const { doctor, appointment } = useLocalSearchParams<{ doctor: string; appointment: string }>();
  return <BookingDetail id={appointment} root={stackBoardPaths(`/staff/doctor/${doctor}/board`, `/staff/doctor/${doctor}/schedule`).bookingRoot} />;
}
