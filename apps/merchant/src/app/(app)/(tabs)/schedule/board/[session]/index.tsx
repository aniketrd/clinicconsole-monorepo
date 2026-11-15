import { useLocalSearchParams } from "expo-router";

import { BoardScreen, stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// The Session Board for any session: live today, a later day (07e), or history (07d).
export default function BoardRoute() {
  const { session } = useLocalSearchParams<{ session: string }>();
  return <BoardScreen sessionId={session} find={false} paths={stackBoardPaths("/schedule/board", "/schedule")} />;
}
