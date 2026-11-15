import { useMappingHelper } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { memo, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";

import { checkIn, clearPriority, undoCheckIn } from "@/hooks/use-booking";
import { hospitalDay } from "@/hooks/use-doctor";
import { ChevronDown, ClipboardCheck, LayoutGrid, Megaphone, Pause, Play, UserPlus } from "@/components/icons";
import { sessionPart } from "@/components/booking/booking-format";
import { specialtyName, timeRange } from "@/components/doctor/doctor-format";
import { QueueEntry } from "@/components/queue/queue-entry";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { SessionProgress } from "@/components/ui/progress";
import { SessionCard } from "@/components/ui/session-card";
import { TokenStub } from "@/components/ui/token-stub";
import { Text } from "@/components/ui/text";
import {
  callNext,
  pauseSession,
  resumeSession,
  returnToQueue,
  startSession,
  summarise,
  type BoardRow,
  type BoardSession,
} from "@/hooks/use-today";

type TodayCardProps = {
  session: BoardSession;
  timeZone: string;
  now: Date;
  busy: string | null;
  run: (key: string, action: () => Promise<unknown>, done?: string) => Promise<void>;
  // Plan 24: short by default; open shows the details in place. Another day's card is
  // short only and opens its Session Board.
  open: boolean;
  onToggle: (sessionId: string, open: boolean) => void;
  otherDay?: boolean;
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
// Expand and collapse: details fade in (200ms) and out (150ms); reduce motion keeps fades.
const REVEAL_IN = FadeIn.duration(200).easing(EASE_OUT).reduceMotion(ReduceMotion.Never);
const REVEAL_OUT = FadeOut.duration(150).reduceMotion(ReduceMotion.Never);

// Down = opens here, up = close; it turns in place (DESIGN.md "Session card, short").
function Chevron({ open }: { open: boolean }) {
  const turn = useSharedValue(open ? 180 : 0);
  useEffect(() => {
    turn.value = withTiming(open ? 180 : 0, { duration: 200, easing: EASE_OUT });
  }, [open, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View style={style}>
      <Icon as={ChevronDown} size="md" className={open ? "text-strong" : "text-muted-foreground"} />
    </Animated.View>
  );
}

const openSlip = (row: BoardRow) => router.push(`/today/booking/${row.id}` as Href);

// One session on Today (06, plan 24): a short card (doctor, times, status; who's with the
// doctor and the counts; the next step) that opens in place into progress, the next two
// in line and the session's actions. Another day (06d) and ended sessions open in place
// too, read-only.
function TodayCardBase({ session, timeZone, now, busy, run, open, onToggle, otherDay = false }: TodayCardProps) {
  const { t } = useTranslation();
  const { getMappingKey } = useMappingHelper();
  const summary = summarise(session);
  const { status } = summary;
  const ended = status === "ended";
  const key = (action: string) => `${action}:${session.id}`;
  const isBusy = (action: string) => busy === key(action);
  const next = summary.nextInLine.slice(0, 2);
  const board = (query = "") => router.push(`/today/session/${session.id}${query}` as Href);
  const { doctor } = session;
  const times = timeRange(session.start_time, session.end_time);
  const booked = summary.booked;
  const callNextRow = summary.callOrder[0] ?? null;

  const toggle =
    status === "live"
      ? { label: t("today.pauseSession"), icon: Pause, action: "pause", call: () => pauseSession(session.id) }
      : status === "paused"
        ? { label: t("today.paused"), icon: Pause, action: "resume", call: () => resumeSession(session.id) }
        : status === "upcoming"
          ? { label: t("today.startSession"), icon: Play, action: "start", call: () => startSession(session.id) }
          : null;

  // The next step, as on the dock: Call Next (the Checkout sheet first when someone is
  // with the doctor), Resume, Start.
  const callNextNow = () =>
    summary.nowServing
      ? router.push(`/today/booking/${summary.nowServing.id}/checkout?next=1` as Href)
      : run(key("call-next"), () => callNext(session.id));
  const step =
    status === "live"
      ? { label: t("today.callNext"), icon: Megaphone, action: "call-next", onPress: callNextNow, disabled: !callNextRow }
      : status === "paused"
        ? { label: t("today.resume"), icon: Play, action: "resume", onPress: () => run(key("resume"), () => resumeSession(session.id)), disabled: false }
        : status === "upcoming"
          ? { label: t("today.start"), icon: Play, action: "start", onPress: () => run(key("start"), () => startSession(session.id)), disabled: false }
          : null;

  const counts = t("today.shortCounts", { waiting: summary.waiting, done: summary.done });
  const summaryLine = otherDay
    ? summary.limit != null
      ? t("today.bookedOf", { count: booked, limit: summary.limit })
      : t("today.bookedCount", { count: booked })
    : ended
      ? t("today.endedCounts", { done: summary.done })
      : status === "upcoming"
        ? summary.limit != null
          ? t("today.bookedOf", { count: booked, limit: summary.limit })
          : t("today.bookedCount", { count: booked })
        : counts;

  // Every card opens in place, whatever its day (user, 16 Nov). Other days and ended
  // sessions are read-only: progress, the first two bookings or visits, Session Board.
  const readOnly = otherDay || ended;
  const past = ended || session.session_date < hospitalDay(timeZone);
  const firstTwo = [...session.appointments]
    .filter((row) => past || (row.status !== "cancelled" && row.status !== "rescheduled"))
    .sort((a, b) => a.token - b.token)
    .slice(0, 2);
  const press = () => onToggle(session.id, !open);
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${doctor.full_name}, ${t(`enums.session_status.${session.status}`)}`}
    >
      <SessionCard
        short
        status={status}
        statusLabel={t(`enums.session_status.${session.status}`)}
        specialty={doctor.specialty_code ?? ""}
        specialtyLabel={specialtyName(t, doctor) ?? ""}
        doctorName={doctor.full_name}
        time={times}
        chamber={doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : ""}
        part={{ code: sessionPart(session), label: t(`parts.${sessionPart(session)}`) }}
        counts={{ done: summary.done, waiting: summary.waiting, booked: 0, limit: summary.limit }}
        countLabels={{ done: "", waiting: "", booked: "" }}
      >
        <View className="flex-row items-center gap-3">
          {!otherDay && summary.nowServing ? (
            <>
              <TokenStub value={summary.nowServing.token} now notchClassName="bg-card" />
              <View className="flex-1 gap-0.5">
                <Text variant="label" numberOfLines={1}>
                  {summary.nowServing.patient.full_name}
                </Text>
                <Text variant="caption" className="text-muted-foreground">
                  {summaryLine}
                </Text>
              </View>
            </>
          ) : (
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {summaryLine}
            </Text>
          )}
          {!otherDay && step ? (
            <Button
              variant="add"
              size="sm"
              hitSlop={HIT_SLOP}
              isDisabled={step.disabled || isBusy(step.action)}
              onPress={step.onPress}
            >
              {isBusy(step.action) ? <ButtonSpinner /> : <ButtonIcon as={step.icon} />}
              <ButtonText maxFontSizeMultiplier={1.3}>{step.label}</ButtonText>
            </Button>
          ) : null}
          <Chevron open={open} />
        </View>

        {open && readOnly ? (
          <Animated.View entering={REVEAL_IN} exiting={REVEAL_OUT} className="gap-3">
            <SessionProgress
              done={summary.done}
              waiting={summary.waiting}
              booked={summary.booked - summary.done - summary.waiting}
              capacity={summary.limit ?? 0}
            />
            {firstTwo.length ? (
              <View className="gap-2">
                <Text variant="label">{past ? t("board.visits") : t("board.bookings")}</Text>
                {firstTwo.map((row, index) => (
                  <QueueEntry
                    key={getMappingKey(row.id, index)}
                    row={row}
                    ended
                    busy={busy}
                    onOpen={openSlip}
                    onCheckIn={openSlip}
                  />
                ))}
              </View>
            ) : null}
            <Button variant="tonal" size="card" onPress={() => board()}>
              <ButtonIcon as={LayoutGrid} />
              <ButtonText numberOfLines={1}>{t("today.sessionBoard")}</ButtonText>
            </Button>
          </Animated.View>
        ) : null}

        {open && !readOnly ? (
          <Animated.View entering={REVEAL_IN} exiting={REVEAL_OUT} className="gap-3">
            <SessionProgress
              done={summary.done}
              waiting={summary.waiting}
              booked={summary.booked - summary.done - summary.waiting}
              capacity={summary.limit ?? 0}
            />
            {next.length ? (
              <View className="gap-2">
                <Text variant="label">{t("session.nextInLine")}</Text>
                {next.map((row, index) => (
                  <QueueEntry
                    key={getMappingKey(row.id, index)}
                    row={row}
                    callNext={false}
                    busy={busy}
                    onOpen={openSlip}
                    onCheckIn={(item) => run(`check-in:${item.id}`, () => checkIn(item.id), t("booking.checkedIn"))}
                    onReturn={(item) => run(`return:${item.id}`, () => returnToQueue(item.id), t("board.returned"))}
                    bookingRoot="/today/booking"
                    menuActions={{
                      onUndoCheckIn: (item) => run(`undo:${item.id}`, () => undoCheckIn(item.id), t("detail.checkInUndone")),
                      onUndoPriority: (item) => run(`unpriority:${item.id}`, () => clearPriority(item.id), t("detail.priorityRemoved")),
                    }}
                  />
                ))}
              </View>
            ) : null}
            <View className="gap-2">
              <View className="flex-row gap-2">
                <Button
                  variant="tonal"
                  size="card"
                  className="flex-1"
                  onPress={() => router.push(`/today/walk-in?session=${session.id}` as Href)}
                >
                  <ButtonIcon as={UserPlus} />
                  <ButtonText numberOfLines={1}>{t("today.walkIn")}</ButtonText>
                </Button>
                <Button variant="tonal" size="card" className="flex-1" onPress={() => board("?find=1")}>
                  <ButtonIcon as={ClipboardCheck} />
                  <ButtonText numberOfLines={1}>{t("today.checkIn")}</ButtonText>
                </Button>
              </View>
              <View className="flex-row gap-2">
                {toggle ? (
                  // The row never changes shape: while paused this reads "Paused", greyed;
                  // Resume is the next-step button above (the dock rule).
                  <Button
                    variant="tonal"
                    size="card"
                    className="flex-1"
                    isDisabled={status === "paused" || isBusy(toggle.action)}
                    onPress={() => run(key(toggle.action), toggle.call)}
                  >
                    {isBusy(toggle.action) && status !== "paused" ? <ButtonSpinner /> : <ButtonIcon as={toggle.icon} />}
                    <ButtonText numberOfLines={1}>{toggle.label}</ButtonText>
                  </Button>
                ) : null}
                <Button variant="tonal" size="card" className="flex-1" onPress={() => board()}>
                  <ButtonIcon as={LayoutGrid} />
                  <ButtonText numberOfLines={1}>{t("today.sessionBoard")}</ButtonText>
                </Button>
              </View>
            </View>
          </Animated.View>
        ) : null}
      </SessionCard>
    </Pressable>
  );
}

export const TodayCard = memo(TodayCardBase);
