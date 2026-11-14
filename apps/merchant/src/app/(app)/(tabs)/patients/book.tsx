import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";

// 12 New Booking from the Patients tab: Book on 11, 11b and 19 (?patient=).
export default function BookPatientScreen() {
  const { patient } = useLocalSearchParams<{ patient?: string }>();
  return <BookingForm root="/patients/booking" patientId={patient} />;
}
