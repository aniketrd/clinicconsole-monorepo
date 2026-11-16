import { router, type Href } from "expo-router";
import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { dayMonth, hhmm, shortDay, timeRange } from "@/components/doctor/doctor-format";
import { SessionStatusBadge } from "@/components/doctor/session-status-badge";
import { ChevronRight, CircleX, Clock, EllipsisVertical, RotateCcw, SlidersHorizontal, Ticket, type LucideIcon } from "@/components/icons";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import { DaySessionCard, DaySessionTimes } from "@/components/ui/day-session-card";
import { Icon } from "@/components/ui/icon";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import {
  PARTS,
  canChange,
  hospitalDay,
  isPassed,
  partOf,
  useDoctor,
  useDoctorBlocks,
  useDoctorSessions,
  useHospitalSchedule,
  type Block,
  type DaySession,
  type Part,
} from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";

// Days of history before Today (plan 13).
const HISTORY_DAYS = 7;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

function duration(t: TFunction, minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t("changeDay.minutes", { count: m });
  return m === 0 ? t("block.hours", { count: h }) : t("block.hoursMinutes", { h, m });
}

type DoctorDaysProps = {
  doctorId: string;
  // Where this doctor's 22 and 30 live: "/schedule" (29) or "/staff/doctor/{id}" (20d).
  base: string;
  // Bump to select Today and scroll the strip back to it (29's title tap).
  toToday?: number;
};

// The day view shared by 29 (the doctor's tab) and 20d (staff, plan 14): a date strip
// from 7 days back to the end of the booking window, then the chosen day's sessions.
// A session card opens 30; its ⋮ menu (29d) opens 22 on one option; a part with no
// session on today or later is a greyed card that opens 22 to add one.
export function DoctorDays({ doctorId, base, toToday = 0 }: DoctorDaysProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const blocks = useDoctorBlocks(doctorId);
  // Plan 31: no days before the doctor was activated (their record's first day).
  const doctor = useDoctor(doctorId);
  const hospital = useHospitalSchedule(member?.hospital_id);
  const tz = hospital.data?.time_zone;
  const first = tz ? hospitalDay(tz, -HISTORY_DAYS) : undefined;
  const today = tz ? hospitalDay(tz) : undefined;
  const last = tz && hospital.data ? hospitalDay(tz, hospital.data.booking_window_days) : undefined;
  const sessions = useDoctorSessions(doctorId, first, last);
  const [picked, setPicked] = useState<{ day: string; at: number } | null>(null);

  if (!hospital.data || !tz || !today || !blocks.data || !sessions.data || !doctor.data) {
    const error = hospital.error ?? blocks.error ?? sessions.error ?? doctor.error;
    return error ? (
      <Card className="items-start gap-3">
        <Text variant="body">{errorMessage(error, t)}</Text>
        <Button
          variant="tonal"
          size="sm"
          onPress={() => Promise.all([hospital.refetch(), blocks.refetch(), sessions.refetch()])}
        >
          <ButtonText>{t("common.retry")}</ButtonText>
        </Button>
      </Card>
    ) : (
      <View className="gap-3">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </View>
    );
  }

  // A title tap (a newer toToday) wins over the last picked chip.
  const selected = picked && picked.at === toToday ? picked.day : today;
  const label = (offset: number, key: string) =>
    offset === 0
      ? t("tabs.today")
      : offset === 1
        ? t("changeDay.tomorrow")
        : offset === -1
          ? t("schedule.yesterday")
          : shortDay(t, key);
  const joined = hospitalDay(tz, 0, new Date(doctor.data.created_at));
  const chips = Array.from({ length: HISTORY_DAYS + hospital.data.booking_window_days + 1 }, (_, index) => {
    const offset = index - HISTORY_DAYS;
    const key = hospitalDay(tz, offset);
    return { key, offset, top: label(offset, key), middle: dayMonth(key, i18n.language) };
  }).filter((item) => item.key >= joined || item.offset >= 0);
  const chip = chips.find((item) => item.key === selected);
  const dayTitle =
    chip && Math.abs(chip.offset) <= 1 ? chip.top : `${shortDay(t, selected)} ${dayMonth(selected, i18n.language)}`;

  const daySessions = sessions.data.filter((session) => session.session_date === selected);
  const blockById = new Map(blocks.data.map((block) => [block.id, block]));
  // Today and later: one card per part, a greyed card where a part has none.
  const showEmpty = selected >= today;

  return (
    <>
      <DateChipStrip
        days={chips}
        value={selected}
        onChange={(key) => setPicked({ day: key, at: toToday })}
        scrollTo={today}
        scrollNonce={toToday}
      />

      <View className="gap-2">
        <SectionHeading
          section="day"
          title={dayTitle}
          right={
            daySessions.length > 0 ? (
              <Text variant="caption" className="text-muted-foreground">
                {t("schedule.sessions", { count: daySessions.length })}
              </Text>
            ) : null
          }
        />
        {!showEmpty && daySessions.length === 0 ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("schedule.noSessions")}
          </Text>
        ) : (
          PARTS.flatMap((part) => {
            const ofPart = daySessions.filter((session) => partOf(session) === part);
            if (ofPart.length === 0) {
              return showEmpty ? [<EmptyPart key={part} part={part} date={selected} base={base} />] : [];
            }
            return ofPart.map((session) => (
              <ScheduleSession
                key={session.id}
                session={session}
                block={session.block_id ? blockById.get(session.block_id) : undefined}
                isToday={selected === today}
                timeZone={tz}
                base={base}
              />
            ));
          })
        )}
      </View>
    </>
  );
}

