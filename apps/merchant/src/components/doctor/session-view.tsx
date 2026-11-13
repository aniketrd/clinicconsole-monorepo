import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { dayDate, timeRange } from "@/components/doctor/doctor-format";
import { SessionStatusBadge } from "@/components/doctor/session-status-badge";
import { ChevronRight, Clock } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SessionSummary } from "@/components/ui/session-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { canChange, partOf, useDaySession, useDoctor, useHospitalSchedule } from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";
import { formatDate } from "@/lib/format-date";

// 30 Session (interim, plan 13): the session card from 08 with "Change this session ›"
// (→ 22 while it can change), then a placeholder until the queue plan builds 07/08 here.
export function SessionView({ doctorId, sessionId, base }: { doctorId: string; sessionId: string; base: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const session = useDaySession(sessionId);
  const doctor = useDoctor(doctorId);
  const hospital = useHospitalSchedule(member?.hospital_id);
  const title = t("sessionView.title");

  const error = session.error ?? doctor.error ?? hospital.error;
  if (error) {
    return (
      <InnerScreen title={title}>
        <Card className="items-start gap-3">
          <Text variant="body">{errorMessage(error, t)}</Text>
          <Button
            variant="tonal"
            size="sm"
            onPress={() => Promise.all([session.refetch(), doctor.refetch(), hospital.refetch()])}
          >
            <ButtonText>{t("common.retry")}</ButtonText>
          </Button>
        </Card>
      </InnerScreen>
    );
  }
  if (session.isPending || !doctor.data || !hospital.data) {
    return (
      <InnerScreen title={title}>
        <Skeleton className="h-56 w-full rounded-2xl" />
      </InnerScreen>
    );
  }
  // Someone else's session (or none): the doctor's tab shows only their own.
  if (!session.data || session.data.doctor_id !== doctorId) {
    return (
      <InnerScreen title={title}>
        <Card>
          <Text variant="body">{t("sessionView.notFound")}</Text>
        </Card>
      </InnerScreen>
    );
  }

  const data = session.data;
  const tz = hospital.data.time_zone;
  const part = partOf(data);
  const date = formatDate(dayDate(data.session_date), i18n.language);
  const where = doctor.data.chamber ? `${date} · ${t("doctor.chamber", { chamber: doctor.data.chamber })}` : date;

  return (
    <InnerScreen title={title}>
      <SessionSummary
        part={part}
        title={t("sessionView.name", { part: t(`parts.${part}`) })}
        lines={[timeRange(data.start_time, data.end_time), where]}
        badge={<SessionStatusBadge session={data} timeZone={tz} upcoming />}
        done={data.done}
        waiting={data.waiting}
        booked={data.booked}
        limit={data.token_limit}
        labels={{ done: t("sessionView.done"), waiting: t("sessionView.waiting"), booked: t("sessionView.booked") }}
        footer={
          canChange(data, tz) ? (
            <PressableScale
              pressedScale={0.98}
              accessibilityRole="button"
              onPress={() => router.push(`${base}/day?date=${data.session_date}&session=${data.id}` as Href)}
              className="min-h-11 flex-row items-center justify-between gap-3"
            >
              <Text variant="row-title">{t("sessionView.changeSession")}</Text>
              <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
            </PressableScale>
          ) : undefined
        }
      />
      <Card className="flex-row items-start gap-3">
        <Icon as={Clock} className="mt-0.5 h-5 w-5 text-muted-foreground" />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title">{t("sessionView.soonTitle")}</Text>
          <Text variant="caption" className="text-muted-foreground">
            {t("sessionView.soonBody")}
          </Text>
        </View>
      </Card>
    </InnerScreen>
  );
}
