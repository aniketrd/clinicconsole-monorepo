import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ArrowRight, Info, UserRound } from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { HospitalOption } from "@/components/ui/option-card";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { signOutAndClear } from "@/lib/clear-local-data";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";

// 02b: a login with several usable hospitals picks one after the password.
// The choice is saved until sign-out; to change it, sign out (flow F3).
export default function ChooseHospital() {
  const { t } = useTranslation();
  const email = useAuthStore((state) => state.session?.user.email ?? "");
  const setHospitalId = useHospitalStore((state) => state.setHospitalId);
  const { state, memberships } = useCurrentMember();
  const [picked, setPicked] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  if (state !== "choose-hospital") return <Redirect href={"/" as Href} />;

  const usable = memberships.filter(
    (membership) => membership.member_status === "active" && membership.hospital_status !== "closed",
  );
  const chosen = usable.find((membership) => membership.member_id === picked) ?? usable[0];

  // Setting the hospital resolves the gate; "/" then routes by role.
  const proceed = () => {
    setHospitalId(chosen.hospital_id);
    router.replace("/" as Href);
  };

  const signOut = async () => {
    setLeaving(true);
    await signOutAndClear();
    router.replace("/sign-in" as Href);
  };

  return (
    <AuthScreen
      title={t("chooseHospital.title")}
      subtitle={t("chooseHospital.signedInAs", { email })}
      onBack={signOut}
    >
      <View className="gap-2" accessibilityRole="radiogroup">
        {usable.map((membership) => (
          <HospitalOption
            key={membership.member_id}
            name={membership.hospital_name}
            city={membership.hospital_city}
            role={membership.role}
            selected={membership.member_id === chosen.member_id}
            onPress={() => setPicked(membership.member_id)}
          />
        ))}
      </View>

      <View className="flex-row items-start gap-2">
        <Icon as={Info} size="sm" className="mt-0.5 text-muted-foreground" />
        <Text variant="caption" className="flex-1 text-muted-foreground">
          {t("chooseHospital.oneAtATime")}
        </Text>
      </View>

      <View className="gap-4 pt-1">
        <Button variant="primary" size="auth" onPress={proceed} isDisabled={leaving}>
          <ButtonIcon as={ArrowRight} />
          <ButtonText>{t("chooseHospital.continue")}</ButtonText>
        </Button>
        <Button variant="tonal" onPress={signOut} isDisabled={leaving}>
          {leaving ? <ButtonSpinner /> : <ButtonIcon as={UserRound} />}
          <ButtonText>{t("chooseHospital.useAnotherAccount")}</ButtonText>
        </Button>
      </View>
    </AuthScreen>
  );
}
