import { Stack } from "expo-router";
import { CHECKOUT_SHEET } from "@/lib/sheet-options";

// My Queue (08) with End Session (18) on top, inside the tab so the tab bar stays
// visible (plan 19).
export default function QueueLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="board/booking/[appointment]/checkout" options={CHECKOUT_SHEET} />
    </Stack>
  );
}
