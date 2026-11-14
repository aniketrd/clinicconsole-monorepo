import { useLocalSearchParams } from "expo-router";

import { BookingDetail } from "@/components/booking/booking-detail";

// 10 Booking detail: every booking opens here (plan 20).
export default function BookingDetailScreen() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <BookingDetail id={appointment} root="/patients/booking" />;
}
