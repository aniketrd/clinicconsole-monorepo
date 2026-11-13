import { useLocalSearchParams } from "expo-router";

import { ChangeDay } from "@/components/doctor/change-day";
import { MyDoctor } from "@/components/doctor/my-doctor";

// 22 for the doctor themselves; `date` with `session` or `add` opens that card (29, 30).
export default function MyChangeDay() {
  const { date, session, add, option } = useLocalSearchParams<{
    date?: string;
    session?: string;
    add?: string;
    option?: string;
  }>();
  return (
    <MyDoctor>
      {(doctorId) => <ChangeDay doctorId={doctorId} initialDate={date} initialSession={session} initialAdd={add} initialOption={option} />}
    </MyDoctor>
  );
}
