import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";

// 12 New Booking from Today's Book button. ?patient= chooses that patient.
export default function TodayNewBookingScreen() {
  // ?doctor=&followUp=&from= come from Book Follow-up on a finished visit (10c, plan 20).
  const { patient, doctor, followUp, from } = useLocalSearchParams<{
    patient?: string;
    doctor?: string;
    followUp?: string;
    from?: string;
  }>();
  return <BookingForm root="/today/booking" patientId={patient} doctorId={doctor} followUpOf={followUp} followUpFrom={from} />;
}
