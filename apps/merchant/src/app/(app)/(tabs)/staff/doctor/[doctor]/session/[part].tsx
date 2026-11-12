import { Redirect, useLocalSearchParams, type Href } from "expo-router";

import { SessionEdit } from "@/components/doctor/session-edit";
import { PARTS, type Part } from "@/hooks/use-doctor";

// 21 {Part} Session, from a weekly card on the Doctor screen.
export default function StaffDoctorSession() {
  const { doctor, part } = useLocalSearchParams<{ doctor: string; part: string }>();
  if (!PARTS.includes(part as Part)) return <Redirect href={`/staff/doctor/${doctor}` as Href} />;
  return <SessionEdit doctorId={doctor} part={part as Part} />;
}
