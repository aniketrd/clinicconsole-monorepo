import { Redirect, Stack, type Href } from "expo-router";
import { useTranslation } from "react-i18next";

import { PlaceholderScreen } from "@/components/system/placeholder-screen";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useEnterHospital } from "@/hooks/use-enter-hospital";

export default function PublicDisplay() {
  const { t } = useTranslation();
  const { state, member } = useCurrentMember();
  useEnterHospital(member?.hospital_id);

  if (state === "loading") return null;
  if (state !== "ready") return <Redirect href={"/" as Href} />;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <PlaceholderScreen title={t("enums.member_role.display")} />
    </>
  );
}
