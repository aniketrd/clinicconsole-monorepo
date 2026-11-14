import { useLocalSearchParams } from "expo-router";

import { BoardScreen, TODAY_BOARD_PATHS } from "@/components/queue/board-screen";

// 07 Session Board. ?find=1 (Check In on Today) focuses the search.
export default function SessionBoardScreen() {
  const { session, find } = useLocalSearchParams<{ session: string; find?: string }>();
  return <BoardScreen sessionId={session} find={find === "1"} paths={TODAY_BOARD_PATHS} />;
}
