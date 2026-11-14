import { useLocalSearchParams } from "expo-router";

import { EndSession } from "@/components/queue/end-session";

// 18b End Session (interim, until 18).
export default function EndSessionScreen() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <EndSession sessionId={session} />;
}
