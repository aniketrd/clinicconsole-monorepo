import { useLocalSearchParams } from "expo-router";

import { BookingForm } from "@/components/booking/booking-form";

// 12 New Booking from the Patients tab: Book on 11, 11b and 19 (?patient=).
export default function BookPatientScreen() {
  // ?doctor=&followUp=&from= come from Book Follow-up on a finished visit (10c, plan 20).
  const { patient, doctor, followUp, from } = useLocalSearchParams<{
    patient?: string;
    doctor?: string;
    followUp?: string;
    from?: string;
  }>();
  return <BookingForm root="/patients/booking" patientId={patient} doctorId={doctor} followUpOf={followUp} followUpFrom={from} />;
}
