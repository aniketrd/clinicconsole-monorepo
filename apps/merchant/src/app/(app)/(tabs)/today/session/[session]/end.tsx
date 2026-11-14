import { useLocalSearchParams } from "expo-router";

import { EndSession } from "@/components/queue/end-session";

// 18 End Session, from the board or Today (plan 19).
export default function EndSessionScreen() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <EndSession sessionId={session} doneHref="/today" />;
}
