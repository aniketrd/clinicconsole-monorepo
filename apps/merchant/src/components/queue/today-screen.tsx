import { FlashList } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View } from "react-native";

import { CalendarPlus, CircleX, Search } from "@/components/icons";
import { dayDate, dayMonth, shortDay } from "@/components/doctor/doctor-format";
import { TodayCard } from "@/components/queue/today-card";
import { useQueueAction } from "@/components/queue/use-queue-action";
import { AppHeader } from "@/components/ui/app-header";
import { Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, ChipRow } from "@/components/ui/chip";
import { DateChipStrip, type DateChip } from "@/components/ui/date-chip-strip";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, useDoctorForMember, useHospitalSchedule } from "@/hooks/use-doctor";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useTokenColors } from "@/hooks/use-token-colors";
import {
  boardStatus,
  doctorBusyWith,
  sortSessions,
  useDaySessions,
  useMinuteTick,
  useTodayBoard,
  type BoardSession,
  type BoardStatus,
} from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";
import { formatDate } from "@/lib/format-date";
import { useTabResets } from "@/stores/tab-resets";
import { useTodayOpen } from "@/stores/today-open";

// The date strip reaches this many days back, as on Schedule (29).
const HISTORY_DAYS = 7;

type Filter = "mine" | "all" | BoardStatus;

const FILTERS: { key: Filter; tone?: "mint" | "butter" | "neutral" }[] = [
  { key: "all" },
  { key: "live", tone: "mint" },
  { key: "paused", tone: "butter" },
  { key: "upcoming", tone: "neutral" },
  { key: "ended", tone: "neutral" },
];

// Today (06, plan 29: for every role). Every doctor's session that day, live. The search stays
// above the list; the status chips scroll with it. Anyone with an active doctor record also
// gets a Mine chip (06e): doctors open on it, owners and admins who are doctors on All.
export function TodayScreen() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctorForMember(member?.member_id);
  const schedule = useHospitalSchedule(member?.hospital_id);
  const day = schedule.data ? hospitalDay(schedule.data.time_zone) : undefined;
  const doctorId = doctor.data?.is_active ? doctor.data.id : undefined;

  // On another day (06d) the title is "Sessions" with that date: never claims to be today.
  const makeTop = (shown?: string) => (
    <AppHeader
      variant="tab"
      hospitalName={member?.hospital_name}
      title={shown && shown !== day ? t("today.sessionsTitle") : t("tabs.today")}
      // The hospital's day, not the phone's: a phone outside the hospital's time zone
      // would show the wrong date.
      aside={(shown ?? day) ? formatDate(dayDate((shown ?? day) as string), i18n.language) : undefined}
      userName={member?.hospital_name}
    />
  );

  return (
    <SessionsView
      makeTop={makeTop}
      doctorId={doctorId}
      // Wait for the doctor record, so a doctor never sees All flash before Mine.
      doctorLoading={doctor.isLoading}
      defaultFilter={doctorId && member?.role === "doctor" ? "mine" : "all"}
    />
  );
}

// 06 / 06d (plan 24): a date strip (7 days back to the booking window), then that day's
// sessions as short cards with search, status chips and the Book button. Today's cards
// open in place; another day's open their Session Board.
type SessionsViewProps = {
  makeTop: (day?: string) => React.ReactNode;
  // The signed-in member's active doctor record, if any: Mine and their own session opening by itself.
  doctorId?: string;
  doctorLoading: boolean;
  defaultFilter: Filter;
};

