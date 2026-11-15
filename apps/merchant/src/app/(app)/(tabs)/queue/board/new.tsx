import { useGlobalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";
import { stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's My queue tab, so every link stays in this tab.
// 12 New Booking, for Book Follow-up from a visit opened here (?patient=&doctor=&followUp=&from=).
export default function BoardNewBookingRoute() {
  const query = useGlobalSearchParams<{ patient?: string; doctor?: string; followUp?: string; from?: string }>();
  const paths = stackBoardPaths("/queue/board", "/queue");
  return (
    <BookingForm
      root={paths.bookingRoot}
      patientId={query.patient}
      doctorId={query.doctor}
      followUpOf={query.followUp}
      followUpFrom={query.from}
    />
  );
}
