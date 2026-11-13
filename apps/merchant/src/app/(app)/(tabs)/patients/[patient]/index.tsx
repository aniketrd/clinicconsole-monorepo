import { useLocalSearchParams } from "expo-router";

import { PatientView } from "@/components/patient/patient-view";

// 19 Patient.
export default function PatientScreen() {
  const { patient } = useLocalSearchParams<{ patient: string }>();
  return <PatientView patientId={patient} />;
}
