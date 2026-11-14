import { useLocalSearchParams } from "expo-router";

import { PatientForm } from "@/components/patient/patient-form";
import { cleanPhoneInput } from "@/components/patient/patient-format";

// 19b New Patient. ?phone= comes from a search (11b, 11c) or 19's Add Someone.
export default function NewPatientScreen() {
  const { phone, then } = useLocalSearchParams<{ phone?: string; then?: string }>();
  // ?then= is New Booking's path: saving returns there with the new patient (plan 16).
  const back = then === "/bookings/new" || then === "/patients/book" ? then : undefined;
  return <PatientForm initialPhone={phone ? cleanPhoneInput(phone) : undefined} then={back} />;
}
