import { useLocalSearchParams } from "expo-router";

import { CancelBooking } from "@/components/booking/cancel-booking";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in Staff → doctor, so every link stays in this tab.
// 15 Cancel Booking.
export default function BoardCancelRoute() {
  const { doctor, appointment } = useLocalSearchParams<{ doctor: string; appointment: string }>();
  return <CancelBooking id={appointment} root={stackBoardPaths(`/staff/doctor/${doctor}/board`, `/staff/doctor/${doctor}/schedule`).bookingRoot} />;
}
