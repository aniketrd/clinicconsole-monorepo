import { CircleAlert, WifiOff } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Alert, AlertIcon, AlertText } from "@/components/ui/alert";
import { useOnline } from "@/hooks/use-online";

export function SystemBanners({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation();
  const online = useOnline();

  if (online && !suspended) return null;

  return (
    <View className="gap-2 bg-background px-4 py-2">
      {online ? null : (
        <Alert variant="butter">
          <AlertIcon as={WifiOff} />
          <AlertText>{t("common.offline")}</AlertText>
        </Alert>
      )}
      {suspended ? (
        <Alert variant="butter">
          <AlertIcon as={CircleAlert} />
          <AlertText>{t("system.suspendedBody")}</AlertText>
        </Alert>
      ) : null}
    </View>
  );
}
