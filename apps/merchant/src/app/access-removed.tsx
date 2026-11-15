import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LogOut, Mail, User } from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { InfoList } from "@/components/ui/info-list";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { signOutAndClear } from "@/lib/clear-local-data";
import { useAuthStore } from "@/stores/auth-store";

const SPLIT = "\u0000";

// 02c Access removed: every hospital this login belonged to has deactivated it, and
// none has invited it back (that is 02d). Plan 09b.
export default function AccessRemoved() {
  const { t } = useTranslation();
  const { state, memberships } = useCurrentMember();
  const email = useAuthStore((s) => s.session?.user.email);
  const [signingOut, setSigningOut] = useState(false);

  if (state !== "removed" && state !== "loading") return <Redirect href={"/" as Href} />;

  const removed = memberships.filter((m) => m.member_status === "deactivated" && m.hospital_status !== "closed");
  const names = removed.map((m) => m.hospital_name);
  const fullName = removed[0]?.full_name ?? memberships[0]?.full_name;

  const signOut = async () => {
    setSigningOut(true);
    await signOutAndClear();
    router.replace("/" as Href);
  };

  return (
    <AuthScreen title={t("access.title")}>
      <Text variant="body" className="text-muted-foreground">
        {names.length > 0 ? withNames(t("access.body", { hospital: SPLIT }), names, t("access.and")) : t("access.bodyNone")}
      </Text>

      <InfoList
        section="you"
        title={t("join.you")}
        rows={[
          ...(fullName ? [{ key: "name", icon: User, text: fullName }] : []),
          ...(email ? [{ key: "email", icon: Mail, text: email }] : []),
        ]}
      />

      <Button variant="primary" size="auth" onPress={signOut} isDisabled={signingOut}>
        {signingOut ? <ButtonSpinner /> : <ButtonIcon as={LogOut} />}
        <ButtonText>{t("common.signOut")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}

// The sentence with each hospital name in ink semibold. Plain strings around nested
// Text, so the body still picks the Devanagari font from the translated words.
function withNames(sentence: string, names: string[], and: string) {
  const [before, after = ""] = sentence.split(SPLIT);
  const parts: React.ReactNode[] = [before];
  names.forEach((name, index) => {
    if (index > 0) parts.push(index === names.length - 1 ? and : ", ");
    parts.push(
      <Text key={name + index} variant="row-title" className="text-foreground">
        {name}
      </Text>,
    );
  });
  parts.push(after);
  return parts;
}
