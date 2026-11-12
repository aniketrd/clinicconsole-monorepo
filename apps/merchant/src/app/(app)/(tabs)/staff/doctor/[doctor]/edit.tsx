import { useLocalSearchParams } from "expo-router";

import { DoctorEdit } from "@/components/doctor/doctor-edit";

// 20b Edit Doctor, from the Doctor screen's pencil.
export default function EditDoctorRoute() {
  const { doctor } = useLocalSearchParams<{ doctor: string }>();
  return <DoctorEdit doctorId={doctor} />;
}
