import * as Clipboard from "expo-clipboard";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { BadgeCheck, ChevronRight, Clock, Copy, IdCard } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { HospitalTile } from "@/components/ui/person-icon";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import type { HospitalProfile } from "@/hooks/use-account";
import { useDoneToast } from "@/hooks/use-done-toast";
import { formatAddress, formatPhone } from "@/lib/format-hospital";

// "Hospital profile" on 27 and 27e (plan 26): the summary card (it opens Edit Hospital
// for owners and admins), then the Hospital ID with Copy, the one staff join with.
export function HospitalProfileSection({ hospital, editable }: { hospital: HospitalProfile; editable: boolean }) {
  const { t } = useTranslation();
  const toast = useDoneToast();
  const verified = hospital.verification_status === "verified";
  const registration = [
    hospital.hfr_id ? t("hospitalSettings.hfrLine", { id: hospital.hfr_id }) : null,
    hospital.cea_reg_no ? t("hospitalSettings.ceaLine", { id: hospital.cea_reg_no }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const card = (
    <Card variant="focus" className="flex-row gap-3.5">
      <HospitalTile size="hero" />
      <View className="flex-1 gap-1">
        <Text variant="inner-title" numberOfLines={2}>
          {hospital.name}
        </Text>
        {hospital.type ? (
          <Text variant="caption" className="text-muted-foreground">
            {t(`enums.hospital_type.${hospital.type}`)}
          </Text>
        ) : null}
        <Text variant="caption" className="mt-1 text-muted-foreground">
          {[formatAddress(hospital), formatPhone(hospital.phone)].filter(Boolean).join(" · ")}
        </Text>
        {registration ? (
          <Text variant="caption" className="text-muted-foreground">
            {registration}
          </Text>
        ) : null}
        <View className="mt-1.5 flex-row">
          <Badge variant={verified ? "mint" : "neutral"}>
            <BadgeIcon as={verified ? BadgeCheck : Clock} />
            <BadgeText>{t(`enums.verification_status.${hospital.verification_status}`)}</BadgeText>
          </Badge>
        </View>
      </View>
      {editable ? (
        <View className="justify-center">
          <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
        </View>
      ) : null}
    </Card>
  );

  const copy = async () => {
    await Clipboard.setStringAsync(hospital.code);
    toast(t("register.copied"));
  };

  return (
    <View className="gap-2">
      <SectionHeading section="hospitalProfile" title={t("hospitalSettings.profile")} />
      {editable ? (
        <PressableScale
          pressedScale={0.98}
          accessibilityRole="button"
          accessibilityLabel={t("editHospital.title")}
          onPress={() => router.push("/account/hospital/edit" as Href)}
        >
          {card}
        </PressableScale>
      ) : (
        card
      )}
      <Card className="flex-row items-center gap-2.5 py-3 pl-4 pr-3">
        <Icon as={IdCard} size="lg" className="text-strong" />
        <Text variant="caption" className="text-muted-foreground">
          {t("hospitalSettings.hospitalId")}
        </Text>
        <Text variant="section" selectable className="flex-1 tracking-wider text-strong">
          {hospital.code}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("hospitalSettings.copyId")}
          hitSlop={HIT_SLOP}
          onPress={copy}
          className="h-10 w-10 items-center justify-center rounded-full bg-tint-2 active:opacity-60"
        >
          <Icon as={Copy} size="lg" className="text-foreground" />
        </Pressable>
      </Card>
      <Text variant="caption" className="text-muted-foreground">
        {t("hospitalSettings.idHint")}
      </Text>
    </View>
  );
}
