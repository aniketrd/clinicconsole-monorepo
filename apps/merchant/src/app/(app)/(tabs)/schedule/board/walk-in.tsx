import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// 12d Walk In.
export default function BoardWalkInRoute() {
  const { session, patient } = useLocalSearchParams<{ session: string; patient?: string }>();
  const paths = stackBoardPaths("/schedule/board", "/schedule");
  return (
    <BookingForm
      root={paths.bookingRoot}
      walkInSessionId={session}
      walkInPath={paths.walkIn(session)}
      patientId={patient}
    />
  );
}
