import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";

// 12 New Booking from Today's Book button. ?patient= chooses that patient.
export default function TodayNewBookingScreen() {
  const { patient } = useLocalSearchParams<{ patient?: string }>();
  return <BookingForm root="/today/booking" patientId={patient} />;
}
