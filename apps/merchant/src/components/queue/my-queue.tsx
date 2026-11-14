import { FlashList, type ListRenderItemInfo } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View } from "react-native";

import { sessionPart } from "@/components/booking/booking-format";
import { dayDate, hhmm, timeRange } from "@/components/doctor/doctor-format";
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  CircleCheck,
  CircleStop,
  Megaphone,
  Pause,
  Play,
  Stethoscope,
  UserX,
} from "@/components/icons";
import { ageGender, ageOf, formatPatientId } from "@/components/patient/patient-format";
import { CallNextConfirm } from "@/components/queue/call-next-confirm";
import { NowServing } from "@/components/queue/now-serving";
import { QueueEntry } from "@/components/queue/queue-entry";
import { useQueueAction } from "@/components/queue/use-queue-action";
import { Badge, BadgeText } from "@/components/ui/badge";
import { BottomDock } from "@/components/ui/bottom-dock";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SessionSummary } from "@/components/ui/session-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { TokenStub } from "@/components/ui/token-stub";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useDoctorForMember, useDoctorSessions, useHospitalSchedule } from "@/hooks/use-doctor";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useTokenColors } from "@/hooks/use-token-colors";
import {
  boardStatus,
  callNext,
  markNotHere,
  pauseSession,
  resumeSession,
  startSession,
  summarise,
  useMinuteTick,
  usePastVisits,
  useTodayBoard,
  type BoardRow,
  type BoardSession,
} from "@/hooks/use-today";
import { formatDate } from "@/lib/format-date";
import { formatToken } from "@/lib/format-token";

type Item = { type: "summary" } | { type: "now" } | { type: "heading" } | { type: "row"; row: BoardRow } | { type: "empty" };

type MyQueueProps = {
  // Above the list and never scrolling: the doctor tab's header, or Today's header and switch.
  top: ReactNode;
  // Where End Session opens, and Open Schedule (08c).
  endHref: (sessionId: string) => string;
  scheduleHref: (doctorId: string) => string;
};

type NoteInput = ComponentRef<typeof TextareaInput>;
const focusInput = (input: NoteInput | null) => (input as unknown as { focus?: () => void } | null)?.focus?.();
const noop = () => {};

// The session My Queue shows: live or paused, else the next one today not yet over.
function pickSession(sessions: BoardSession[], now: string) {
  return (
    sessions.find((session) => session.status === "live" || session.status === "paused") ??
    sessions.find((session) => session.status === "scheduled" && session.end_time.slice(0, 5) > now) ??
    null
  );
}

