import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";

// 12d Walk In: New Booking locked to ?session= (today), checked in on Book.
// ?patient= chooses that patient (back from New Patient).
export default function WalkInScreen() {
  const { session, patient } = useLocalSearchParams<{ session: string; patient?: string }>();
  return <BookingForm root="/today/booking" walkInSessionId={session} patientId={patient} />;
}
