import { Stack } from "expo-router";
import { CHECKOUT_SHEET } from "@/lib/sheet-options";

// Today (06) with the Session Board (07), Walk In (12d), End Session (18b), New Booking
// (12) and Booking (10) on top, inside the tab so the tab bar stays visible (plan 18).
export default function TodayLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="booking/[appointment]/checkout" options={CHECKOUT_SHEET} />
    </Stack>
  );
}