// 08 My Queue (plan 19): the doctor's own session. Start, Now seeing with a note that is
// saved when the visit closes, Done, Not Here, Call Next (confirmed when someone is with
// the doctor, 08d/08e), Pause, End. 08b before Start, 08c when nothing is left today.
export function MyQueue({ top, endHref, scheduleHref }: MyQueueProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctorForMember(member?.member_id);
  const board = useTodayBoard(member?.hospital_id);
  const { busy, run } = useQueueAction();
  const now = useMinuteTick();
  const pull = usePullRefresh(board.refetch);
  const [strong] = useTokenColors(["--color-strong"]);
  const noteInput = useRef<NoteInput>(null);
  // The note belongs to one visit: typed text for another appointment is dropped.
  const [note, setNote] = useState<{ id: string | null; text: string }>({ id: null, text: "" });
  // Done and Call Next (with someone with the doctor) confirm first, with the note check.
  const [confirm, setConfirm] = useState<{ open: boolean; mode: "callNext" | "checkout" }>({ open: false, mode: "callNext" });

  const doctorId = doctor.data?.id;
  const timeZone = board.timeZone ?? "Asia/Kolkata";
  const clock = hospitalTime(timeZone, now);
  // React Compiler (app.json) memoizes this screen; no hand-written useMemo/useCallback.
  const mine = (board.data ?? [])
    .filter((session) => session.doctor_id === doctorId)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const session = pickSession(mine, clock);
  const summary = session ? summarise(session) : null;
  const current = summary?.nowServing ?? null;
  const noteText = note.id === current?.id ? note.text : "";
  const setNoteText = (text: string) => setNote({ id: current?.id ?? null, text });
  const next = summary?.callOrder[0] ?? null;
  const status = summary?.status;
  const key = (action: string) => `${action}:${session?.id}`;
  const isBusy = (action: string) => busy === key(action);

  const queueRows = summary ? [...summary.callOrder, ...summary.nextInLine.filter((row) => row.status === "skipped")] : [];
  const items: Item[] = summary
    ? [
        { type: "summary" },
        { type: "now" },
        { type: "heading" },
        ...(queueRows.length ? queueRows.map((row) => ({ type: "row" as const, row })) : [{ type: "empty" as const }]),
      ]
    : [];

  const done = () => setConfirm({ open: true, mode: "checkout" });

  const renderItem = ({ item }: ListRenderItemInfo<Item>) => {
    if (!session || !summary) return null;
    switch (item.type) {
      case "summary":
        return (
          <View className="pb-4">
            <SessionSummary
              part={sessionPart(session)}
              status={summary.status}
              title={t("myQueue.sessionName", { part: t(`parts.${sessionPart(session)}`) })}
              lines={[
                [
                  timeRange(session.start_time, session.end_time),
                  session.doctor.chamber ? t("doctor.chamber", { chamber: session.doctor.chamber }) : null,
                ]
                  .filter(Boolean)
                  .join(" · "),
              ]}
              badge={
                <Badge variant={{ live: "mint", paused: "butter", upcoming: "neutral", ended: "neutral" }[summary.status] as "mint"} dot>
                  <BadgeText>{t(`enums.session_status.${session.status}`)}</BadgeText>
                </Badge>
              }
              done={summary.done}
              waiting={summary.waiting}
              booked={summary.booked}
              limit={summary.limit}
              labels={{ done: t("session.done"), waiting: t("session.waiting"), booked: t("session.booked") }}
            />
          </View>
        );
      case "now":
        return (
          <View className="pb-4">
            {current && summary.status === "live" ? (
              <NowSeeing
                row={current}
                note={noteText}
                onNote={setNoteText}
                inputRef={noteInput}
                today={board.day}
                busy={busy}
                doneKey={key("done")}
                notHereKey={key("not-here")}
                onDone={done}
                onNotHere={() => run(key("not-here"), () => markNotHere(current.id))}
              />
            ) : (
              <NowServing
                status={summary.status}
                row={current}
                waiting={summary.waiting}
                startTime={session.start_time}
                pausedAt={session.paused_at}
                endedAt={session.ended_at}
                timeZone={timeZone}
                now={now}
              />
            )}
          </View>
        );
      case "heading":
        return (
          <View className="flex-row items-center justify-between pb-2">
            <Text variant="label">{t("session.nextInLine")}</Text>
            <Text variant="caption" className="text-muted-foreground">
              {t("board.inOrder")}
            </Text>
          </View>
        );
      case "row":
        return (
          <View className="pb-2">
            <QueueEntry row={item.row} readOnly busy={null} onOpen={noop} onCheckIn={noop} />
          </View>
        );
      case "empty":
        return (
          <Text variant="body" className="py-6 text-center text-muted-foreground">
            {t("board.noOneWaiting")}
          </Text>
        );
    }
  };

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

  if (!session || !summary) {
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

  const dock =
    status === "ended" ? null : status === "upcoming" ? (
      <BottomDock
        primary={
          <Button
            variant="primary"
            size="dock"
            isDisabled={isBusy("start")}
            onPress={() => run(key("start"), () => startSession(session.id))}
          >
            {isBusy("start") ? <ButtonSpinner /> : <ButtonIcon as={Play} />}
            <ButtonText>{t("today.startSession")}</ButtonText>
          </Button>
        }
      />
    ) : (
      <BottomDock
        primary={
          status === "paused" ? (
            <Button
              variant="primary"
              size="dock"
              isDisabled={isBusy("resume")}
              onPress={() => run(key("resume"), () => resumeSession(session.id))}
            >
              {isBusy("resume") ? <ButtonSpinner /> : <ButtonIcon as={Play} />}
              <ButtonText>{t("board.resume")}</ButtonText>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="dock"
              className="min-h-14 justify-between"
              isDisabled={!next || isBusy("call-next")}
              onPress={() => (current ? setConfirm({ open: true, mode: "callNext" }) : run(key("call-next"), () => callNext(session.id)))}
            >
              <View className="flex-1 flex-row items-center gap-2.5">
                {isBusy("call-next") ? <ButtonSpinner /> : <ButtonIcon as={Megaphone} />}
                <View className="flex-1">
                  <ButtonText className="text-left">{t("today.callNext")}</ButtonText>
                  <Text variant="caption" numberOfLines={1} className="text-primary-foreground">
                    {next
                      ? t("board.callNextWho", { token: formatToken(next.token, i18n.language), name: next.patient.full_name })
                      : t("board.nobodyCheckedIn")}
                  </Text>
                </View>
              </View>
              <ButtonIcon as={ArrowRight} />
            </Button>
          )
        }
        secondary={
          <>
            {status === "live" ? (
              <Button
                variant="tonal"
                size="dock"
                className="flex-1"
                isDisabled={isBusy("pause")}
                onPress={() => run(key("pause"), () => pauseSession(session.id))}
              >
                {isBusy("pause") ? <ButtonSpinner /> : <ButtonIcon as={Pause} />}
                <ButtonText numberOfLines={1}>{t("board.pause")}</ButtonText>
              </Button>
            ) : null}
            <Button
              variant="destructive"
              size="dock"
              className="flex-1"
              onPress={() => router.push(endHref(session.id) as Href)}
            >
              <ButtonIcon as={CircleStop} />
              <ButtonText numberOfLines={1}>{t("board.endSession")}</ButtonText>
            </Button>
          </>
        }
      />
    );

  return (
    <View className="flex-1 bg-background">
      {top}
      <FlashList
        data={items}
        keyExtractor={(item) => (item.type === "row" ? item.row.id : item.type)}
        getItemType={(item) => item.type}
        renderItem={renderItem}
        extraData={`${i18n.language}|${now.getTime()}|${busy}|${noteText}|${current?.id}`}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        maintainVisibleContentPosition={{ disabled: true }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: dock ? 196 : 24 }}
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={strong} />}
      />
      {dock}
      <CallNextConfirm
        isOpen={confirm.open}
        mode={confirm.mode}
        session={session}
        onClose={() => setConfirm((state) => ({ ...state, open: false }))}
        note={noteText}
        onAddNote={() => setTimeout(() => focusInput(noteInput.current), 200)}
        onCalled={() => setNote({ id: null, text: "" })}
      />
    </View>
  );
}

