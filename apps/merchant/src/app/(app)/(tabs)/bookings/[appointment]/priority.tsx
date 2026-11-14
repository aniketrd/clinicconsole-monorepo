import { useLocalSearchParams } from "expo-router";

import { MarkPriority } from "@/components/booking/mark-priority";

// 16 Mark Priority (plan 20).
export default function MarkPriorityScreen() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <MarkPriority id={appointment} />;
}
