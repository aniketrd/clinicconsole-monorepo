import { useLocalSearchParams } from "expo-router";

import { PatientForm } from "@/components/patient/patient-form";
import { cleanPhoneInput } from "@/components/patient/patient-format";

// New Booking's own paths and Walk In, in every stack that has them: Bookings, Patients,
// Today, and the board stacks under Schedule, Queue and Staff → doctor (plans 16, 18, 21).
const UUID = "[0-9a-f-]{36}";
const RETURN_PATHS = new RegExp(
  `^/((bookings/new|patients/book|today/new|today/walk-in\\?session=${UUID})|((schedule|queue|staff/doctor/${UUID})/board/(new|walk-in\\?session=${UUID})))$`,
);

// 19b New Patient. ?phone= comes from a search (11b, 11c) or 19's Add Someone. Each stack
// with New Booking has its own route to this screen, so the tab never changes mid-booking
// (plan 23); ?then= is New Booking's path, and saving goes back there with the patient.
export function NewPatientScreen() {
  const { phone, then } = useLocalSearchParams<{ phone?: string; then?: string }>();
  const back = then && RETURN_PATHS.test(then) ? then : undefined;
  return <PatientForm initialPhone={phone ? cleanPhoneInput(phone) : undefined} then={back} />;
}
