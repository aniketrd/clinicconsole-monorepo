import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { PatientForm } from "@/components/patient/patient-form";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { usePatient } from "@/hooks/use-patients";
import { errorMessage } from "@/lib/error-message";

// 19c Edit Patient: loads the patient, then the same form as New Patient.
export default function EditPatientScreen() {
  const { t } = useTranslation();
  const { patient: patientId } = useLocalSearchParams<{ patient: string }>();
  const patient = usePatient(patientId);

  if (patient.data) return <PatientForm patient={patient.data} />;
  if (patient.error) {
    return (
      <StatusScreen
        title={t("patients.notAvailable")}
        body={errorMessage(patient.error, t)}
        actionLabel={t("common.back")}
        onAction={() => router.back()}
      />
    );
  }
  return (
    <InnerScreen title={t("patients.editPatient")}>
      <Skeleton className="h-[300px] rounded-2xl" />
    </InnerScreen>
  );
}
