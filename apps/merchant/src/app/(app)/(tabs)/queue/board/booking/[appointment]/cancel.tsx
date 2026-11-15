import { useLocalSearchParams } from "expo-router";

import { CancelBooking } from "@/components/booking/cancel-booking";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's My queue tab, so every link stays in this tab.
// 15 Cancel Booking.
export default function BoardCancelRoute() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <CancelBooking id={appointment} root={stackBoardPaths("/queue/board", "/queue").bookingRoot} />;
}
