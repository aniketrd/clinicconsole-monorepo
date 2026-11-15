import { router, type Href } from "expo-router";
import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, ScrollView, View } from "react-native";

import { DoctorDays } from "@/components/doctor/doctor-days";
import { timeRange, weekdayNames } from "@/components/doctor/doctor-format";
import { ChevronRight } from "@/components/icons";
import { PartTag } from "@/components/ui/person-icon";
import { AppHeader } from "@/components/ui/app-header";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { PARTS, useDoctor, useDoctorBlocks, useRefreshDoctor, type Block, type Part } from "@/hooks/use-doctor";
import { useTabResets } from "@/stores/tab-resets";


// "Mon – Sat", "Mon, Wed, Fri", "Every day".
function daysLabel(t: TFunction, days: number[]) {
  const names = weekdayNames(t);
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 7) return t("schedule.everyDay");
  const run = sorted.every((day, index) => index === 0 || day === sorted[index - 1] + 1);
  if (run && sorted.length >= 3) return `${names[sorted[0] - 1]} – ${names[sorted[sorted.length - 1] - 1]}`;
  return sorted.map((day) => names[day - 1]).join(", ");
}

// 29 Schedule (the doctor's own tab): the tab header (its title goes back to Today),
// the shared day view (DoctorDays) and the weekly rows (→ 21).
export function ScheduleScreen({ doctorId }: { doctorId: string }) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctor(doctorId);
  const blocks = useDoctorBlocks(doctorId);
  const refresh = useRefreshDoctor(doctorId);
  const [refreshing, setRefreshing] = useState(false);
  // A title tap or a Schedule tab press (plan 24) brings the strip back to today.
  const [titleTaps, setToToday] = useState(0);
  const tabPresses = useTabResets((state) => state.resets.schedule ?? 0);
  const toToday = titleTaps + tabPresses;

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="tab"
        hospitalName={member?.hospital_name}
        title={t("schedule.title")}
        onTitlePress={() => setToToday((count) => count + 1)}
        titleHint={t("schedule.backToToday")}
        aside={doctor.data?.chamber ? t("doctor.chamber", { chamber: doctor.data.chamber }) : undefined}
        userName={member?.hospital_name}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-8 pt-2"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <DoctorDays doctorId={doctorId} base="/schedule" toToday={toToday} />

        {blocks.data ? (
          <View className="gap-2">
            <SectionHeading section="weeklySchedule" title={t("doctor.weekly")} />
            <Card className="gap-0 py-1">
              {PARTS.map((part, index) => (
                <WeeklyRow
                  key={part}
                  part={part}
                  block={blocks.data.find((block) => block.name === part)}
                  divider={index > 0}
                />
              ))}
            </Card>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function WeeklyRow({ part, block, divider }: { part: Part; block?: Block; divider: boolean }) {
  const { t } = useTranslation();
  const name = t(`parts.${part}`);
  const open = () => router.push(`/schedule/session/${part}` as Href);
  return (
    <>
      {divider ? <Divider /> : null}
      <PressableScale
        pressedScale={0.98}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={name}
        className="min-h-14 flex-row items-center gap-2.5 py-2"
      >
        <PartTag part={part} label={name} />
        <Text variant="caption" className="flex-1 text-right text-muted-foreground">
          {block
            ? `${daysLabel(t, block.weekdays)} · ${timeRange(block.start_time, block.end_time)}`
            : t("schedule.notSet")}
        </Text>
        <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
      </PressableScale>
    </>
  );
}
