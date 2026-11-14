import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { sessionPart } from "@/components/booking/booking-format";
import { timeRange } from "@/components/doctor/doctor-format";
import { ArrowLeft, Check, CircleAlert, CircleStop, TimerOff, TriangleAlert, UserX, type LucideIcon } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { endSession, summarise, useTodayBoard } from "@/hooks/use-today";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/error-message";

// 18b End Session (interim, until 18): what happens to everyone still in the session,
// then End Session. session_end('not_seen'): with the doctor → done, checked in or not
// here → not seen, never arrived → no-show. Moving them to another session comes with 18.
export function EndSession({ sessionId }: { sessionId: string }) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const board = useTodayBoard(member?.hospital_id);
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        onAction={() => router.dismissTo("/today" as Href)}
      />
    );
  }

  const summary = summarise(session);
  const rows = session.appointments ?? [];
  const waiting = rows.filter((row) => row.status === "checked_in" || row.status === "skipped").length;
  const withDoctor = summary.nowServing;
  const open = summary.status === "live" || summary.status === "paused";

  const end = async () => {
    setBusy(true);
    setError(null);
    try {
      await endSession(sessionId);
      await queryClient.invalidateQueries({ queryKey: ["today-board"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      router.dismissTo("/today" as Href);
    } catch (caught) {
      setError(errorMessage(caught, t));
      void board.refetch();
    } finally {
      setBusy(false);
    }
  };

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
              {t("endSession.cantUndo")}
            </Text>
          </NoticeBody>
        </Notice>
      ) : null}

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("endSession.session")}
        </Text>
        <Card className="gap-3.5 p-4">
          <View className="flex-row items-start gap-3">
            <SpecialtyTile specialty={session.doctor.specialty_code ?? ""} />
            <View className="flex-1 gap-0.5">
              <Text variant="row-title">
                {t("endSession.sessionTitle", {
                  part: t(`parts.${sessionPart(session)}`),
                  doctor: session.doctor.full_name,
                })}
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
        </Card>
      </View>

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("endSession.whenEnds")}
        </Text>
        <Card className="gap-0 px-4 py-1.5">
          {[
            withDoctor
              ? { icon: Check, tone: "mint" as const, label: t("enums.appointment_status.completed"), text: t("endSession.withDoctor", { name: withDoctor.patient.full_name }) }
              : null,
            waiting
              ? { icon: TimerOff, tone: "neutral" as const, label: t("enums.appointment_status.not_seen"), text: t("endSession.waiting", { count: waiting }) }
              : null,
            summary.notArrived
              ? { icon: UserX, tone: "neutral" as const, label: t("enums.appointment_status.no_show"), text: t("endSession.neverArrived", { count: summary.notArrived }) }
              : null,
          ]
            .filter((line): line is Line => line !== null)
            .map((line, index, lines) => (
              <OutcomeRow key={line.label} line={line} last={index === lines.length - 1} />
            ))}
          {!withDoctor && !waiting && !summary.notArrived ? (
            <Text variant="body" className="py-3 text-muted-foreground">
              {t("endSession.nothingLeft")}
            </Text>
          ) : null}
        </Card>
      </View>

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

type Line = { icon: LucideIcon; tone: "mint" | "neutral"; label: string; text: string };

function OutcomeRow({ line, last }: { line: Line; last: boolean }) {
  return (
    <View className={`min-h-[52px] flex-row items-center gap-3 py-2 ${last ? "" : "border-b border-border"}`}>
      <Badge variant={line.tone}>
        <BadgeIcon as={line.icon} />
        <BadgeText>{line.label}</BadgeText>
      </Badge>
      <Text variant="body" className="flex-1">
        {line.text}
      </Text>
    </View>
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
