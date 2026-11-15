import { useLocalSearchParams } from "expo-router";

import { BoardScreen, stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's My queue tab, so every link stays in this tab.
// The Session Board for any session: live today, a later day (07e), or history (07d).
export default function BoardRoute() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <BoardScreen sessionId={session} find={false} paths={stackBoardPaths("/queue/board", "/queue")} />;
}
