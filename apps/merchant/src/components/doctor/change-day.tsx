import { router } from "expo-router";
import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";

import { dayDate, dayMonth, hhmm, shortDay, specialtyName, timeRange } from "@/components/doctor/doctor-format";
import {
  CalendarDays,
  Check,
  ChevronDown,
  CircleX,
  Clock,
  Info,
  Phone,
  Ticket,
  TriangleAlert,
  X,
} from "@/components/icons";
import { SessionStatusBadge } from "@/components/doctor/session-status-badge";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import {
  DateTimePicker,
  DateTimePickerIcon,
  DateTimePickerInput,
  DateTimePickerTrigger,
} from "@/components/ui/date-time-picker";
import { DaySessionCard, DaySessionTimes } from "@/components/ui/day-session-card";
import { FieldError } from "@/components/ui/field-error";
import { Icon } from "@/components/ui/icon";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import { OptionCard } from "@/components/ui/option-card";
import { ActionTile, RoleTile } from "@/components/ui/person-icon";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { QueueRow } from "@/components/ui/queue-row";
import { RadioList } from "@/components/ui/radio-list";
import { Skeleton } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import {
  PARTS,
  hospitalDay,
  useDoctor,
  useDoctorSessions,
  useHospitalSchedule,
  useRefreshDoctor,
  useSessionPatients,
  type DaySession,
  type Part,
} from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";
import { callRpc } from "@/lib/rpc";

type Kind = "none" | "cancel" | "time" | "limit";
type Plan = { kind: Kind; start: number; end: number; limit: number };
type Move = "reschedule" | "cancel";

const DEFAULT_LIMIT = 30;
const PREVIEW_ROWS = 3;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toDate = (minutes: number) => new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
const fromDate = (date: Date) => date.getHours() * 60 + date.getMinutes();
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// A session's part: its name, else from its start (as the backfill did).
const partOf = (session: DaySession): Part =>
  PARTS.includes(session.name as Part)
    ? (session.name as Part)
    : session.start_time < "12:00"
      ? "morning"
      : session.start_time < "17:00"
        ? "afternoon"
        : "evening";

// Only an upcoming session takes a one-day change (the server requires scheduled).
const isOpen = (session: DaySession) => session.status === "scheduled";
// A session that can still take patients moved into it.
const takesPatients = (session: DaySession) => session.status !== "ended" && session.status !== "cancelled";

const fresh = (session: DaySession): Plan => ({
  kind: "none",
  start: toMinutes(session.start_time),
  end: toMinutes(session.end_time),
  limit: session.token_limit ?? DEFAULT_LIMIT,
});

// A plan that would change something and can be sent.
function counts(session: DaySession, plan: Plan | undefined) {
  if (!plan || plan.kind === "none") return false;
  if (plan.kind === "time") {
    return plan.end > plan.start && (plan.start !== toMinutes(session.start_time) || plan.end !== toMinutes(session.end_time));
  }
  if (plan.kind === "limit") return plan.limit !== session.token_limit;
  return true;
}

function duration(t: TFunction, minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t("changeDay.minutes", { count: m });
  return m === 0 ? t("block.hours", { count: h }) : t("block.hoursMinutes", { h, m });
}

// 22 Change a Day: pick a date, set a change per session, decide what happens to
// the patients of a cancelled one, then Apply. Only that date changes.
type ChangeDayProps = {
  doctorId: string;
  // From a tap on 29, 20 or a change row: start on this date with this session open.
  initialDate?: string;
  initialSession?: string;
};

