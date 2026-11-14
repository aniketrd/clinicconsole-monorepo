import { useLocalSearchParams } from "expo-router";

import { EndSession } from "@/components/queue/end-session";

// Plan 21: the Session Board's routes in Staff → doctor, so every link stays in this tab.
// 18 End Session.
export default function BoardEndRoute() {
  const { doctor, session } = useLocalSearchParams<{ doctor: string; session: string }>();
  return <EndSession sessionId={session} doneHref={`/staff/doctor/${doctor}/schedule`} />;
}
