import { useLocalSearchParams } from "expo-router";

import { DoctorSchedule } from "@/components/doctor/doctor-schedule";

// 20d: a doctor's days, from 20 → Schedule.
export default function StaffDoctorSchedule() {
  const { doctor } = useLocalSearchParams<{ doctor: string }>();
  return <DoctorSchedule doctorId={doctor} />;
}