function ScheduleSession({
  session,
  block,
  isToday,
  timeZone,
  base,
}: {
  session: DaySession;
  block?: Block;
  isToday: boolean;
  timeZone: string;
  base: string;
}) {
  const { t } = useTranslation();
  const part = partOf(session);
  const moved = session.is_custom && block && block.start_time !== session.start_time;
  const count = session.token_limit
    ? t("changeDay.booked", { booked: session.booked, limit: session.token_limit })
    : t("changeDay.bookedNoLimit", { count: session.booked });

  let caption: string | undefined;
  if (session.status === "cancelled") caption = session.cancel_note ?? undefined;
  else if (session.status === "scheduled" && isPassed(session, timeZone)) caption = t("changeDay.timePassed");
  else if (session.is_custom) {
    const delta = block ? toMinutes(session.start_time) - toMinutes(block.start_time) : 0;
    const shift =
      delta > 0
        ? t("changeDay.startsLate", { d: duration(t, delta) })
        : delta < 0
          ? t("changeDay.startsEarly", { d: duration(t, -delta) })
          : null;
    caption = [t(isToday ? "schedule.changedToday" : "changeDay.changedBefore"), shift].filter(Boolean).join(" · ");
  }

  return (
    <DaySessionCard
      part={part}
      tile
      title={t(`parts.${part}`)}
      times={
        <DaySessionTimes
          range={timeRange(session.start_time, session.end_time)}
          old={moved ? hhmm(block.start_time) : undefined}
        />
      }
      count={session.status === "cancelled" ? undefined : count}
      badge={<SessionStatusBadge session={session} timeZone={timeZone} upcoming />}
      caption={caption}
      // Every card opens the Session Board for that session (plan 21).
      onPress={() => router.push(`${base}/board/${session.id}` as Href)}
      accessibilityLabel={t(`parts.${part}`)}
      accessibilityHint={t("schedule.openSession")}
      trailing={canChange(session, timeZone) ? <SessionMenu session={session} base={base} /> : undefined}
    />
  );
}

// A part with no session on this date: greyed; the card opens 22 to add one.
function EmptyPart({ part, date, base }: { part: Part; date: string; base: string }) {
  const { t } = useTranslation();
  const add = () => router.push(`${base}/day?date=${date}&add=${part}` as Href);
  return (
    <DaySessionCard
      part={part}
      tile
      look="empty"
      title={t(`parts.${part}`)}
      times={<DaySessionTimes range={t("changeDay.notScheduled")} muted />}
      onPress={add}
      accessibilityLabel={`${t(`parts.${part}`)}, ${t("changeDay.notScheduled")}`}
      accessibilityHint={t("changeDay.tapToAdd")}
      trailing={<Icon as={ChevronRight} size="lg" className="text-muted-foreground" />}
    />
  );
}

type MenuOption = { key: string; icon: LucideIcon; label: string; destructive?: boolean };

// 29d: ⋮ beside the badge. Only what applies: upcoming → time, limit, cancel; live or
// paused → end time, limit; cancelled and not over → restore. Each opens 22 on it.
function SessionMenu({ session, base }: { session: DaySession; base: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const part = t(`parts.${partOf(session)}`);
  const running = session.status === "live" || session.status === "paused";
  // Session settings first (plan 22): Change a Day (22) with this session's card open.
  const options: MenuOption[] = [
    { key: "settings", icon: SlidersHorizontal, label: t("schedule.sessionSettings") },
    ...(session.status === "cancelled"
      ? [{ key: "restore", icon: RotateCcw, label: t("changeDay.optRestore") }]
      : [
          { key: "time", icon: Clock, label: t(running ? "changeDay.optEndTime" : "changeDay.optTime") },
          { key: "limit", icon: Ticket, label: t("changeDay.optLimit") },
          ...(running ? [] : [{ key: "cancel", icon: CircleX, label: t("schedule.cancelThisDate"), destructive: true }]),
        ]),
  ];
  const go = (option: string) =>
    router.push(
      `${base}/day?date=${session.session_date}&session=${session.id}${option === "settings" ? "" : `&option=${option}`}` as Href,
    );

  return (
    <Menu
      placement="bottom right"
      offset={6}
      isOpen={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      trigger={(triggerProps) => (
        <Pressable
          {...triggerProps}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={t("schedule.sessionOptions", { part })}
          className={`-mr-1.5 h-8 w-8 items-center justify-center rounded-full ${open ? "bg-tonal" : ""}`}
        >
          <Icon as={EllipsisVertical} size="lg" className="text-muted-foreground" />
        </Pressable>
      )}
    >
      {options.flatMap((option) => [
        ...(option.destructive ? [<MenuSeparator key={`${option.key}-line`} />] : []),
        <MenuItem key={option.key} textValue={option.label} onPress={() => go(option.key)}>
          <Icon as={option.icon} className={`h-5 w-5 ${option.destructive ? "text-rose-foreground" : "text-strong"}`} />
          <Text variant="body" className={option.destructive ? "text-rose-foreground" : "text-foreground"}>
            {option.label}
          </Text>
        </MenuItem>,
      ])}
    </Menu>
  );
}
