import { Redirect, Stack, type Href } from "expo-router";

import { useCurrentMember } from "@/hooks/use-current-member";
import { useEnterHospital } from "@/hooks/use-enter-hospital";
import { useMemberLanguage } from "@/hooks/use-member-language";

export default function AppLayout() {
  const { state, member } = useCurrentMember();
  useEnterHospital(member?.hospital_id);
  // Plan 28: the saved language wins once signed in.
  useMemberLanguage();

  if (state === "loading") return null;
  if (state !== "ready" || member?.role === "display") return <Redirect href={"/" as Href} />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
