import { Stack } from "expo-router";

// My Queue (08) with End Session (18) on top, inside the tab so the tab bar stays
// visible (plan 19).
export default function QueueLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
