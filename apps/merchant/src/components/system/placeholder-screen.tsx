import { useTranslation } from "react-i18next";

import { StatusScreen } from "@/components/system/status-screen";
import { signOutAndClear } from "@/lib/clear-local-data";

// Stands in for a tab until its feature plan builds the real screen.
export function PlaceholderScreen({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <StatusScreen
      title={title}
      body={t("common.comingSoon")}
      actionLabel={t("common.signOut")}
      onAction={signOutAndClear}
    />
  );
}
