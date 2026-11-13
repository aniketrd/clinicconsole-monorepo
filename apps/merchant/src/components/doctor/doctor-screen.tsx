import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { CalendarClock, Check, CircleAlert, DoorOpen, Pencil } from "@/components/icons";
import { DayChangeRow } from "@/components/doctor/day-change-row";
import { specialtyName } from "@/components/doctor/doctor-format";
import { PartCard } from "@/components/doctor/part-card";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { RoleTile } from "@/components/ui/person-icon";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Stepper } from "@/components/ui/stepper";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import {
  PARTS,
  hospitalDay,
  isDayChange,
  useDoctor,
  useDoctorBlocks,
  useDoctorSessions,
  useHospitalSchedule,
  useRefreshDoctor,
} from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";
import { callRpc } from "@/lib/rpc";

type DoctorScreenProps = {
  doctorId: string;
  // Where this doctor's 20b, 21 and 22 live: "/staff/doctor/{id}" or "/schedule".
  base: string;
};

// 20 Doctor: profile (pencil → 20b), late-arrival gap, the three weekly parts
// (→ 21), upcoming one-day changes and Change a Day (→ 22), Save after the content.
export function DoctorScreen({ doctorId, base }: DoctorScreenProps) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctor(doctorId);
  const blocks = useDoctorBlocks(doctorId);
  const hospital = useHospitalSchedule(member?.hospital_id);
  const from = hospital.data ? hospitalDay(hospital.data.time_zone) : undefined;
  const to = hospital.data ? hospitalDay(hospital.data.time_zone, hospital.data.booking_window_days) : undefined;
  const sessions = useDoctorSessions(doctorId, from, to);
  const refresh = useRefreshDoctor(doctorId);
  const toast = useDoneToast();

  // Only the unsaved gap is kept; otherwise the doctor's, else the hospital default.
  const [gapEdit, setGapEdit] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const title = t("doctor.title");
  if (!doctor.data || !blocks.data) {
    const error = doctor.error ?? blocks.error;
    return (
      <InnerScreen title={title}>
        {error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => Promise.all([doctor.refetch(), blocks.refetch()])}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }

  const data = doctor.data;
  const savedGap = data.late_arrival_gap ?? hospital.data?.late_arrival_gap ?? 2;
  const gap = gapEdit ?? savedGap;
  const changed = gapEdit !== null && gapEdit !== savedGap;
  const changes = (sessions.data ?? []).filter(isDayChange);
  const headline = [specialtyName(t, data), data.qualification].filter(Boolean).join(" · ");

  const save = async () => {
    setSaving(true);
    setFailure(null);
    try {
      await callRpc("doctor_update", { p_doctor: doctorId, p_fields: { late_arrival_gap: gap } });
      await refresh();
      setGapEdit(null);
      toast(t("staff.saved"));
    } catch (error) {
      setFailure(errorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <InnerScreen
      title={title}
      primary={
        <Button variant="primary" size="dock" onPress={save} isDisabled={!changed || saving}>
          {saving ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{t("staff.save")}</ButtonText>
        </Button>
      }
    >
      <Card variant="focus" className="flex-row gap-3.5">
        <RoleTile role="doctor" size="hero" />
        <View className="flex-1 gap-1 pr-10">
          <Text variant="inner-title" numberOfLines={2}>
            {data.full_name}
          </Text>
          {headline ? (
            <Text variant="caption" className="text-muted-foreground">
              {headline}
            </Text>
          ) : null}
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            <Badge variant={data.is_active ? "mint" : "neutral"} dot>
              <BadgeText>{t(data.is_active ? "enums.member_status.active" : "doctor.inactive")}</BadgeText>
            </Badge>
            {data.chamber ? (
              <Badge variant="sky">
                <BadgeIcon as={DoorOpen} />
                <BadgeText>{t("doctor.chamber", { chamber: data.chamber })}</BadgeText>
              </Badge>
            ) : null}
          </View>
          {data.registration_no ? (
            <Text variant="caption" className="mt-1 text-muted-foreground">
              {t("doctor.regNo", { number: data.registration_no })}
            </Text>
          ) : null}
        </View>
        <Button
          variant="tonal"
          size="icon"
          hitSlop={HIT_SLOP}
          accessibilityLabel={t("doctor.edit")}
          onPress={() => router.push(`${base}/edit` as Href)}
          className="absolute right-3 top-3 h-10 w-10"
        >
          <ButtonIcon as={Pencil} />
        </Button>
      </Card>

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("doctor.lateArrivals")}
        </Text>
        <Card className="flex-row items-center gap-3">
          <View className="flex-1 gap-0.5">
            <Text variant="row-title">{t("doctor.lateGap")}</Text>
            <Text variant="caption" className="text-muted-foreground">
              {t("doctor.lateGapHelp", { count: gap })}
            </Text>
          </View>
          <Stepper
            value={gap}
            onChange={setGapEdit}
            min={0}
            max={20}
            variant="field"
            decrementLabel={t("doctor.lessGap")}
            incrementLabel={t("doctor.moreGap")}
          />
        </Card>
      </View>

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("doctor.weekly")}
        </Text>
        {PARTS.map((part) => (
          <PartCard
            key={part}
            part={part}
            block={blocks.data.find((block) => block.name === part)}
            onPress={() => router.push(`${base}/session/${part}` as Href)}
          />
        ))}
      </View>

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("doctor.dayChanges")}
        </Text>
        {sessions.isPending ? null : changes.length === 0 ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("doctor.noDayChanges")}
          </Text>
        ) : (
          changes.map((session) => <DayChangeRow key={session.id} session={session} base={base} />)
        )}
        <Button variant="tonal" size="dock" onPress={() => router.push(`${base}/day` as Href)}>
          <ButtonIcon as={CalendarClock} />
          <ButtonText>{t("doctor.changeDay")}</ButtonText>
        </Button>
      </View>

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{failure}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}
