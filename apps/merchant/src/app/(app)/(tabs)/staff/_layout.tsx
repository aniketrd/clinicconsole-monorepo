import { Redirect, Stack, type Href } from "expo-router";

import { useCurrentMember } from "@/hooks/use-current-member";

// Staff (23) with Add Staff (24) and Staff Member (25, 25b) on top, inside the
// tab so the tab bar stays visible as designed. Owners and admins only.
export default function StaffLayout() {
  const { member } = useCurrentMember();
  if (member && member.role !== "owner" && member.role !== "admin") return <Redirect href={"/" as Href} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
