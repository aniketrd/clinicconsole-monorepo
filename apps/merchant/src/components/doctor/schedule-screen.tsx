import { router, type Href } from "expo-router";
import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";

import { dayMonth, hhmm, shortDay, timeRange, weekdayNames } from "@/components/doctor/doctor-format";
import { SessionStatusBadge } from "@/components/doctor/session-status-badge";
import {
  ChevronRight,
  CircleX,
  Clock,
  EllipsisVertical,
  Moon,
  RotateCcw,
  Sun,
  Sunset,
  Ticket,
  type LucideIcon,
} from "@/components/icons";
import { AppHeader } from "@/components/ui/app-header";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import { DaySessionCard, DaySessionTimes } from "@/components/ui/day-session-card";
import { Divider } from "@/components/ui/divider";
import { Icon } from "@/components/ui/icon";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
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

const PART_ICONS: Record<Part, LucideIcon> = { morning: Sun, afternoon: Sunset, evening: Moon };
// Days of history before Today (plan 13).
const HISTORY_DAYS = 7;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

// "Mon – Sat", "Mon, Wed, Fri", "Every day".
function daysLabel(t: TFunction, days: number[]) {
  const names = weekdayNames(t);
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 7) return t("schedule.everyDay");
  const run = sorted.every((day, index) => index === 0 || day === sorted[index - 1] + 1);
  if (run && sorted.length >= 3) return `${names[sorted[0] - 1]} – ${names[sorted[sorted.length - 1] - 1]}`;
  return sorted.map((day) => names[day - 1]).join(", ");
}

function duration(t: TFunction, minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t("changeDay.minutes", { count: m });
  return m === 0 ? t("block.hours", { count: h }) : t("block.hoursMinutes", { h, m });
}

const addHref = (date: string, part: Part) => `/schedule/day?date=${date}&add=${part}` as Href;

