import { useLocalSearchParams } from "expo-router";

import { EndSession } from "@/components/queue/end-session";

// 18 End Session from My Queue (plan 19).
export default function QueueEndScreen() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <EndSession sessionId={session} doneHref="/queue" />;
}
