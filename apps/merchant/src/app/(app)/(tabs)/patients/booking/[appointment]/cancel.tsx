import { useLocalSearchParams } from "expo-router";

import { CancelBooking } from "@/components/booking/cancel-booking";

// 15 Cancel Booking.
export default function CancelBookingScreen() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <CancelBooking id={appointment} root="/patients/booking" />;
}
