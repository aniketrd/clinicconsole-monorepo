import { useTranslation } from "react-i18next";

import { PlaceholderScreen } from "@/components/system/placeholder-screen";

export default function BookingsTab() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t("tabs.bookings")} />;
}
