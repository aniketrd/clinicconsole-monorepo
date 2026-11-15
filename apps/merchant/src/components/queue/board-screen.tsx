import { FlashList, useMappingHelper, type ListRenderItemInfo } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { sessionPart } from "@/components/booking/booking-format";
import { timeRange } from "@/components/doctor/doctor-format";
import {
  ArrowRight,
  ChevronDown,
  CircleStop,
  CircleX,
  ClipboardCheck,
  Megaphone,
  Pause,
  Play,
  Search,
  UserPlus,
} from "@/components/icons";
import { matchesPatientQuery, parsePatientQuery } from "@/components/patient/patient-format";
import { BoardCard } from "@/components/queue/board-card";
import { NowServing } from "@/components/queue/now-serving";
import { NowSeeing, type NoteInput } from "@/components/queue/now-seeing";
import { QueueEntry } from "@/components/queue/queue-entry";
import { useQueueAction } from "@/components/queue/use-queue-action";
import { StatusScreen } from "@/components/system/status-screen";
import { AppHeader } from "@/components/ui/app-header";
import { Badge, BadgeText } from "@/components/ui/badge";
import { BottomDock } from "@/components/ui/bottom-dock";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { SessionSummary } from "@/components/ui/session-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { checkIn, clearPriority, undoCheckIn } from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useSoundAlikeIds } from "@/hooks/use-patients";
import { hospitalTime } from "@/hooks/use-doctor";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useTokenColors } from "@/hooks/use-token-colors";
import {
  boardStatus,
  callNext,
  markNotHere,
  pauseSession,
  resumeSession,
  returnToQueue,
  sortSessions,
  startSession,
  summarise,
  useMinuteTick,
  useBoardSession,
  useTodayBoard,
  type BoardRow,
  type BoardSession,
} from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";
import { useNoteDraft } from "@/stores/note-draft";
import { PartTag } from "@/components/ui/person-icon";

type Item =
  | { type: "summary" }
  | { type: "now" }
  | { type: "search" }
  | { type: "heading" }
  | { type: "row"; row: BoardRow }
  | { type: "empty" }
  // Live only (plan 24): finished visits, folded under Next in line.
  | { type: "doneHeader"; count: number }
  | { type: "doneRow"; row: BoardRow };

// Finished while the session runs: listed under "Done today", latest first.
const FINISHED = ["completed", "no_show", "not_seen", "cancelled"];

// Index of the search item: it sticks under the header once it reaches the top (07b).
const SEARCH_INDEX = 2;

type SearchInput = ComponentRef<typeof InputField>;
// InputField forwards React Native's TextInput.
const focusInput = (input: SearchInput | null) => (input as unknown as { focus?: () => void } | null)?.focus?.();

// Where the board's links go in the stack it's in (plan 21): Today, Schedule (the doctor)
// or Staff → doctor. Doctors have no Today tab, so each stack has its own routes.
export type BoardPaths = {
  board: (sessionId: string) => string;
  end: (sessionId: string) => string;
  walkIn: (sessionId: string) => string;
  bookingRoot: string;
  // Back with nothing to go back to.
  home: string;
};

// Schedule and Staff → doctor (plan 21): the board and everything it opens live under
// `${base}`, e.g. /schedule/board/[session], /schedule/board/booking/[appointment].
export const stackBoardPaths = (base: string, home: string): BoardPaths => ({
  board: (id) => `${base}/${id}`,
  end: (id) => `${base}/${id}/end`,
  walkIn: (id) => `${base}/walk-in?session=${id}`,
  bookingRoot: `${base}/booking`,
  home,
});

export const TODAY_BOARD_PATHS: BoardPaths = {
  board: (id) => `/today/session/${id}`,
  end: (id) => `/today/session/${id}/end`,
  walkIn: (id) => `/today/walk-in?session=${id}`,
  bookingRoot: "/today/booking",
  home: "/today",
};

// 07 Session Board for any session (plans 18, 21). Live today: Now serving, the sticky
// search (07b), next in line and the dock. A later day (07e) or an ended or past session
// (07d): read-only, every booking by token with its status; rows open Booking detail.
type BoardScreenProps = {
  sessionId: string;
  find: boolean;
  paths: BoardPaths;
  // The doctor's My Queue (08, plan 21) is this board seen by the doctor: the part card,
  // Now seeing with the note, Done and Not Here. Everything else is shared.
  viewer?: "staff" | "doctor";
  // A fixed header in place of the inner header (My Queue's tab header).
  top?: React.ReactNode;
};

