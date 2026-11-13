import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { DoctorDays } from "@/components/doctor/doctor-days";
import { specialtyName } from "@/components/doctor/doctor-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Card } from "@/components/ui/card";
import { RoleTile } from "@/components/ui/person-icon";
import { Text } from "@/components/ui/text";
import { useDoctor } from "@/hooks/use-doctor";

// 20d (plan 14): a doctor's days for owners and admins, from 20 → Schedule. The doctor
// card, then the same day view as the doctor's own tab (29), with staff links.
export function DoctorSchedule({ doctorId }: { doctorId: string }) {
  const { t } = useTranslation();
  const doctor = useDoctor(doctorId);
  const caption = doctor.data
    ? [specialtyName(t, doctor.data), doctor.data.chamber ? t("doctor.chamber", { chamber: doctor.data.chamber }) : null]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <InnerScreen title={t("doctor.schedule")}>
      {doctor.data ? (
        <Card className="flex-row items-center gap-3">
          <RoleTile role="doctor" />
          <View className="flex-1 gap-0.5">
            <Text variant="row-title" numberOfLines={2}>
              {doctor.data.full_name}
            </Text>
            {caption ? (
              <Text variant="caption" className="text-muted-foreground">
                {caption}
              </Text>
            ) : null}
          </View>
        </Card>
      ) : (
        <PersonCardSkeleton />
      )}
      <DoctorDays doctorId={doctorId} base={`/staff/doctor/${doctorId}`} />
    </InnerScreen>
  );
}
