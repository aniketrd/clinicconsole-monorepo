import { CircleAlert, WifiOff } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { useOnline } from "@/hooks/use-online";

export function SystemBanners({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation();
  const online = useOnline();

  if (online && !suspended) return null;

  return (
    <View className="gap-2 bg-background px-4 py-2">
      {online ? null : (
        <Notice variant="warning">
          <NoticeIcon as={WifiOff} />
          <NoticeBody>
            <NoticeTitle>{t("common.offline")}</NoticeTitle>
          </NoticeBody>
        </Notice>
      )}
      {suspended ? (
        <Notice variant="warning">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{t("system.suspendedBody")}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </View>
  );
}