export function ChangeDay({ doctorId, initialDate, initialSession }: ChangeDayProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctor(doctorId);
  const hospital = useHospitalSchedule(member?.hospital_id);
  const today = hospital.data ? hospitalDay(hospital.data.time_zone) : undefined;
  const last = hospital.data ? hospitalDay(hospital.data.time_zone, hospital.data.booking_window_days) : undefined;
  const sessions = useDoctorSessions(doctorId, today, last);
  const refresh = useRefreshDoctor(doctorId);
  const toast = useDoneToast();

  const [day, setDay] = useState<string | null>(initialDate ?? null);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [moves, setMoves] = useState<Record<string, Move>>({});
  // undefined until the user opens or closes a card: then the tapped session (if any) is open.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [applying, setApplying] = useState(false);


  const title = t("changeDay.title");
  if (!doctor.data || !hospital.data || !today || !last) {
    const error = doctor.error ?? hospital.error;
    return (
      <InnerScreen title={title}>
        {error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => Promise.all([doctor.refetch(), hospital.refetch()])}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }

  const selected = day && day >= today && day <= last ? day : today;
  const all = sessions.data ?? [];
  const daySessions = all.filter((session) => session.session_date === selected);
  const tapped = daySessions.find((session) => session.id === initialSession && isOpen(session));
  const openNow = openId === undefined ? (tapped?.id ?? null) : openId;
  const changes = daySessions.filter((session) => counts(session, plans[session.id]));
  const invalid = daySessions.some((session) => {
    const plan = plans[session.id];
    return plan?.kind === "time" && plan.end <= plan.start;
  });

  // Today, Tomorrow, then weekday + date, through the booking window.
  const window = hospital.data.booking_window_days;
  const chips = Array.from({ length: window + 1 }, (_, offset) => {
    const key = hospitalDay(hospital.data.time_zone, offset);
    return {
      key,
      top: offset === 0 ? t("tabs.today") : offset === 1 ? t("changeDay.tomorrow") : shortDay(t, key),
      middle: dayMonth(key, i18n.language),
    };
  });

  const chooseDay = (key: string) => {
    if (key === selected) return;
    // Changes are per date: a new date starts clean.
    setDay(key);
    setPlans({});
    setMoves({});
    setOpenId(null);
    setFailures({});
  };

  const setPlan = (session: DaySession, patch: Partial<Plan>) =>
    setPlans((current) => ({ ...current, [session.id]: { ...(current[session.id] ?? fresh(session)), ...patch } }));

  // Where Reschedule All sends a cancelled session's patients: the doctor's next
  // open session that isn't being cancelled too, same day first.
  const targetFor = (session: DaySession) =>
    all.find(
      (other) =>
        other.id !== session.id &&
        takesPatients(other) &&
        plans[other.id]?.kind !== "cancel" &&
        (other.session_date > session.session_date ||
          (other.session_date === session.session_date && other.start_time > session.start_time)),
    );

  const apply = async () => {
    setApplying(true);
    setFailures({});
    const ordered = [...changes].sort((a, b) => a.start_time.localeCompare(b.start_time));
    for (const session of ordered) {
      const plan = plans[session.id];
      try {
        if (plan.kind === "cancel") {
          const target = targetFor(session);
          const move = moves[session.id] ?? (target ? "reschedule" : "cancel");
          await callRpc("session_cancel_day", {
            p_session: session.id,
            p_move_to_session: move === "reschedule" && target ? target.id : undefined,
          });
        } else {
          await callRpc("session_change_day", {
            p_session: session.id,
            p_start_time: plan.kind === "time" ? toTime(plan.start) : hhmm(session.start_time),
            p_end_time: plan.kind === "time" ? toTime(plan.end) : hhmm(session.end_time),
            p_token_limit: plan.kind === "limit" ? plan.limit : (session.token_limit ?? undefined),
          });
        }
        // Applied: Apply now retries only what is left.
        setPlans((current) => {
          const next = { ...current };
          delete next[session.id];
          return next;
        });
      } catch (error) {
        setFailures({ [session.id]: errorMessage(error, t) });
        setOpenId(session.id);
        await refresh();
        setApplying(false);
        return;
      }
    }
    await refresh();
    setApplying(false);
    toast(t("changeDay.applied"));
    router.back();
  };

  const caption = [
    specialtyName(t, doctor.data),
    doctor.data.chamber ? t("doctor.chamber", { chamber: doctor.data.chamber }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const cancelledWithPatients = daySessions.filter(
    (session) => plans[session.id]?.kind === "cancel" && session.booked > 0,
  );

  return (
    <InnerScreen
      title={title}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={apply}
          isDisabled={changes.length === 0 || invalid || applying}
        >
          {applying ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>
            {changes.length > 0 ? t("changeDay.apply", { count: changes.length }) : t("changeDay.noChange")}
          </ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()} isDisabled={applying}>
          <ButtonIcon as={X} />
          <ButtonText>{t("staff.discard")}</ButtonText>
        </Button>
      }
    >
      <Card className="flex-row items-center gap-3">
        <RoleTile role="doctor" />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title" numberOfLines={2}>
            {doctor.data.full_name}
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
            {t("changeDay.date")}
          </Text>
          <DateTimePicker
            mode="date"
            value={dayDate(selected)}
            minimumDate={dayDate(today)}
            maximumDate={dayDate(last)}
            onChange={(date) => {
              if (!date) return;
              const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              chooseDay(key);
            }}
            sheetTitle={t("changeDay.pickDate")}
            disabled={applying}
          >
            <DateTimePickerTrigger variant="icon" accessibilityLabel={t("changeDay.pickDate")} hitSlop={HIT_SLOP}>
              <DateTimePickerIcon as={CalendarDays} className="text-foreground" />
            </DateTimePickerTrigger>
          </DateTimePicker>
        </View>
        <DateChipStrip days={chips} value={selected} onChange={chooseDay} />
      </View>

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="section" accessibilityRole="header">
            {t("changeDay.sessions")}
          </Text>
          {daySessions.some(isOpen) ? (
            <Text variant="caption" className="text-muted-foreground">
              {t("changeDay.setEach")}
            </Text>
          ) : null}
        </View>

        {sessions.isPending ? (
          <Skeleton className="h-28 w-full rounded-2xl" />
        ) : sessions.error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(sessions.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => sessions.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : daySessions.length === 0 ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("changeDay.noSessions")}
          </Text>
        ) : (
          daySessions.map((session) => (
            <SessionChange
              key={session.id}
              session={session}
              plan={plans[session.id]}
              open={openNow === session.id}
              failure={failures[session.id]}
              disabled={applying}
              onOpen={() => setOpenId(session.id)}
              onClose={() => setOpenId(null)}
              onPlan={(patch) => setPlan(session, patch)}
            />
          ))
        )}

        {daySessions.some(isOpen) ? (
          <View className="mt-1 flex-row items-start gap-1.5">
            <Icon as={Info} size="sm" className="mt-px text-muted-foreground" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {t("changeDay.onlyThisDate")}
            </Text>
          </View>
        ) : null}
      </View>

      {cancelledWithPatients.map((session) => {
        const target = targetFor(session);
        const move = moves[session.id] ?? (target ? "reschedule" : "cancel");
        const targetName = target
          ? target.session_date === session.session_date
            ? t("changeDay.sameDay", { part: t(`parts.${partOf(target)}`) })
            : t("changeDay.otherDay", {
                part: t(`parts.${partOf(target)}`),
                date: `${shortDay(t, target.session_date)} ${dayMonth(target.session_date, i18n.language)}`,
              })
          : null;
        return (
          <BookedPatients
            key={session.id}
            session={session}
            part={t(`parts.${partOf(session)}`)}
            move={move}
            targetName={targetName}
            disabled={applying}
            onMove={(value) => setMoves((current) => ({ ...current, [session.id]: value }))}
          />
        );
      })}
    </InnerScreen>
  );
}

type SessionChangeProps = {
  session: DaySession;
  plan: Plan | undefined;
  open: boolean;
  failure?: string;
  disabled: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPlan: (patch: Partial<Plan>) => void;
};

function SessionChange({ session, plan, open, failure, disabled, onOpen, onClose, onPlan }: SessionChangeProps) {
  const { t } = useTranslation();
  const part = partOf(session);
  const kind = plan?.kind ?? "none";
  const start = toMinutes(session.start_time);

  const range =
    kind === "time" && plan ? `${toTime(plan.start)} – ${toTime(plan.end)}` : timeRange(session.start_time, session.end_time);
  const old = kind === "time" && plan && plan.start !== start ? hhmm(session.start_time) : undefined;
  const limit = kind === "limit" && plan ? plan.limit : session.token_limit;
  const count = limit
    ? t("changeDay.booked", { booked: session.booked, limit })
    : t("changeDay.bookedNoLimit", { count: session.booked });

  // Cancelled, Live, Paused, Ended or an earlier New Time show as they are; a planned
  // change replaces it.
  let badge: React.ReactNode = <SessionStatusBadge session={session} />;
  if (kind === "cancel") {
    badge = (
      <Badge variant="rose">
        <BadgeIcon as={CircleX} />
        <BadgeText>{t("changeDay.badgeCancel")}</BadgeText>
      </Badge>
    );
  } else if (kind === "time") {
    badge = (
      <Badge variant="butter">
        <BadgeIcon as={Clock} />
        <BadgeText>{t("doctor.badgeNewTime")}</BadgeText>
      </Badge>
    );
  } else if (kind === "limit") {
    badge = (
      <Badge variant="butter">
        <BadgeIcon as={Ticket} />
        <BadgeText>{t("changeDay.badgeNewLimit")}</BadgeText>
      </Badge>
    );
  }

  let caption: string;
  if (!isOpen(session)) caption = session.status === "cancelled" ? (session.cancel_note ?? "") : "";
  else if (kind === "cancel") caption = t("changeDay.willCancel");
  else if (kind === "time" && plan) {
    const delta = plan.start - start;
    caption =
      delta > 0
        ? t("changeDay.startsLate", { d: duration(t, delta) })
        : delta < 0
          ? t("changeDay.startsEarly", { d: duration(t, -delta) })
          : t("changeDay.endsAt", { time: toTime(plan.end) });
  } else if (kind === "limit" && plan) caption = t("changeDay.newLimit", { count: plan.limit });
  else caption = session.is_custom ? t("changeDay.changedBefore") : t("changeDay.noChange");

  const options = [
    { value: "none", label: t("changeDay.optNone") },
    { value: "cancel", label: t("changeDay.optCancel") },
    { value: "time", label: t("changeDay.optTime") },
    { value: "limit", label: t("changeDay.optLimit") },
  ];

  return (
    <View className="gap-1.5">
      <DaySessionCard
        part={part}
        title={t(`parts.${part}`)}
        times={<DaySessionTimes range={range} old={old} open={open && isOpen(session)} />}
        count={count}
        badge={badge}
        open={open && isOpen(session)}
        caption={caption}
        onPress={isOpen(session) ? onOpen : undefined}
        onHeaderPress={onClose}
        accessibilityLabel={t(`parts.${part}`)}
        accessibilityHint={t("changeDay.tapToChange")}
        disabled={disabled}
        action={
          !isOpen(session) ? null : open ? (
            <Button variant="tonal" size="sm" hitSlop={HIT_SLOP} onPress={onClose} isDisabled={disabled}>
              <ButtonIcon as={X} />
              <ButtonText>{t("changeDay.close")}</ButtonText>
            </Button>
          ) : (
            <Button variant="tonal" size="sm" hitSlop={HIT_SLOP} onPress={onOpen} isDisabled={disabled}>
              <ButtonText>{t("changeDay.change")}</ButtonText>
            </Button>
          )
        }
      >
        <RadioList
          label={t("changeDay.optionsFor", { part: t(`parts.${part}`) })}
          options={options}
          value={kind}
          onChange={(value) => onPlan({ kind: value as Kind })}
          disabled={disabled}
        />
        {kind === "time" && plan ? (
          <View className="gap-1.5">
            <View className="flex-row gap-3">
              <TimeField
                label={t("block.start")}
                sheetTitle={t("block.startTime")}
                minutes={plan.start}
                onChange={(value) => onPlan({ start: value })}
                disabled={disabled}
              />
              <TimeField
                label={t("block.end")}
                sheetTitle={t("block.endTime")}
                minutes={plan.end}
                onChange={(value) => onPlan({ end: value })}
                disabled={disabled}
              />
            </View>
            {plan.end > plan.start ? null : <FieldError message="block.endAfterStart" />}
          </View>
        ) : null}
        {kind === "limit" && plan ? (
          <View className="min-h-16 flex-row items-center gap-3 rounded-lg bg-card py-2 pl-4 pr-2">
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {t("block.tokensPerSession")}
            </Text>
            <Stepper
              value={plan.limit}
              onChange={(value) => onPlan({ limit: value })}
              min={Math.max(1, session.booked)}
              max={500}
              variant="field"
              decrementLabel={t("block.lessTokens")}
              incrementLabel={t("block.moreTokens")}
            />
          </View>
        ) : null}
      </DaySessionCard>
      {failure ? <FieldError text={failure} /> : null}
    </View>
  );
}

function TimeField({
  label,
  sheetTitle,
  minutes,
  onChange,
  disabled,
}: {
  label: string;
  sheetTitle: string;
  minutes: number;
  onChange: (minutes: number) => void;
  disabled: boolean;
}) {
  return (
    <View className="flex-1 gap-1.5">
      <Text variant="label">{label}</Text>
      <DateTimePicker
        mode="time"
        value={toDate(minutes)}
        onChange={(date) => date && onChange(fromDate(date))}
        format="HH:mm"
        minuteInterval={5}
        sheetTitle={sheetTitle}
        is24Hour
        disabled={disabled}
      >
        <DateTimePickerTrigger>
          <DateTimePickerIcon as={Clock} />
          <DateTimePickerInput />
        </DateTimePickerTrigger>
      </DateTimePicker>
    </View>
  );
}

type BookedPatientsProps = {
  session: DaySession;
  part: string;
  move: Move;
  targetName: string | null;
  disabled: boolean;
  onMove: (move: Move) => void;
};

// A cancelled session's patients: who they are (with a call button) and where they go.
function BookedPatients({ session, part, move, targetName, disabled, onMove }: BookedPatientsProps) {
  const { t } = useTranslation();
  const patients = useSessionPatients(session.id);
  const [showAll, setShowAll] = useState(false);
  const rows = patients.data ?? [];
  const shown = showAll ? rows : rows.slice(0, PREVIEW_ROWS);

  return (
    <>
      <Notice variant="warning">
        <NoticeIcon as={TriangleAlert} />
        <NoticeBody>
          <NoticeTitle>{t("changeDay.patientsBooked", { count: session.booked, part })}</NoticeTitle>
          <NoticeText>{t("changeDay.chooseWhat")}</NoticeText>
        </NoticeBody>
      </Notice>

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="section" accessibilityRole="header">
            {t("changeDay.bookedIn", { part })}
          </Text>
          {rows.length > 0 ? (
            <Text variant="caption" className="text-muted-foreground">
              {t("changeDay.shownOf", { shown: shown.length, count: rows.length })}
            </Text>
          ) : null}
        </View>
        {patients.isPending ? (
          <Skeleton className="h-16 w-full rounded-xl" />
        ) : patients.error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(patients.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => patients.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          shown.map((row) => {
            const patient = row.patients;
            const meta = [
              [patient?.age_years, patient?.gender ? t(`genderShort.${patient.gender}`) : null].filter((v) => v !== null && v !== undefined).join(" "),
              patient?.phone,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <QueueRow
                key={row.id}
                token={row.token}
                name={patient?.full_name ?? ""}
                meta={meta}
                trailing={
                  patient?.phone ? (
                    <Button
                      variant="tonal"
                      size="icon"
                      hitSlop={HIT_SLOP}
                      accessibilityLabel={t("changeDay.call", { name: patient.full_name })}
                      onPress={() => Linking.openURL(`tel:${patient.phone}`)}
                      className="h-10 w-10"
                    >
                      <ButtonIcon as={Phone} />
                    </Button>
                  ) : null
                }
              />
            );
          })
        )}
        {!showAll && rows.length > PREVIEW_ROWS ? (
          <PressableScale
            accessibilityRole="button"
            onPress={() => setShowAll(true)}
            className="min-h-11 flex-row items-center justify-center gap-1.5"
          >
            <Text variant="button-sm" className="text-strong">
              {t("changeDay.showAll", { count: rows.length })}
            </Text>
            <Icon as={ChevronDown} size="sm" className="text-strong" />
          </PressableScale>
        ) : null}
      </View>

      <View className="gap-2" accessibilityRole="radiogroup">
        <Text variant="section" accessibilityRole="header">
          {t("changeDay.movePatients")}
        </Text>
        {targetName ? (
          <OptionCard
            title={t("changeDay.rescheduleAll")}
            selected={move === "reschedule"}
            onPress={() => !disabled && onMove("reschedule")}
            leading={<ActionTile action="reschedule" />}
          >
            <Text variant="caption" className="text-muted-foreground">
              <Text variant="caption" className="text-mint-foreground">
                {t("changeDay.suggested")}
              </Text>
              {` · ${targetName}`}
            </Text>
          </OptionCard>
        ) : (
          <Text variant="caption" className="text-muted-foreground">
            {t("changeDay.noTarget")}
          </Text>
        )}
        <OptionCard
          title={t("changeDay.cancelAll")}
          caption={t("changeDay.reasonUnavailable")}
          selected={move === "cancel"}
          onPress={() => !disabled && onMove("cancel")}
          leading={<ActionTile action="cancel" />}
        />
      </View>
    </>
  );
}
