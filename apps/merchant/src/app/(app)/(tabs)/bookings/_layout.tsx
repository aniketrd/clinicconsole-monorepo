import { Stack } from "expo-router";
import { CHECKOUT_SHEET } from "@/lib/sheet-options";

// Bookings (28) with New Booking (12), Booking (10), Reschedule (12b) and Cancel (15)
// on top, inside the tab so the tab bar stays visible as designed.
export default function BookingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="[appointment]/checkout" options={CHECKOUT_SHEET} />
    </Stack>
  );
}
