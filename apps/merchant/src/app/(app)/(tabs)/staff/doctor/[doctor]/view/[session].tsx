import { useLocalSearchParams } from "expo-router";

import { SessionView } from "@/components/doctor/session-view";

// 30 Session (interim) for owners and admins, from 20d.
export default function StaffSessionView() {
  const { doctor, session } = useLocalSearchParams<{ doctor: string; session: string }>();
  return <SessionView doctorId={doctor} sessionId={session} base={`/staff/doctor/${doctor}`} />;
}
