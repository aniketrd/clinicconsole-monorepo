import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { specialtyName, weekdayNames } from "@/components/doctor/doctor-format";
import { CalendarClock, Check, CircleAlert, Clock, Info, Trash, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DateTimePicker,
  DateTimePickerIcon,
  DateTimePickerInput,
  DateTimePickerTrigger,
} from "@/components/ui/date-time-picker";
import { DayChips } from "@/components/ui/day-chips";
import { FieldError } from "@/components/ui/field-error";
import { Icon } from "@/components/ui/icon";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import { RoleTile } from "@/components/ui/person-icon";
import { Stepper } from "@/components/ui/stepper";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import {
  PART_DEFAULTS,
  hospitalDay,
  useDoctor,
  useDoctorBlocks,
  useDoctorSessions,
  useHospitalSchedule,
  useRefreshDoctor,
  type Block,
  type Part,
} from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";
import { callRpc } from "@/lib/rpc";

// A token limit starts here when it is switched on (no design value; plan 10 notes).
const DEFAULT_LIMIT = 30;

// "09:00" or "09:00:00" ↔ minutes since midnight ↔ a Date for the picker.
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toDate = (minutes: number) => new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
const fromDate = (date: Date) => date.getHours() * 60 + date.getMinutes();
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

type SessionEditProps = { doctorId: string; part: Part };

