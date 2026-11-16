import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";

import { StatusScreen } from "@/components/system/status-screen";

// Stands in for screens not built yet (today: Forgot password)
// until their plans build them.
export default function ComingSoon() {
  const { t } = useTranslation();
  return (
    <StatusScreen
      title={t("common.comingSoonTitle")}
      body={t("common.comingSoon")}
      actionLabel={t("common.back")}
      onAction={() => (router.canGoBack() ? router.back() : router.replace("/sign-in" as Href))}
    />
  );
}
