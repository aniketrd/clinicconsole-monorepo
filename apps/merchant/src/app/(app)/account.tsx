import { useTranslation } from "react-i18next";

import { LogOut } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { signOutAndClear } from "@/lib/clear-local-data";

// 26 Account, a placeholder until its plan builds it (plan 13). The avatar opens it;
// Sign out keeps working. "My doctor profile" (→ 20) comes with the real screen.
export default function AccountPlaceholder() {
  const { t } = useTranslation();
  return (
    <InnerScreen title={t("account.title")}>
      <Card>
        <Text variant="body">{t("common.comingSoon")}</Text>
      </Card>
      <Button variant="destructive" size="dock" onPress={signOutAndClear}>
        <ButtonIcon as={LogOut} />
        <ButtonText>{t("common.signOut")}</ButtonText>
      </Button>
    </InnerScreen>
  );
}
