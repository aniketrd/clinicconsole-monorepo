import { useLocalSearchParams } from "expo-router";

import { BoardScreen, stackBoardPaths } from "@/components/queue/board-screen";

// Plan 21: the Session Board's routes in Staff → doctor, so every link stays in this tab.
// The Session Board for any session: live today, a later day (07e), or history (07d).
export default function BoardRoute() {
  const { doctor, session } = useLocalSearchParams<{ doctor: string; session: string }>();
  return <BoardScreen sessionId={session} find={false} paths={stackBoardPaths(`/staff/doctor/${doctor}/board`, `/staff/doctor/${doctor}/schedule`)} />;
}