// 29 Schedule (the doctor's own tab): 7 days back to the end of the booking window.
// A session card opens its details (30); its ⋮ menu (29d) lists only the changes that
// apply and opens 22 on that option. A part with no session on today or later is a
// greyed card (chevron) that opens 22 to add one; a weekly row opens 21.
export function ScheduleScreen({ doctorId }: { doctorId: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctor(doctorId);
  const blocks = useDoctorBlocks(doctorId);
  const hospital = useHospitalSchedule(member?.hospital_id);
  const tz = hospital.data?.time_zone;
  const first = tz ? hospitalDay(tz, -HISTORY_DAYS) : undefined;
  const today = tz ? hospitalDay(tz) : undefined;
  const last = tz && hospital.data ? hospitalDay(tz, hospital.data.booking_window_days) : undefined;
  const sessions = useDoctorSessions(doctorId, first, last);
  const [day, setDay] = useState<string | null>(null);
  // Tapping the title goes back to Today and scrolls the strip to it.
  const [toToday, setToToday] = useState(0);
  const backToToday = () => {
    setDay(null);
    setToToday((count) => count + 1);
  };

  const header = (
    <AppHeader
      variant="tab"
      hospitalName={member?.hospital_name}
      title={t("schedule.title")}
      onTitlePress={backToToday}
      titleHint={t("schedule.backToToday")}
      aside={doctor.data?.chamber ? t("doctor.chamber", { chamber: doctor.data.chamber }) : undefined}
      userName={member?.hospital_name}
    />
  );

  const error = doctor.error ?? hospital.error ?? blocks.error ?? sessions.error;
  const refetch = async () => {
    await Promise.all([doctor.refetch(), hospital.refetch(), blocks.refetch(), sessions.refetch()]);
  };
  if (!hospital.data || !tz || !today || !blocks.data || !sessions.data) {
    return (
      <View className="flex-1 bg-background">
        {header}
        <View className="gap-3 px-4 pt-2">
          {error ? (
            <Card className="items-start gap-3">
              <Text variant="body">{errorMessage(error, t)}</Text>
              <Button variant="tonal" size="sm" onPress={refetch}>
                <ButtonText>{t("common.retry")}</ButtonText>
              </Button>
            </Card>
          ) : (
            <>
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </>
          )}
        </View>
      </View>
    );
  }

  const selected = day ?? today;
  const label = (offset: number, key: string) =>
    offset === 0
      ? t("tabs.today")
      : offset === 1
        ? t("changeDay.tomorrow")
        : offset === -1
          ? t("schedule.yesterday")
          : shortDay(t, key);
  const chips = Array.from({ length: HISTORY_DAYS + hospital.data.booking_window_days + 1 }, (_, index) => {
    const offset = index - HISTORY_DAYS;
    const key = hospitalDay(tz, offset);
    return { key, offset, top: label(offset, key), middle: dayMonth(key, i18n.language) };
  });
  const chip = chips.find((item) => item.key === selected);
  const dayTitle =
    chip && Math.abs(chip.offset) <= 1 ? chip.top : `${shortDay(t, selected)} ${dayMonth(selected, i18n.language)}`;

  const daySessions = sessions.data.filter((session) => session.session_date === selected);
  const blockById = new Map(blocks.data.map((block) => [block.id, block]));
  // Today and later: one card per part, a greyed card where a part has none.
  const showEmpty = selected >= today;

  return (
    <View className="flex-1 bg-background">
      {header}
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-8 pt-2"
        refreshControl={<RefreshControl refreshing={sessions.isRefetching} onRefresh={refetch} />}
      >
        <DateChipStrip days={chips} value={selected} onChange={setDay} scrollTo={today} scrollNonce={toToday} />

        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-3">
            <Text variant="section" accessibilityRole="header">
              {dayTitle}
            </Text>
            {daySessions.length > 0 ? (
              <Text variant="caption" className="text-muted-foreground">
                {t("schedule.sessions", { count: daySessions.length })}
              </Text>
            ) : null}
          </View>
          {!showEmpty && daySessions.length === 0 ? (
            <Text variant="caption" className="text-muted-foreground">
              {t("schedule.noSessions")}
            </Text>
          ) : (
            PARTS.flatMap((part) => {
              const ofPart = daySessions.filter((session) => partOf(session) === part);
              if (ofPart.length === 0) {
                return showEmpty ? [<EmptyPart key={part} part={part} date={selected} />] : [];
              }
              return ofPart.map((session) => (
                <ScheduleSession
                  key={session.id}
                  session={session}
                  block={session.block_id ? blockById.get(session.block_id) : undefined}
                  isToday={selected === today}
                  timeZone={tz}
                />
              ));
            })
          )}
        </View>

        <View className="gap-2">
          <Text variant="section" accessibilityRole="header">
            {t("doctor.weekly")}
          </Text>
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
      </ScrollView>
    </View>
  );
}

function ScheduleSession({
  session,
  block,
  isToday,
  timeZone,
}: {
  session: DaySession;
  block?: Block;
  isToday: boolean;
  timeZone: string;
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
      onPress={() => router.push(`/schedule/view/${session.id}` as Href)}
      accessibilityLabel={t(`parts.${part}`)}
      accessibilityHint={t("schedule.openSession")}
      trailing={canChange(session, timeZone) ? <SessionMenu session={session} /> : undefined}
    />
  );
}

// A part with no session on this date: greyed; the card opens 22 to add one.
function EmptyPart({ part, date }: { part: Part; date: string }) {
  const { t } = useTranslation();
  const add = () => router.push(addHref(date, part));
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
        <Icon as={PART_ICONS[part]} className="h-5 w-5 text-strong" />
        <Text variant="row-title" className="shrink-0">
          {name}
        </Text>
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

type MenuOption = { key: string; icon: LucideIcon; label: string; destructive?: boolean };

// 29d: ⋮ beside the badge. Only what applies: upcoming → time, limit, cancel; live or
// paused → end time, limit; cancelled and not over → restore. Each opens 22 on it.
function SessionMenu({ session }: { session: DaySession }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const part = t(`parts.${partOf(session)}`);
  const running = session.status === "live" || session.status === "paused";
  const options: MenuOption[] =
    session.status === "cancelled"
      ? [{ key: "restore", icon: RotateCcw, label: t("changeDay.optRestore") }]
      : [
          { key: "time", icon: Clock, label: t(running ? "changeDay.optEndTime" : "changeDay.optTime") },
          { key: "limit", icon: Ticket, label: t("changeDay.optLimit") },
          ...(running ? [] : [{ key: "cancel", icon: CircleX, label: t("schedule.cancelThisDate"), destructive: true }]),
        ];
  const go = (option: string) =>
    router.push(`/schedule/day?date=${session.session_date}&session=${session.id}&option=${option}` as Href);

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
