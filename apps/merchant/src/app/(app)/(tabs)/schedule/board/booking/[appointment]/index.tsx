import { useLocalSearchParams } from "expo-router";

import { BookingDetail } from "@/components/booking/booking-detail";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// 10 Booking detail.
export default function BoardIndexRoute() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <BookingDetail id={appointment} root={stackBoardPaths("/schedule/board", "/schedule").bookingRoot} />;
}