type NowSeeingProps = {
  row: BoardRow;
  note: string;
  onNote: (text: string) => void;
  inputRef: React.RefObject<NoteInput | null>;
  today: string | undefined;
  busy: string | null;
  doneKey: string;
  notHereKey: string;
  onDone: () => void;
  onNotHere: () => void;
};

// 08: who is with the doctor, why they came, the doctor's note, Done and Not Here.
function NowSeeing({ row, note, onNote, inputRef, today, busy, doneKey, notHereKey, onDone, onNotHere }: NowSeeingProps) {
  const { t } = useTranslation();
  const past = usePastVisits(row.patient.id, today);
  const meta = [
    ageGender(t, row.patient.gender, ageOf(row.patient)),
    `${t("patients.idShort")} ${formatPatientId(row.patient.patient_code)}`,
    past.data ? t("myQueue.pastVisits", { count: past.data }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <View className="gap-3 rounded-xl bg-tint p-3.5 shadow-card">
      <View className="flex-row items-start gap-3.5">
        <TokenStub value={row.token} now notchClassName="bg-tint" />
        <View className="flex-1 gap-0.5">
          <Text variant="caption" className="text-muted-foreground">
            {t("token.nowServing")}
          </Text>
          <Text variant="row-title" numberOfLines={2}>
            {row.patient.full_name}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {meta}
          </Text>
        </View>
      </View>
      {row.visit_reason ? (
        <View className="flex-row items-start gap-2">
          <Icon as={Stethoscope} size="sm" className="mt-0.5 text-strong" />
          <Text variant="body" className="flex-1">
            <Text variant="caption" className="text-muted-foreground">
              {t("myQueue.visitReason")}{" "}
            </Text>
            {row.visit_reason}
          </Text>
        </View>
      ) : null}
      <Textarea variant="note">
        <TextareaInput
          ref={inputRef}
          value={note}
          onChangeText={onNote}
          maxLength={4000}
          placeholder={t("myQueue.notePlaceholder")}
          accessibilityLabel={t("myQueue.note")}
        />
      </Textarea>
      <View className="flex-row gap-2">
        <Button variant="tonal" size="card" className="flex-1" isDisabled={busy !== null} onPress={onDone}>
          {busy === doneKey ? <ButtonSpinner /> : <ButtonIcon as={CircleCheck} />}
          <ButtonText numberOfLines={1}>{t("myQueue.done")}</ButtonText>
        </Button>
        <Button variant="tonal" size="card" className="flex-1" isDisabled={busy !== null} onPress={onNotHere}>
          {busy === notHereKey ? <ButtonSpinner /> : <ButtonIcon as={UserX} />}
          <ButtonText numberOfLines={1}>{t("myQueue.notHere")}</ButtonText>
        </Button>
      </View>
    </View>
  );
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