export function BoardScreen({ sessionId, find, paths, viewer = "staff", top }: BoardScreenProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const board = useTodayBoard(member?.hospital_id);
  const single = useBoardSession(member?.hospital_id, sessionId);
  const openSlip = useCallback((row: BoardRow) => router.push(`${paths.bookingRoot}/${row.id}` as Href), [paths.bookingRoot]);
  const { busy, run } = useQueueAction();
  const now = useMinuteTick();
  const pull = usePullRefresh(() => Promise.all([board.refetch(), single.refetch()]));
  const [strong] = useTokenColors(["--color-strong"]);
  const { height } = useWindowDimensions();
  const [text, setText] = useState("");
  const [othersOpen, setOthersOpen] = useState(false);
  const doctorView = viewer === "doctor";
  // The doctor's note belongs to one visit: typed text for another appointment is dropped.
  const noteInput = useRef<NoteInput>(null);

  // FlashList draws the stuck search as a copy over the list, so focus goes to
  // whichever copy is showing.
  const cellInput = useRef<SearchInput>(null);
  const stickyInput = useRef<SearchInput>(null);
  const stuck = useRef(false);
  const focusSearch = useCallback(() => {
    focusInput((stuck.current ? stickyInput : cellInput).current);
  }, []);

  const sessions = useMemo(() => sortSessions(board.data ?? []), [board.data]);
  const session = single.data ?? sessions.find((item) => item.id === sessionId);
  const summary = session ? summarise(session) : null;
  const status = summary?.status;
  const timeZone = board.timeZone ?? "Asia/Kolkata";
  // Live only on the day, while the session can still run; a later day is upcoming
  // (07e); ended, cancelled, past, or passed without starting is history (07d).
  const mode: "live" | "upcoming" | "history" = !session || !board.day
    ? "history"
    : session.session_date > board.day
      ? "upcoming"
      : session.session_date < board.day ||
          status === "ended" ||
          session.status === "cancelled" ||
          (status === "upcoming" && session.end_time.slice(0, 5) <= hospitalTime(timeZone, now))
        ? "history"
        : "live";
  const live = mode === "live";
  const ended = !live;
  const query = parsePatientQuery(text);
  const current = summary?.nowServing ?? null;
  // The doctor's note draft, shared with the Checkout sheet (plan 23).
  const noteText = useNoteDraft((state) => (current ? (state.drafts[current.id] ?? "") : ""));
  const setDraft = useNoteDraft((state) => state.setDraft);
  // Every finish is Checkout (plan 23): the sheet, in call next mode from Call Next.
  const checkout = useCallback(
    (id: string, next: boolean) => router.push(`${paths.bookingRoot}/${id}/checkout${next ? "?next=1" : ""}` as Href),
    [paths.bookingRoot],
  );
  const soundAlike = useSoundAlikeIds(member?.hospital_id, query);

  // Opened from Check In (06): focus the search once the board has drawn.
  const found = Boolean(session);
  useEffect(() => {
    if (!find || !found) return;
    const id = setTimeout(() => focusInput(cellInput.current), 350);
    return () => clearTimeout(id);
  }, [find, found]);

  const rows = useMemo(() => {
    if (!session || !summary) return [];
    const list = live ? summary.nextInLine : [...(session.appointments ?? [])].sort((a, b) => a.token - b.token);
    return list.filter((row) => matchesPatientQuery(query, row.patient) || soundAlike.has(row.patient.id));
  }, [session, summary, live, query, soundAlike]);

  // "Done today" (plan 24): who has been seen so far, folded by default.
  const [doneOpen, setDoneOpen] = useState(false);
  const finished = useMemo(() => {
    if (!session || !live) return [];
    const at = (row: BoardRow) => row.completed_at ?? row.called_at ?? row.checked_in_at ?? "";
    return (session.appointments ?? [])
      .filter((row) => FINISHED.includes(row.status))
      .filter((row) => matchesPatientQuery(query, row.patient) || soundAlike.has(row.patient.id))
      .sort((a, b) => at(b).localeCompare(at(a)) || b.token - a.token);
  }, [session, live, query, soundAlike]);

  const items: Item[] = useMemo(
    () => [
      { type: "summary" },
      ...(live ? [{ type: "now" as const }, { type: "search" as const }] : []),
      { type: "heading" },
      ...(rows.length ? rows.map((row) => ({ type: "row" as const, row })) : [{ type: "empty" as const }]),
      ...(finished.length ? [{ type: "doneHeader" as const, count: finished.length }] : []),
      ...(doneOpen ? finished.map((row) => ({ type: "doneRow" as const, row })) : []),
    ],
    [rows, live, finished, doneOpen],
  );

  const others = sessions.filter((item) => item.id !== sessionId);
  const key = (action: string) => `${action}:${sessionId}`;
  const isBusy = (action: string) => busy === key(action);
  const next = summary?.callOrder[0];

  // "10:45–11:02" for a finished visit, "checked in 10:20" for one never seen (07d).
  const visitTimes = useCallback(
    (row: BoardRow) => {
    const at = (iso: string | null) => (iso ? hospitalTime(timeZone, new Date(iso)) : null);
    if (row.status === "completed" && row.called_at) return `${at(row.called_at)}–${at(row.completed_at ?? null) ?? ""}`;
    if (row.status === "not_seen" && row.checked_in_at) return t("board.checkedInAt", { time: at(row.checked_in_at) });
    return undefined;
    },
    [timeZone, t],
  );

  const renderItem = useCallback(
    ({ item, target }: ListRenderItemInfo<Item>) => {
      if (!session || !summary) return null;
      switch (item.type) {
        case "summary":
          return (
            <View className="pb-4">
              {doctorView ? (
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
                    <Badge variant={STATUS_BADGE[summary.status]} dot>
                      <BadgeText>{t(`enums.session_status.${session.status}`)}</BadgeText>
                    </Badge>
                  }
                  done={summary.done}
                  waiting={summary.waiting}
                  booked={summary.booked}
                  limit={summary.limit}
                  labels={{ done: t("session.done"), waiting: t("session.waiting"), booked: t("session.booked") }}
                />
              ) : (
              <BoardCard session={session} summary={summary} day={board.day}>
                {live ? (
                <PressableScale
                  accessibilityRole="button"
                  accessibilityState={{ expanded: othersOpen }}
                  onPress={() => setOthersOpen((open) => !open)}
                  className="min-h-10 flex-row items-center justify-between"
                >
                  <Text variant="label" className="text-strong">
                    {t("board.otherSessions")}
                  </Text>
                  <Icon as={ChevronDown} size="md" className={`text-strong ${othersOpen ? "rotate-180" : ""}`} />
                </PressableScale>
                ) : null}
                {live && othersOpen ? <OtherSessions others={others} board={paths.board} /> : null}
              </BoardCard>
              )}
            </View>
          );
        case "now":
          return (
            <View className="pb-4">
              {doctorView && current && summary.status === "live" ? (
                <NowSeeing
                  row={current}
                  note={noteText}
                  onNote={(value) => setDraft(current.id, value)}
                  inputRef={noteInput}
                  today={board.day}
                  busy={busy}
                  doneKey={`done:${session.id}`}
                  notHereKey={`not-here:${session.id}`}
                  onDone={() => checkout(current.id, false)}
                  onNotHere={() => run(`not-here:${session.id}`, () => markNotHere(current.id))}
                />
              ) : (
              <NowServing
                status={summary.status}
                row={summary.nowServing}
                waiting={summary.waiting}
                startTime={session.start_time}
                pausedAt={session.paused_at}
                endedAt={session.ended_at}
                timeZone={timeZone}
                now={now}
                checkingOut={busy === `checkout:${session.id}`}
                // The Checkout sheet is the confirmation (plans 20, 23).
                onCheckout={summary.nowServing && !doctorView ? () => checkout(summary.nowServing!.id, false) : undefined}
              />
              )}
            </View>
          );
        case "search":
          return (
            <View
              className={`-mx-4 bg-background px-4 py-2 ${target === "StickyHeader" ? "border-b border-border" : ""}`}
            >
              <Input>
                <InputIcon as={Search} />
                <InputField
                  ref={target === "StickyHeader" ? stickyInput : cellInput}
                  value={text}
                  onChangeText={setText}
                  placeholder={t("board.search")}
                  accessibilityLabel={t("board.search")}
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
          );
        case "heading":
          return (
            <View className="flex-row items-center justify-between pb-2 pt-2">
              <Text variant="label">
                {mode === "history" ? t("board.visits") : mode === "upcoming" ? t("board.bookings") : t("session.nextInLine")}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {live ? t("board.inOrder") : t("board.byToken")}
              </Text>
            </View>
          );
        case "row":
          return (
            <View className="pb-2">
              <QueueEntry
                row={item.row}
                ended={ended}
                detail={mode === "history" ? visitTimes(item.row) : undefined}
                busy={busy}
                onOpen={openSlip}
                onCheckIn={(row) => run(`check-in:${row.id}`, () => checkIn(row.id), t("booking.checkedIn"))}
                onReturn={(row) => run(`return:${row.id}`, () => returnToQueue(row.id), t("board.returned"))}
                bookingRoot={paths.bookingRoot}
                menuActions={{
                  onUndoCheckIn: (row) => run(`undo:${row.id}`, () => undoCheckIn(row.id), t("detail.checkInUndone")),
                  onUndoPriority: (row) => run(`unpriority:${row.id}`, () => clearPriority(row.id), t("detail.priorityRemoved")),
                }}
              />
            </View>
          );
        case "empty":
          return (
            <Text variant="body" className="py-6 text-center text-muted-foreground">
              {text.trim() ? t("patients.noMatch") : live ? t("board.noOneWaiting") : t("board.noBookings")}
            </Text>
          );
        case "doneHeader":
          return (
            // The same heading as Next in line: label left, detail right; the row toggles.
            <PressableScale
              accessibilityRole="button"
              accessibilityState={{ expanded: doneOpen }}
              onPress={() => setDoneOpen((open) => !open)}
              hitSlop={HIT_SLOP}
              className="flex-row items-center justify-between pb-2 pt-4"
            >
              <Text variant="label">{t("board.doneToday")}</Text>
              <View className="flex-row items-center gap-1.5">
                <Text variant="caption" className="text-muted-foreground">
                  {t("board.doneCount", { count: item.count })}
                </Text>
                <Icon as={ChevronDown} size="sm" className={doneOpen ? "rotate-180 text-strong" : "text-muted-foreground"} />
              </View>
            </PressableScale>
          );
        case "doneRow":
          return (
            <View className="pb-2">
              <QueueEntry
                row={item.row}
                ended
                detail={visitTimes(item.row)}
                busy={busy}
                onOpen={openSlip}
                onCheckIn={openSlip}
              />
            </View>
          );
      }
    },
    [session, summary, others, othersOpen, timeZone, now, busy, run, text, ended, live, mode, board.day, paths, openSlip, visitTimes, doctorView, current, noteText, checkout, setDraft, doneOpen, t],
  );

  const title = live ? t("board.title") : t("board.titleAny");
  if (single.isLoading && !session) {
    return (
      <Screen title={title} home={paths.home} top={top}>
        <View className="gap-4 px-4 pt-3">
          <Skeleton className="h-[260px] rounded-3xl" />
          <Skeleton className="h-[88px] rounded-xl" />
          <Skeleton className="h-[76px] rounded-xl" />
        </View>
      </Screen>
    );
  }
  if (single.isError && !session) {
    return (
      <StatusScreen
        title={t("common.somethingWrong")}
        body={errorMessage(single.error, t)}
        actionLabel={t("common.retry")}
        onAction={() => void single.refetch()}
      />
    );
  }
  if (!session || !summary) {
    return (
      <StatusScreen
        title={title}
        body={t("board.notFound")}
        actionLabel={t("common.back")}
        onAction={() => (router.canGoBack() ? router.back() : router.replace(paths.home as Href))}
      />
    );
  }

  const dock = !live ? null : (
    <BottomDock
      primary={
        status === "paused" ? (
          <Button
            variant="primary"
            size="dock"
            isDisabled={isBusy("resume")}
            onPress={() => run(key("resume"), () => resumeSession(sessionId))}
          >
            {isBusy("resume") ? <ButtonSpinner /> : <ButtonIcon as={Play} />}
            <ButtonText>{t("board.resume")}</ButtonText>
          </Button>
        ) : status === "upcoming" ? (
          <Button
            variant="primary"
            size="dock"
            isDisabled={isBusy("start")}
            onPress={() => run(key("start"), () => startSession(sessionId))}
          >
            {isBusy("start") ? <ButtonSpinner /> : <ButtonIcon as={Play} />}
            <ButtonText>{t("today.startSession")}</ButtonText>
          </Button>
        ) : (
          <Button
            variant="primary"
            size="dock"
            className="min-h-14 justify-between"
            isDisabled={!next || isBusy("call-next")}
            onPress={() =>
              summary.nowServing ? checkout(summary.nowServing.id, true) : run(key("call-next"), () => callNext(sessionId))
            }
            accessibilityLabel={
              next ? `${t("today.callNext")}, ${t("board.callNextWho", { token: next.token, name: next.patient.full_name })}` : t("today.callNext")
            }
          >
            <View className="flex-1 flex-row items-center gap-2.5">
              {isBusy("call-next") ? <ButtonSpinner /> : <ButtonIcon as={Megaphone} />}
              <View className="flex-1">
                <ButtonText className="text-left">{t("today.callNext")}</ButtonText>
                <Text variant="caption" numberOfLines={1} className="text-primary-foreground">
                  {next ? t("board.callNextWho", { token: next.token, name: next.patient.full_name }) : t("board.nobodyCheckedIn")}
                </Text>
              </View>
            </View>
            <ButtonIcon as={ArrowRight} />
          </Button>
        )
      }
      secondary={
        <>
          <Button
            variant="tonal"
            size="tile"
            className="flex-1"
            onPress={() => router.push(paths.walkIn(sessionId) as Href)}
          >
            <ButtonIcon as={UserPlus} />
            <ButtonText numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {t("today.walkIn")}
            </ButtonText>
          </Button>
          <Button variant="tonal" size="tile" className="flex-1" onPress={focusSearch}>
            <ButtonIcon as={ClipboardCheck} />
            <ButtonText numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {t("today.checkIn")}
            </ButtonText>
          </Button>
          {/* The row never changes shape (live, paused, before start): a button that
              can't act now is greyed in place, never removed. Paused reads "Paused". */}
          <Button
            variant="tonal"
            size="tile"
            className="flex-1"
            isDisabled={status !== "live" || isBusy("pause")}
            onPress={() => run(key("pause"), () => pauseSession(sessionId))}
          >
            {isBusy("pause") ? <ButtonSpinner /> : <ButtonIcon as={Pause} />}
            <ButtonText numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {status === "paused" ? t("board.paused") : t("board.pause")}
            </ButtonText>
          </Button>
          <Button
            variant="destructive"
            size="tile"
            className="flex-1"
            isDisabled={status !== "live" && status !== "paused"}
            onPress={() => router.push(paths.end(sessionId) as Href)}
          >
            <ButtonIcon as={CircleStop} />
            <ButtonText numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {t("board.endSession")}
            </ButtonText>
          </Button>
        </>
      }
    />
  );

  return (
    <Screen title={title} home={paths.home} top={top}>
      <FlashList
        data={items}
        keyExtractor={(item) => (item.type === "row" ? item.row.id : item.type === "doneRow" ? `done-${item.row.id}` : item.type)}
        getItemType={(item) => item.type}
        renderItem={renderItem}
        extraData={`${i18n.language}|${now.getTime()}|${busy}|${text}|${othersOpen}|${mode}|${doneOpen}`}
        stickyHeaderIndices={live ? [SEARCH_INDEX] : []}
        onChangeStickyIndex={(current) => {
          stuck.current = current === SEARCH_INDEX;
        }}
        // While searching, room below the rows keeps a stuck search from snapping back
        // down as the list shrinks.
        ListFooterComponent={text ? <View style={{ height }} /> : null}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        maintainVisibleContentPosition={{ disabled: true }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: live ? 196 : 24 }}
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={strong} />}
      />
      {dock}
    </Screen>
  );
}

