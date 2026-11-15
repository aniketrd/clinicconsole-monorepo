import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ChevronRight } from "@/components/icons";
import { specialtyName } from "@/components/doctor/doctor-format";
import { Icon } from "@/components/ui/icon";
import { RoleTile } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useDoctor, useDoctorBlocks } from "@/hooks/use-doctor";

// 25c: the Doctor section on Staff Member, opening the doctor's profile and schedule (20).
export function DoctorLinkRow({ doctorId }: { doctorId: string }) {
  const { t } = useTranslation();
  const doctor = useDoctor(doctorId);
  const blocks = useDoctorBlocks(doctorId);
  const caption = [
    doctor.data ? specialtyName(t, doctor.data) : null,
    doctor.data?.chamber ? t("doctor.chamber", { chamber: doctor.data.chamber }) : null,
    blocks.data ? t("doctor.weeklySessions", { count: blocks.data.length }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View className="gap-2">
      <SectionHeading section="doctor" title={t("doctor.title")} />
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${t("doctor.profileAndSchedule")}, ${caption}`}
        onPress={() => router.push(`/staff/doctor/${doctorId}` as Href)}
        pressedScale={0.98}
        className="w-full flex-row items-center gap-3 rounded-2xl bg-card py-3 pl-3.5 pr-3 shadow-rest"
      >
        <RoleTile role="doctor" size="row" />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title">{t("doctor.profileAndSchedule")}</Text>
          {caption ? (
            <Text variant="caption" className="text-muted-foreground">
              {caption}
            </Text>
          ) : null}
        </View>
        <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
      </PressableScale>
    </View>
  );
}
