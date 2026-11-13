import { useLocalSearchParams } from "expo-router";

import { PatientForm } from "@/components/patient/patient-form";
import { cleanPhoneInput } from "@/components/patient/patient-format";

// 19b New Patient. ?phone= comes from a search (11b, 11c) or 19's Add Someone.
export default function NewPatientScreen() {
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  return <PatientForm initialPhone={phone ? cleanPhoneInput(phone) : undefined} />;
}
