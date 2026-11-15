import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { sessionPart } from "@/components/booking/booking-format";
import { dayDate, hhmm } from "@/components/doctor/doctor-format";
import { CalendarClock, ChevronRight } from "@/components/icons";
import { BoardScreen, type BoardPaths } from "@/components/queue/board-screen";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useDoctorForMember, useDoctorSessions, useHospitalSchedule } from "@/hooks/use-doctor";
import { boardStatus, summarise, useMinuteTick, useTodayBoard, type BoardSession } from "@/hooks/use-today";
import { formatDate } from "@/lib/format-date";

type MyQueueProps = {
  // Above the board and never scrolling: the doctor tab's header, or Today's header and switch.
  top: ReactNode;
  // The stack's board routes (Queue, or Today for the owner-doctor switch).
  paths: BoardPaths;
  scheduleHref: (doctorId: string) => string;
};

// The session My Queue shows: live or paused, else the next one today not yet over.
function pickSession(sessions: BoardSession[], now: string) {
  return (
    sessions.find((session) => session.status === "live" || session.status === "paused") ??
    sessions.find((session) => session.status === "scheduled" && session.end_time.slice(0, 5) > now) ??
    null
  );
}

// 08 My Queue (plans 19, 21): the Session Board seen by the doctor. This picks the
// doctor's session today and hands it to BoardScreen's doctor view (part card, Now seeing
// with the note, Done and Not Here); 08c when nothing is left today.
export function MyQueue({ top, paths, scheduleHref }: MyQueueProps) {
  const { i18n } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctorForMember(member?.member_id);
  const board = useTodayBoard(member?.hospital_id);
  const now = useMinuteTick();

  const doctorId = doctor.data?.id;
  const timeZone = board.timeZone ?? "Asia/Kolkata";
  const mine = (board.data ?? [])
    .filter((session) => session.doctor_id === doctorId)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const session = pickSession(mine, hospitalTime(timeZone, now));

  if (board.isLoading || doctor.isLoading) {
    return (
      <View className="flex-1 bg-background">
        {top}
        <View className="gap-4 px-4 pt-2">
          <Skeleton className="h-[200px] rounded-2xl" />
          <Skeleton className="h-[220px] rounded-xl" />
        </View>
      </View>
    );
  }

  if (!session) {
    return (
      <View className="flex-1 bg-background">
        {top}
        <NoneLeft
          sessions={mine}
          doctorId={doctorId}
          timeZone={timeZone}
          locale={i18n.language}
          onSchedule={doctorId ? () => router.push(scheduleHref(doctorId) as Href) : undefined}
        />
      </View>
    );
  }

  return <BoardScreen key={session.id} sessionId={session.id} find={false} paths={paths} viewer="doctor" top={top} />;
}

type NoneLeftProps = {
  sessions: BoardSession[];
  doctorId: string | undefined;
  timeZone: string;
  locale: string;
  onSchedule?: () => void;
};

// 08c: nothing left today. How the last session went, the next one, and Open Schedule.
function NoneLeft({ sessions, doctorId, timeZone, locale, onSchedule }: NoneLeftProps) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const schedule = useHospitalSchedule(member?.hospital_id);
  const tomorrow = hospitalDay(timeZone, 1);
  const last = schedule.data ? hospitalDay(timeZone, schedule.data.booking_window_days) : undefined;
  const upcoming = useDoctorSessions(doctorId, tomorrow, last);
  const ended = [...sessions].filter((session) => boardStatus(session) === "ended").pop();
  const nextOne = (upcoming.data ?? []).find((session) => session.status !== "cancelled");
  return (
    <View className="gap-3 px-4 pt-2">
      <Card className="items-center gap-1.5 px-4 py-5">
        <View className="mb-1.5 h-12 w-12 items-center justify-center rounded-full bg-neutral">
          <Icon as={CalendarClock} size="md" className="text-neutral-foreground" />
        </View>
        <Text variant="row-title" className="text-center">
          {t("myQueue.noneLeft")}
        </Text>
        {ended ? (
          <Text variant="caption" className="text-center text-muted-foreground">
            {t("myQueue.lastEnded", {
              part: t(`parts.${sessionPart(ended)}`),
              time: ended.ended_at ? hospitalTime(timeZone, new Date(ended.ended_at)) : hhmm(ended.end_time),
              count: summarise(ended).done,
            })}
          </Text>
        ) : null}
        {nextOne ? (
          <Text variant="caption" className="text-center text-muted-foreground">
            {t("myQueue.nextSession", {
              day: formatDate(dayDate(nextOne.session_date), locale),
              part: t(`parts.${sessionPart(nextOne)}`),
              time: hhmm(nextOne.start_time),
            })}
          </Text>
        ) : null}
      </Card>
      {onSchedule ? (
        <PressableScale accessibilityRole="button" onPress={onSchedule}>
          <Card className="min-h-14 flex-row items-center gap-3 px-4 py-3">
            <Icon as={CalendarClock} size="md" className="text-strong" />
            <Text variant="label" className="flex-1">
              {t("myQueue.openSchedule")}
            </Text>
            <Icon as={ChevronRight} size="md" className="text-muted-foreground" />
          </Card>
        </PressableScale>
      ) : null}
    </View>
  );
}