function Screen({ title, home, top, children }: { title: string; home: string; top?: React.ReactNode; children: React.ReactNode }) {
  const { member } = useCurrentMember();
  if (top) {
    return (
      <View className="flex-1 bg-background">
        {top}
        {children}
      </View>
    );
  }
  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="inner"
        hospitalName={member?.hospital_name}
        title={title}
        onBack={() => (router.canGoBack() ? router.back() : router.replace(home as Href))}
        userName={member?.hospital_name}
      />
      {children}
    </View>
  );
}

const STATUS_BADGE = { live: "mint", paused: "butter", upcoming: "neutral", ended: "neutral" } as const;

// "Other sessions today" (07): a tap opens that session's board in place.
function OtherSessions({ others, board }: { others: BoardSession[]; board: (id: string) => string }) {
  const { t } = useTranslation();
  const { getMappingKey } = useMappingHelper();
  return (
    <Animated.View entering={FadeIn.duration(200)} className="gap-1">
      {others.length ? (
        others.map((other, index) => (
          <PressableScale
            key={getMappingKey(other.id, index)}
            accessibilityRole="button"
            onPress={() => router.replace(board(other.id) as Href)}
            className="min-h-11 flex-row items-center gap-3"
          >
            <View className="flex-1">
              <Text variant="label" numberOfLines={1}>
                {other.doctor.full_name}
              </Text>
              <View className="flex-row items-center gap-1.5">
                <PartTag part={sessionPart(other)} label={t(`parts.${sessionPart(other)}`)} size="sm" />
                <Text variant="caption" className="text-muted-foreground">
                  {timeRange(other.start_time, other.end_time)}
                </Text>
              </View>
            </View>
            <Badge variant={STATUS_BADGE[boardStatus(other)]} dot>
              <BadgeText>{t(`enums.session_status.${other.status}`)}</BadgeText>
            </Badge>
          </PressableScale>
        ))
      ) : (
        <Text variant="caption" className="text-muted-foreground">
          {t("board.noOtherSessions")}
        </Text>
      )}
    </Animated.View>
  );
}
