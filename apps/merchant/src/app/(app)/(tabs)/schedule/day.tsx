import { useLocalSearchParams } from "expo-router";

import { ChangeDay } from "@/components/doctor/change-day";
import { MyDoctor } from "@/components/doctor/my-doctor";

// 22 for the doctor themselves; `date` and `session` open a tapped session (29).
export default function MyChangeDay() {
  const { date, session } = useLocalSearchParams<{ date?: string; session?: string }>();
  return (
    <MyDoctor>
      {(doctorId) => <ChangeDay doctorId={doctorId} initialDate={date} initialSession={session} />}
    </MyDoctor>
  );
}
