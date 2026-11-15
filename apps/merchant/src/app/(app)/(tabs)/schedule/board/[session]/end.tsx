import { useLocalSearchParams } from "expo-router";

import { EndSession } from "@/components/queue/end-session";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// 18 End Session.
export default function BoardEndRoute() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <EndSession sessionId={session} doneHref={"/schedule"} />;
}
