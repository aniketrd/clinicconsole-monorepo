import { useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { bookingsKey, todayBoardKey } from "@/lib/data-keys";
import { sessionPart } from "@/components/booking/booking-format";
import { hhmm, timeRange } from "@/components/doctor/doctor-format";
import { ArrowLeft, CircleAlert, CircleStop, TriangleAlert } from "@/components/icons";
import { QueueEntry } from "@/components/queue/queue-entry";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { OptionCard } from "@/components/ui/option-card";
import { ActionTile, SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalTime } from "@/hooks/use-doctor";
import { byCallOrder, endSession, nextSessionToday, summarise, useTodayBoard, type BoardRow } from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";

type EndSessionProps = {
  sessionId: string;
  // Where to go once it has ended: the stack's home (Today, Schedule or Staff).
  doneHref: string;
};

const noop = () => {};

// 18 End Session, for doctors and staff (plan 19): the counts, who is still waiting,
// and what happens to them: moved to the doctor's next session today (they go first,
// already checked in) or marked not seen. The patient with the doctor is marked done
// and those who never arrived become no-shows (session_end).
export function EndSession({ sessionId, doneHref }: EndSessionProps) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const board = useTodayBoard(member?.hospital_id);
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // undefined = not touched: the suggestion (move when possible).
  const [choice, setChoice] = useState<"move" | "not_seen" | undefined>(undefined);

  const session = board.data?.find((item) => item.id === sessionId);
  if (board.isLoading) {
    return (
      <InnerScreen title={t("endSession.title")}>
        <Skeleton className="h-[220px] rounded-3xl" />
      </InnerScreen>
    );
  }
  if (!session) {
    return (
      <StatusScreen
        title={t("endSession.title")}
        body={t("board.notFound")}
        actionLabel={t("board.backToToday")}
        onAction={() => router.dismissTo(doneHref as Href)}
      />
    );
  }

  const summary = summarise(session);
  const rows = session.appointments ?? [];
  const waitingRows: BoardRow[] = [
    ...rows.filter((row) => row.status === "checked_in").sort(byCallOrder),
    ...rows.filter((row) => row.status === "skipped").sort((a, b) => a.token - b.token),
  ];
  const waiting = waitingRows.length;
  const open = summary.status === "live" || summary.status === "paused";
  const now = board.timeZone ? hospitalTime(board.timeZone) : "00:00";
  const target = nextSessionToday(board.data ?? [], session, now);
  const action = choice ?? (target ? "move" : "not_seen");
  const moveTo = waiting && action === "move" && target ? target.id : null;

  const end = async () => {
    setBusy(true);
    setError(null);
    try {
      await endSession(sessionId, moveTo);
      await queryClient.invalidateQueries({ queryKey: todayBoardKey(member?.hospital_id) });
      await queryClient.invalidateQueries({ queryKey: bookingsKey(member?.hospital_id) });
      router.dismissTo(doneHref as Href);
    } catch (caught) {
      setError(errorMessage(caught, t));
      void board.refetch();
    } finally {
      setBusy(false);
    }
  };

  const part = (value: Parameters<typeof sessionPart>[0]) => t(`parts.${sessionPart(value)}`);
  const captions = [
    summary.nowServing ? t("endSession.withDoctor", { name: summary.nowServing.patient.full_name }) : null,
    summary.notArrived ? t("endSession.noShows", { count: summary.notArrived }) : null,
  ].filter(Boolean);

  return (
    <InnerScreen
      title={t("endSession.title")}
      primary={
        <Button variant="destructive" size="dock" onPress={end} isDisabled={busy || !open}>
          {busy ? <ButtonSpinner /> : <ButtonIcon as={CircleStop} />}
          <ButtonText>{t("endSession.title")}</ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()}>
          <ButtonIcon as={ArrowLeft} />
          <ButtonText>{t("endSession.keepOpen")}</ButtonText>
        </Button>
      }
    >
      {waiting > 0 ? (
        <Notice variant="warning">
          <NoticeIcon as={TriangleAlert} />
          <NoticeBody>
            <NoticeTitle>{t("endSession.stillWaiting", { count: waiting })}</NoticeTitle>
            <Text variant="body" className="text-butter-foreground">
              {t("endSession.chooseFirst")}
            </Text>
          </NoticeBody>
        </Notice>
      ) : null}

      <View className="gap-2">
        <SectionHeading section="session" title={t("endSession.session")} />
        <Card className="gap-3.5 p-4">
          <View className="flex-row items-start gap-3">
            <SpecialtyTile specialty={session.doctor.specialty_code ?? ""} />
            <View className="flex-1 gap-0.5">
              <Text variant="row-title">
                {t("endSession.sessionTitle", { part: part(session), doctor: session.doctor.full_name })}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {[
                  timeRange(session.start_time, session.end_time),
                  session.doctor.chamber ? t("doctor.chamber", { chamber: session.doctor.chamber }) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
          <View className="flex-row gap-2">
            <Tile value={summary.done} label={t("session.done")} tone="mint" />
            <Tile value={waiting} label={t("session.waiting")} tone="butter" />
            <Tile value={summary.notArrived} label={t("endSession.notArrived")} tone="neutral" />
          </View>
          {captions.map((line) => (
            <Text key={line} variant="caption" className="text-muted-foreground">
              {line}
            </Text>
          ))}
        </Card>
      </View>

      {waiting > 0 ? (
        <>
          <View className="gap-2">
            <SectionHeading section="waitingPatients" title={t("endSession.waitingPatients")} />
            {waitingRows.map((row) => (
              <QueueEntry key={row.id} row={row} readOnly busy={null} onOpen={noop} onCheckIn={noop} />
            ))}
          </View>

          <View className="gap-2" accessibilityRole="radiogroup">
            <SectionHeading section="movePatients" title={t("endSession.moveWaiting")} />
            {target ? (
              <OptionCard
                title={t("endSession.moveTo", { part: part(target) })}
                selected={action === "move"}
                onPress={() => setChoice("move")}
                leading={<ActionTile action="move" />}
              >
                <Text variant="caption" className="text-muted-foreground">
                  <Text variant="caption" className="text-mint-foreground">
                    {t("endSession.suggested")}
                  </Text>
                  {` · ${t("endSession.moveCaption", { time: hhmm(target.start_time) })}`}
                </Text>
              </OptionCard>
            ) : null}
            <OptionCard
              title={t("endSession.markNotSeen")}
              caption={t("endSession.notSeenCaption")}
              selected={action === "not_seen"}
              onPress={() => setChoice("not_seen")}
              leading={<ActionTile action="notSeen" />}
            />
          </View>
        </>
      ) : null}

      {error ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{error}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}

const TILE_TONES = {
  mint: ["bg-mint", "text-mint-foreground", "bg-mint-foreground"],
  butter: ["bg-butter", "text-butter-foreground", "bg-butter-foreground"],
  neutral: ["bg-neutral", "text-neutral-foreground", "bg-neutral-foreground"],
} as const;

function Tile({ value, label, tone }: { value: number; label: string; tone: keyof typeof TILE_TONES }) {
  const [fill, ink, dot] = TILE_TONES[tone];
  return (
    <View className={`flex-1 gap-0.5 rounded-lg px-3 py-2.5 ${fill}`}>
      <Text variant="section" className={ink}>
        {value}
      </Text>
      <View className="flex-row items-center gap-1.5">
        <View className={`h-[7px] w-[7px] rounded-full ${dot}`} />
        <Text variant="caption" numberOfLines={1} className={ink}>
          {label}
        </Text>
      </View>
    </View>
  );
}
