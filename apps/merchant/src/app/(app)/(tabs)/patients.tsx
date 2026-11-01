import { useTranslation } from "react-i18next";

import { PlaceholderScreen } from "@/components/system/placeholder-screen";

export default function PatientsTab() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t("tabs.patients")} />;
}
