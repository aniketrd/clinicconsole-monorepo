import { Redirect, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { StatusScreen } from "@/components/system/status-screen";
import { useCurrentMember } from "@/hooks/use-current-member";
import { signOutAndClear } from "@/lib/clear-local-data";
import { takeDevRoute } from "@/lib/dev-route";
import { errorMessage } from "@/lib/error-message";
import { recheckConnection } from "@/lib/query-client";

export default function Index() {
  const { t } = useTranslation();
  const { state, member, refetch } = useCurrentMember();
  // undefined until the dev route has been checked (development only).
  const [devRoute, setDevRoute] = useState<string | null | undefined>(__DEV__ ? undefined : null);

  useEffect(() => {
    if (__DEV__) takeDevRoute().then(setDevRoute, () => setDevRoute(null));
  }, []);

  if (devRoute === undefined) return <View className="flex-1 bg-background" />;
  if (devRoute) return <Redirect href={devRoute as Href} />;

  if (member?.role === "display") {
    return <Redirect href={`/(display)/${member.hospital_id}` as Href} />;
  }
  if (member) {
    return <Redirect href={(member.role === "doctor" ? "/queue" : "/today") as Href} />;
  }

  switch (state) {
    case "signed-out":
      return <Redirect href={"/sign-in" as Href} />;
    case "no-hospital":
      // Registration resumes at the hospital step (plan 08).
      return <Redirect href={"/register/hospital" as Href} />;
    case "loading":
      return <View className="flex-1 bg-background" />;
    case "offline":
      return (
        <StatusScreen
          title={t("common.offlineTitle")}
          body={t("common.offlineNoData")}
          actionLabel={t("common.retry")}
          onAction={recheckConnection}
        />
      );
    case "error":
      return (
        <StatusScreen
          title={t("common.somethingWrong")}
          body={errorMessage(null, t)}
          actionLabel={t("common.retry")}
          onAction={refetch}
        />
      );
    case "removed":
      return (
        <StatusScreen
          title={t("system.accessRemovedTitle")}
          body={t("system.accessRemovedBody")}
          actionLabel={t("common.signOut")}
          onAction={signOutAndClear}
        />
      );
    default:
      // Choose hospital (02b) replaces this in a later part of plan 07.
      return __DEV__ ? (
        <Redirect href={"/dev" as Href} />
      ) : (
        <StatusScreen
          title={t("common.signIn")}
          body={t("common.comingSoon")}
          actionLabel={t("common.signOut")}
          onAction={signOutAndClear}
        />
      );
  }
}
