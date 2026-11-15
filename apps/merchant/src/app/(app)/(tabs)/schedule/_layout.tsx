import { Redirect, Stack, type Href } from "expo-router";

import { useCurrentMember } from "@/hooks/use-current-member";
import { CHECKOUT_SHEET } from "@/lib/sheet-options";

// Schedule (29) with the doctor's own Doctor (20), Edit (20b), Session (21) and
// Change a Day (22) on top, inside the tab so the tab bar stays. Doctors only.
export default function ScheduleLayout() {
  const { member } = useCurrentMember();
  if (member && member.role !== "doctor") return <Redirect href={"/" as Href} />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="board/booking/[appointment]/checkout" options={CHECKOUT_SHEET} />
    </Stack>
  );
}
