import { useLocalSearchParams } from "expo-router";

import { PatientForm } from "@/components/patient/patient-form";
import { cleanPhoneInput } from "@/components/patient/patient-format";

const RETURN_PATHS = /^\/(bookings\/new|patients\/book|today\/new|today\/walk-in\?session=[0-9a-f-]{36})$/;

// 19b New Patient. ?phone= comes from a search (11b, 11c) or 19's Add Someone.
export default function NewPatientScreen() {
  const { phone, then } = useLocalSearchParams<{ phone?: string; then?: string }>();
  // ?then= is New Booking's path: saving returns there with the new patient (plan 16).
  // Only New Booking's own paths (Bookings, Patients, Today) and Walk In (plan 18).
  const back = then && RETURN_PATHS.test(then) ? then : undefined;
  return <PatientForm initialPhone={phone ? cleanPhoneInput(phone) : undefined} then={back} />;
}
