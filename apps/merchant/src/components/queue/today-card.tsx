import { useMappingHelper } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { checkIn, clearPriority, undoCheckIn } from "@/hooks/use-booking";
import { ClipboardCheck, LayoutGrid, Pause, Play, UserPlus } from "@/components/icons";
import { BoardCard } from "@/components/queue/board-card";
import { NowServing } from "@/components/queue/now-serving";
import { QueueEntry } from "@/components/queue/queue-entry";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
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
  // Finishing a visit (Checkout, or Call Next with someone with the doctor) asks first:
  // the screen opens the confirm sheet (08d).
  onConfirm: (session: BoardSession, mode: "callNext" | "checkout") => void;
};

const openSlip = (row: BoardRow) => router.push(`/today/booking/${row.id}` as Href);

// One session on Today (06): the card, Now serving, the next two in line and the
// session's actions. Ended sessions keep their counts and open the board only.
function TodayCardBase({ session, timeZone, now, busy, run, onConfirm }: TodayCardProps) {
  const { t } = useTranslation();
  const { getMappingKey } = useMappingHelper();
  const summary = summarise(session);
  const { status } = summary;
  const ended = status === "ended";
  const key = (action: string) => `${action}:${session.id}`;
  const isBusy = (action: string) => busy === key(action);
  const next = summary.nextInLine.slice(0, 2);
  const canCall = status === "live" || status === "upcoming";
  const board = (find = false) =>
    router.push(`/today/session/${session.id}${find ? "?find=1" : ""}` as Href);

  const toggle =
    status === "live"
      ? { label: t("today.pauseSession"), icon: Pause, action: "pause", call: () => pauseSession(session.id) }
      : status === "paused"
        ? { label: t("today.resumeSession"), icon: Play, action: "resume", call: () => resumeSession(session.id) }
        : status === "upcoming"
          ? { label: t("today.startSession"), icon: Play, action: "start", call: () => startSession(session.id) }
          : null;

  return (
    <BoardCard session={session} summary={summary}>
      <NowServing
        status={status}
        row={summary.nowServing}
        waiting={summary.waiting}
        startTime={session.start_time}
        pausedAt={session.paused_at}
        endedAt={session.ended_at}
        timeZone={timeZone}
        now={now}
        checkingOut={isBusy("checkout")}
        // Staff, owners and admins check out on 17, which is the confirmation (plan 20).
        onCheckout={
          summary.nowServing
            ? () => router.push(`/today/booking/${summary.nowServing!.id}/checkout` as Href)
            : undefined
        }
      />
      {!ended && next.length ? (
        <View className="gap-2">
          <Text variant="label">{t("session.nextInLine")}</Text>
          {next.map((row, index) => (
            <QueueEntry
              key={getMappingKey(row.id, index)}
              row={row}
              callNext={canCall && index === 0 && row.status === "checked_in"}
              busy={busy === key("call-next") ? "call-next" : busy}
              onOpen={openSlip}
              onCheckIn={(item) => run(`check-in:${item.id}`, () => checkIn(item.id), t("booking.checkedIn"))}
              onReturn={(item) => run(`return:${item.id}`, () => returnToQueue(item.id), t("board.returned"))}
              bookingRoot="/today/booking"
              menuActions={{
                onUndoCheckIn: (item) => run(`undo:${item.id}`, () => undoCheckIn(item.id), t("detail.checkInUndone")),
                onUndoPriority: (item) => run(`unpriority:${item.id}`, () => clearPriority(item.id), t("detail.priorityRemoved")),
              }}
              onCallNext={() =>
                summary.nowServing ? onConfirm(session, "callNext") : run(key("call-next"), () => callNext(session.id))
              }
            />
          ))}
        </View>
      ) : null}
      {ended ? (
        <Button variant="tonal" size="card" onPress={() => board()}>
          <ButtonIcon as={LayoutGrid} />
          <ButtonText numberOfLines={1}>{t("today.sessionBoard")}</ButtonText>
        </Button>
      ) : (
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
            <Button variant="tonal" size="card" className="flex-1" onPress={() => board(true)}>
              <ButtonIcon as={ClipboardCheck} />
              <ButtonText numberOfLines={1}>{t("today.checkIn")}</ButtonText>
            </Button>
          </View>
          <View className="flex-row gap-2">
            {toggle ? (
              <Button
                variant="tonal"
                size="card"
                className="flex-1"
                isDisabled={isBusy(toggle.action)}
                onPress={() => run(key(toggle.action), toggle.call)}
              >
                {isBusy(toggle.action) ? <ButtonSpinner /> : <ButtonIcon as={toggle.icon} />}
                <ButtonText numberOfLines={1}>{toggle.label}</ButtonText>
              </Button>
            ) : null}
            <Button variant="tonal" size="card" className="flex-1" onPress={() => board()}>
              <ButtonIcon as={LayoutGrid} />
              <ButtonText numberOfLines={1}>{t("today.sessionBoard")}</ButtonText>
            </Button>
          </View>
        </View>
      )}
    </BoardCard>
  );
}

export const TodayCard = memo(TodayCardBase);
