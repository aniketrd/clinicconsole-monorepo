import { useLocalSearchParams } from "expo-router";

import { ChangeDay } from "@/components/doctor/change-day";

// 22 Change a Day, from the Doctor screen.
export default function StaffDoctorDay() {
  const { doctor } = useLocalSearchParams<{ doctor: string }>();
  return <ChangeDay doctorId={doctor} />;
}
