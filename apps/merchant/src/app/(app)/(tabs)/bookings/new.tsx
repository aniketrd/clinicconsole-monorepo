import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";

// 12 New Booking from the Bookings tab. ?patient= chooses that patient.
export default function NewBookingScreen() {
  const { patient } = useLocalSearchParams<{ patient?: string }>();
  return <BookingForm root="/bookings" patientId={patient} />;
}
