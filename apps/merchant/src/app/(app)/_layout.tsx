import { Redirect, Stack, type Href } from "expo-router";

import { useCurrentMember } from "@/hooks/use-current-member";
import { useEnterHospital } from "@/hooks/use-enter-hospital";

export default function AppLayout() {
  const { state, member } = useCurrentMember();
  useEnterHospital(member?.hospital_id);

  if (state === "loading") return null;
  if (state !== "ready" || member?.role === "display") return <Redirect href={"/" as Href} />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
