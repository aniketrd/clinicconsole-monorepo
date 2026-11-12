import { Redirect, useLocalSearchParams, type Href } from "expo-router";

import { MyDoctor } from "@/components/doctor/my-doctor";
import { SessionEdit } from "@/components/doctor/session-edit";
import { PARTS, type Part } from "@/hooks/use-doctor";

// 21 for the doctor themselves.
export default function MySession() {
  const { part } = useLocalSearchParams<{ part: string }>();
  if (!PARTS.includes(part as Part)) return <Redirect href={"/schedule/weekly" as Href} />;
  return <MyDoctor>{(doctorId) => <SessionEdit doctorId={doctorId} part={part as Part} />}</MyDoctor>;
}
