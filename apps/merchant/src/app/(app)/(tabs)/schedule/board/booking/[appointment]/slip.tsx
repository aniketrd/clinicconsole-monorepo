import { useLocalSearchParams } from "expo-router";

import { BookingView } from "@/components/booking/booking-view";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// 13 the token slip.
export default function BoardSlipRoute() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <BookingView id={appointment} root={stackBoardPaths("/schedule/board", "/schedule").bookingRoot} />;
}
