import { useLocalSearchParams } from "expo-router";

import { PatientForm } from "@/components/patient/patient-form";
import { cleanPhoneInput } from "@/components/patient/patient-format";

// New Booking's own paths and Walk In: Bookings, Patients, Today, and the board stacks
// under Schedule and Staff → doctor (plans 16, 18, 21).
const UUID = "[0-9a-f-]{36}";
const RETURN_PATHS = new RegExp(
  `^/((bookings/new|patients/book|today/new|today/walk-in\\?session=${UUID})|((schedule|queue|staff/doctor/${UUID})/board/(new|walk-in\\?session=${UUID})))$`,
);

// 19b New Patient. ?phone= comes from a search (11b, 11c) or 19's Add Someone.
export default function NewPatientScreen() {
  const { phone, then } = useLocalSearchParams<{ phone?: string; then?: string }>();
  // ?then= is New Booking's path: saving returns there with the new patient (plan 16).
  // Only New Booking's own paths (Bookings, Patients, Today) and Walk In (plan 18).
  const back = then && RETURN_PATHS.test(then) ? then : undefined;
  return <PatientForm initialPhone={phone ? cleanPhoneInput(phone) : undefined} then={back} />;
}
