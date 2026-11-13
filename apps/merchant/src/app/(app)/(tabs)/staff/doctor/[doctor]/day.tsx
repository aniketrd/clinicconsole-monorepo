import { useLocalSearchParams } from "expo-router";

import { ChangeDay } from "@/components/doctor/change-day";

// 22 Change a Day, from the Doctor screen; `date` and `session` open a tapped session.
export default function StaffDoctorDay() {
  const { doctor, date, session } = useLocalSearchParams<{ doctor: string; date?: string; session?: string }>();
  return <ChangeDay doctorId={doctor} initialDate={date} initialSession={session} />;
}
