import { Stack } from "expo-router";

// Bookings (28) with New Booking (12), the slip (13), Reschedule (12b) and Cancel (15)
// on top, inside the tab so the tab bar stays visible as designed.
export default function BookingsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
