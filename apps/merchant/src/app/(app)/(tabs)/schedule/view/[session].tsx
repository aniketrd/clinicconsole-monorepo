import { useLocalSearchParams } from "expo-router";

import { MyDoctor } from "@/components/doctor/my-doctor";
import { SessionView } from "@/components/doctor/session-view";

// 30 Session (interim), opened from a session card on 29.
export default function MySessionView() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <MyDoctor>{(doctorId) => <SessionView doctorId={doctorId} sessionId={session} base="/schedule" />}</MyDoctor>;
}
