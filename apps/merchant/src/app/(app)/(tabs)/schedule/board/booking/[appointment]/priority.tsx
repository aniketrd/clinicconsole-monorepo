import { useLocalSearchParams } from "expo-router";

import { MarkPriority } from "@/components/booking/mark-priority";

// Plan 21: the Session Board's routes in the doctor's Schedule tab, so every link stays in this tab.
// 16 Mark Priority.
export default function BoardPriorityRoute() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <MarkPriority id={appointment} />;
}
