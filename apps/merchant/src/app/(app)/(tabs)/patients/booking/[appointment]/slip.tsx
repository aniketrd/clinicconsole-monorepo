import { useLocalSearchParams } from "expo-router";

import { BookingView } from "@/components/booking/booking-view";

// 13 Booked: the token slip, shown right after booking (plan 20).
export default function BookingScreen() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <BookingView id={appointment} root="/patients/booking" />;
}