// 21 {Part} Session: days, start and end, token limit; Delete Session when the part
// exists; Save / Discard after the content.
export function SessionEdit({ doctorId, part }: SessionEditProps) {
  const { t } = useTranslation();
  const doctor = useDoctor(doctorId);
  const blocks = useDoctorBlocks(doctorId);
  const title = t("block.title", { part: t(`parts.${part}`) });

  if (!doctor.data || !blocks.data) {
    const error = doctor.error ?? blocks.error;
    return (
      <InnerScreen title={title}>
        {error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => Promise.all([doctor.refetch(), blocks.refetch()])}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }
  return (
    <SessionForm
      title={title}
      part={part}
      doctor={doctor.data}
      block={blocks.data.find((block) => block.name === part)}
    />
  );
}

type Doctor = NonNullable<ReturnType<typeof useDoctor>["data"]>;
type Busy = "save" | "delete" | null;

function SessionForm({ title, part, doctor, block }: { title: string; part: Part; doctor: Doctor; block?: Block }) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const from = hospital.data ? hospitalDay(hospital.data.time_zone) : undefined;
  const to = hospital.data ? hospitalDay(hospital.data.time_zone, hospital.data.booking_window_days) : undefined;
  const sessions = useDoctorSessions(doctor.id, from, to);
  const refresh = useRefreshDoctor(doctor.id);
  const toast = useDoneToast();

  const initial = {
    days: block?.weekdays ?? [1, 2, 3, 4, 5, 6],
    start: toMinutes(block?.start_time ?? PART_DEFAULTS[part].start),
    end: toMinutes(block?.end_time ?? PART_DEFAULTS[part].end),
    limit: block?.token_limit ?? null,
  };
  const [days, setDays] = useState<number[]>(initial.days);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [limit, setLimit] = useState<number | null>(initial.limit);
  const [lastLimit, setLastLimit] = useState(initial.limit ?? DEFAULT_LIMIT);
  const [busy, setBusy] = useState<Busy>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const timesOk = end > start;
  const changed =
    !block ||
    days.join() !== initial.days.join() ||
    start !== initial.start ||
    end !== initial.end ||
    limit !== initial.limit;
  const canSave = changed && days.length > 0 && timesOk && busy === null;

  const length = end - start;
  const hours = Math.floor(length / 60);
  const minutes = length % 60;

  // Future dates of this part that already hold patients keep their times.
  const bookedDates = block
    ? (sessions.data ?? []).filter((s) => s.block_id === block.id && s.status !== "cancelled" && s.booked > 0).length
    : 0;

  const run = async (kind: Exclude<Busy, null>, action: () => Promise<void>) => {
    setBusy(kind);
    setFailure(null);
    try {
      await action();
    } catch (error) {
      setFailure(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run("save", async () => {
      await callRpc("block_save", {
        p_doctor: doctor.id,
        p_weekdays: days,
        p_start_time: toTime(start),
        p_end_time: toTime(end),
        p_name: part,
        p_token_limit: limit ?? undefined,
        p_block: block?.id,
      });
      await refresh();
      toast(t("staff.saved"));
      router.back();
    });

  const remove = () =>
    run("delete", async () => {
      if (!block) return;
      await callRpc("block_archive", { p_block: block.id });
      await refresh();
      toast(t("block.deleted"));
      router.back();
    });

  const caption = [specialtyName(t, doctor), doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <InnerScreen
      title={title}
      primary={
        <Button variant="primary" size="dock" onPress={save} isDisabled={!canSave}>
          {busy === "save" ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{t("staff.save")}</ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()} isDisabled={busy !== null}>
          <ButtonIcon as={X} />
          <ButtonText>{t("staff.discard")}</ButtonText>
        </Button>
      }
    >
      <Card className="flex-row items-center gap-3.5">
        <RoleTile role="doctor" />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title" numberOfLines={2}>
            {doctor.full_name}
          </Text>
          {caption ? (
            <Text variant="caption" className="text-muted-foreground">
              {caption}
            </Text>
          ) : null}
        </View>
      </Card>

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="section" accessibilityRole="header">
            {t("block.days")}
          </Text>
          {days.length > 0 ? (
            <Text variant="caption" className="text-muted-foreground">
              {t("block.dayCount", { count: days.length })}
            </Text>
          ) : null}
        </View>
        <DayChips value={days} onChange={setDays} labels={weekdayNames(t)} disabled={busy !== null} />
        {days.length === 0 && block ? <FieldError message="block.pickDay" /> : null}
      </View>

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="section" accessibilityRole="header">
            {t("block.time")}
          </Text>
          {timesOk ? (
            <Badge variant="neutral">
              <BadgeText>
                {minutes === 0
                  ? t("block.hours", { count: hours })
                  : t("block.hoursMinutes", { h: hours, m: minutes })}
              </BadgeText>
            </Badge>
          ) : null}
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1 gap-2">
            <Text variant="label">{t("block.start")}</Text>
            <DateTimePicker
              mode="time"
              value={toDate(start)}
              onChange={(date) => date && setStart(fromDate(date))}
              format="HH:mm"
              minuteInterval={5}
              sheetTitle={t("block.startTime")}
              is24Hour
              disabled={busy !== null}
            >
              <DateTimePickerTrigger>
                <DateTimePickerIcon as={Clock} />
                <DateTimePickerInput />
              </DateTimePickerTrigger>
            </DateTimePicker>
          </View>
          <View className="flex-1 gap-2">
            <Text variant="label">{t("block.end")}</Text>
            <DateTimePicker
              mode="time"
              value={toDate(end)}
              onChange={(date) => date && setEnd(fromDate(date))}
              format="HH:mm"
              minuteInterval={5}
              sheetTitle={t("block.endTime")}
              is24Hour
              disabled={busy !== null}
            >
              <DateTimePickerTrigger>
                <DateTimePickerIcon as={Clock} />
                <DateTimePickerInput />
              </DateTimePickerTrigger>
            </DateTimePicker>
          </View>
        </View>
        {timesOk ? null : <FieldError message="block.endAfterStart" />}
      </View>

      <Card className="gap-3">
        <SwitchRow
          label={t("block.tokenLimit")}
          helper={t("block.noLimitWhenOff")}
          value={limit !== null}
          onValueChange={(on) => setLimit(on ? lastLimit : null)}
          disabled={busy !== null}
        />
        {limit !== null ? (
          <>
            <View className="min-h-16 flex-row items-center gap-3 rounded-lg bg-tonal py-2 pl-4 pr-2">
              <Text variant="caption" className="flex-1 text-muted-foreground">
                {t("block.tokensPerSession")}
              </Text>
              <Stepper
                value={limit}
                onChange={(value) => {
                  setLimit(value);
                  setLastLimit(value);
                }}
                min={1}
                max={500}
                variant="field"
                decrementLabel={t("block.lessTokens")}
                incrementLabel={t("block.moreTokens")}
              />
            </View>
            <View className="flex-row items-start gap-1.5">
              <Icon as={Info} size="sm" className="mt-px text-muted-foreground" />
              <Text variant="caption" className="flex-1 text-muted-foreground">
                {t("block.fullHint")}
              </Text>
            </View>
          </>
        ) : null}
      </Card>

      {bookedDates > 0 ? (
        <Notice variant="warning">
          <NoticeIcon as={CalendarClock} />
          <NoticeBody>
            <NoticeTitle>{t("block.bookedDates", { count: bookedDates })}</NoticeTitle>
            <NoticeText>{t("block.bookedDatesBody", { count: bookedDates })}</NoticeText>
          </NoticeBody>
        </Notice>
      ) : null}

      {block ? (
        <View className="mt-1 gap-2">
          <Button variant="destructive" size="dock" onPress={remove} isDisabled={busy !== null}>
            {busy === "delete" ? <ButtonSpinner /> : <ButtonIcon as={Trash} />}
            <ButtonText>{t("block.delete")}</ButtonText>
          </Button>
          <Text variant="caption" className="text-center text-muted-foreground">
            {t("block.deleteHint")}
          </Text>
        </View>
      ) : null}

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{failure}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}