function SessionsView({ makeTop, doctorId, doctorLoading, defaultFilter }: SessionsViewProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const today = useTodayBoard(member?.hospital_id);
  const schedule = useHospitalSchedule(member?.hospital_id);
  // A tab press (a newer reset) wins over the last picked day.
  const resets = useTabResets((state) => state.resets.today ?? 0);
  const [picked, setPickedDay] = useState<{ day: string; at: number } | null>(null);
  const setPicked = (day: string) => setPickedDay({ day, at: resets });
  const selected = picked && picked.at === resets ? picked.day : today.day;
  const otherDay = Boolean(selected && today.day && selected !== today.day);
  const other = useDaySessions(member?.hospital_id, otherDay ? selected : undefined);
  const loaded = otherDay ? { ...other, refetch: other.refetch, timeZone: today.timeZone } : today;
  const board = { ...loaded, isLoading: loaded.isLoading || doctorLoading };
  const openMap = useTodayOpen((state) => state.open);
  const setOpen = useTodayOpen((state) => state.setOpen);
  const { busy, run } = useQueueAction();
  const now = useMinuteTick();
  const pull = usePullRefresh(board.refetch);
  const [strong] = useTokenColors(["--color-strong"]);
  const [text, setText] = useState("");
  // A tab press (a newer reset) goes back to the default chip, as it does to today.
  const [chosen, setChosen] = useState<{ key: Filter; at: number } | null>(null);
  const setFilter = (key: Filter) => setChosen({ key, at: resets });
  const pickedFilter = chosen && chosen.at === resets ? chosen.key : defaultFilter;
  const filter: Filter = pickedFilter === "mine" && !doctorId ? "all" : pickedFilter;
  const isMine = useCallback((session: BoardSession) => session.doctor_id === doctorId, [doctorId]);
  const sessions = useMemo(() => sortSessions(board.data ?? []), [board.data]);
  const needle = text.trim().toLowerCase();
  const searched = needle
    ? sessions.filter((session) =>
        `${session.doctor.full_name} ${session.doctor.chamber ?? ""}`.toLowerCase().includes(needle),
      )
    : sessions;
  const matches = (key: Filter) => (session: BoardSession) =>
    key === "all" || (key === "mine" ? isMine(session) : boardStatus(session) === key);
  const counts = (key: Filter) => searched.filter(matches(key)).length;
  const shown = searched.filter(matches(filter));
  // Under Mine, a line points to the other doctors' sessions that day.
  const othersHidden = filter === "mine" && sessions.some((session) => !isMine(session));

  const timeZone = today.timeZone ?? "Asia/Kolkata";
  // A live session opens by itself when it's the only one live, until someone toggles it.
  const live = sessions.filter((session) => boardStatus(session) === "live");
  const autoOpen = !otherDay && live.length === 1 ? live[0].id : null;
  // A doctor's own live or paused session opens by itself too, whichever chip is on (plan 29).
  const mineLive = otherDay
    ? null
    : (sessions.find((session) => isMine(session) && (session.status === "live" || session.status === "paused"))?.id ?? null);
  const isOpen = useCallback(
    (id: string) => openMap[id] ?? (id === autoOpen || id === mineLive),
    [openMap, autoOpen, mineLive],
  );
  const renderItem = useCallback(
    ({ item }: { item: BoardSession }) => (
      <TodayCard
        session={item}
        timeZone={timeZone}
        now={now}
        busy={busy}
        run={run}
        open={isOpen(item.id)}
        onToggle={setOpen}
        otherDay={otherDay}
        busyWith={item.status === "scheduled" ? doctorBusyWith(sessions, item) : null}
      />
    ),
    [timeZone, now, busy, run, isOpen, setOpen, otherDay, sessions],
  );

  const tz = today.timeZone;
  const days: DateChip[] =
    tz && schedule.data
      ? Array.from({ length: HISTORY_DAYS + schedule.data.booking_window_days + 1 }, (_, index) => {
          const offset = index - HISTORY_DAYS;
          const key = hospitalDay(tz, offset);
          return {
            key,
            top:
              offset === 0
                ? t("tabs.today")
                : offset === 1
                  ? t("changeDay.tomorrow")
                  : offset === -1
                    ? t("schedule.yesterday")
                    : shortDay(t, key),
            middle: dayMonth(key, i18n.language),
          };
        })
      : [];

  const header = sessions.length || doctorId ? (
    <ChipRow className="mb-4">
      {(doctorId ? [{ key: "mine" as Filter }, ...FILTERS] : FILTERS)
        .filter(({ key }) => key === "all" || key === "mine" || key === filter || counts(key) > 0)
        .map(({ key, tone }) => (
          <Chip
            key={key}
            label={
              key === "all"
                ? t("today.all")
                : key === "mine"
                  ? t("today.mine")
                  : t(`enums.session_status.${key === "upcoming" ? "scheduled" : key}`)
            }
            count={counts(key)}
            countTone={tone}
            selected={filter === key}
            onPress={() => setFilter(key)}
          />
        ))}
    </ChipRow>
  ) : null;

  const empty = board.isLoading ? (
    <View className="gap-4">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className="h-[120px] rounded-3xl" />
      ))}
    </View>
  ) : board.isError && !board.data ? (
    <Card className="items-start gap-3">
      <Text variant="body">{errorMessage(board.error, t)}</Text>
      <Button variant="tonal" size="sm" onPress={() => void board.refetch()}>
        <ButtonText>{t("common.retry")}</ButtonText>
      </Button>
    </Card>
  ) : sessions.length && !(filter === "mine" && !needle) ? (
    <Text variant="body" className="py-6 text-center text-muted-foreground">
      {t("today.noMatch")}
    </Text>
  ) : (
    <View className="items-center gap-1 py-10">
      <Text variant="row-title">{t("today.noSessions")}</Text>
      <Text variant="body" className="text-center text-muted-foreground">
        {othersHidden ? t("today.othersUnderAll") : t("today.noSessionsBody")}
      </Text>
    </View>
  );

  const footer =
    othersHidden && shown.length ? (
      <Text variant="caption" className="pt-4 text-center text-muted-foreground">
        {t("today.othersUnderAll")}
      </Text>
    ) : null;

  return (
    <View className="flex-1 bg-background">
      {makeTop(selected)}
      {days.length && selected ? (
        <View className="pt-1">
          <DateChipStrip days={days} value={selected} onChange={setPicked} scrollTo={today.day} scrollNonce={resets} />
        </View>
      ) : null}
      <View className="px-4 pb-3 pt-2">
        <Input>
          <InputIcon as={Search} />
          <InputField
            value={text}
            onChangeText={setText}
            placeholder={t("today.search")}
            accessibilityLabel={t("today.search")}
            autoCorrect={false}
            autoComplete="off"
          />
          {text ? (
            <InputSlot onPress={() => setText("")} accessibilityRole="button" accessibilityLabel={t("patients.clearSearch")}>
              <Icon as={CircleX} size="md" className="text-muted-foreground" />
            </InputSlot>
          ) : null}
        </Input>
      </View>
      <FlashList
        data={board.isLoading || (board.isError && !board.data) ? [] : shown}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        extraData={`${i18n.language}|${now.getTime()}|${busy}|${selected}|${JSON.stringify(openMap)}`}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        maintainVisibleContentPosition={{ disabled: true }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 112 }}
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={strong} />}
      />
      <Fab
        icon={CalendarPlus}
        label={t("booking.book")}
        accessibilityLabel={t("booking.newBooking")}
        onPress={() => router.push("/today/new" as Href)}
      />
    </View>
  );
}

function Separator() {
  return <View className="h-3" />;
}
