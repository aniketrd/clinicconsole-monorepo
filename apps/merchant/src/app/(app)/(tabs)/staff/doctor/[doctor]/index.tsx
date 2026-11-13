import { useLocalSearchParams } from "expo-router";

import { DoctorScreen } from "@/components/doctor/doctor-screen";

// 20 Doctor, opened from Staff Member (25c). Plan 10.
export default function StaffDoctor() {
  const { doctor } = useLocalSearchParams<{ doctor: string }>();
  return <DoctorScreen doctorId={doctor} base={`/staff/doctor/${doctor}`} />;
}
