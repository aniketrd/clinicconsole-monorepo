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
  Plus,
  RotateCcw,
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
import { SwitchRow } from "@/components/ui/switch";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import {
  PARTS,
  PART_DEFAULTS,
  partOf,
  canChange,
  hospitalTime,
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

type Kind = "none" | "cancel" | "time" | "limit" | "restore";
// A session added for one date, for a part with none on it (22c).
type AddPlan = { on: boolean; start: number; end: number; limit: number | null; lastLimit: number };
type Plan = { kind: Kind; start: number; end: number; limit: number };
type Move = "reschedule" | "cancel";

const DEFAULT_LIMIT = 30;
const PREVIEW_ROWS = 3;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toDate = (minutes: number) => new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
const fromDate = (date: Date) => date.getHours() * 60 + date.getMinutes();
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// A card that opens: upcoming, live or paused before its end, or a cancelled one not
// yet over (restore). Passed and past sessions stay read-only (plan 13).
const editable = (session: DaySession, timeZone: string) => canChange(session, timeZone);
// A running session can change only its end and its limit.
const isRunning = (session: DaySession) => session.status === "live" || session.status === "paused";
// Days of history before Today (plan 13).
const HISTORY_DAYS = 7;
const addKey = (part: Part) => `add:${part}`;
const freshAdd = (part: Part): AddPlan => ({
  on: false,
  start: toMinutes(PART_DEFAULTS[part].start),
  end: toMinutes(PART_DEFAULTS[part].end),
  limit: null,
  lastLimit: DEFAULT_LIMIT,
});
// The ⋮ menu's option, if it applies to this session's state.
function optionFor(session: DaySession, option: string | undefined): Kind | undefined {
  const allowed: Kind[] =
    session.status === "cancelled"
      ? ["restore"]
      : session.status === "live" || session.status === "paused"
        ? ["time", "limit"]
        : ["time", "limit", "cancel"];
  return allowed.find((kind) => kind === option);
}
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
  // From 29 or 30: start on this date with this session open, or with this part's
  // Add Session open (a Not scheduled card).
  initialDate?: string;
  initialSession?: string;
  initialAdd?: string;
  // From 29's ⋮ menu: the option to start the tapped session on (time, limit, cancel, restore).
  initialOption?: string;
};

export function ChangeDay({ doctorId, initialDate, initialSession, initialAdd, initialOption }: ChangeDayProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctor(doctorId);
  const hospital = useHospitalSchedule(member?.hospital_id);
  const first = hospital.data ? hospitalDay(hospital.data.time_zone, -HISTORY_DAYS) : undefined;
  const today = hospital.data ? hospitalDay(hospital.data.time_zone) : undefined;
  const last = hospital.data ? hospitalDay(hospital.data.time_zone, hospital.data.booking_window_days) : undefined;
  const sessions = useDoctorSessions(doctorId, first, last);
  const refresh = useRefreshDoctor(doctorId);
  const toast = useDoneToast();

  const [day, setDay] = useState<string | null>(initialDate ?? null);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  // The ⋮ menu's option applies until the date changes.
  const [seedDropped, setSeedDropped] = useState(false);
  const startAdd = PARTS.find((part) => part === initialAdd);
  const [adds, setAdds] = useState<Partial<Record<Part, AddPlan>>>(
    startAdd ? { [startAdd]: { ...freshAdd(startAdd), on: true } } : {},
  );
  const [moves, setMoves] = useState<Record<string, Move>>({});
  // undefined until the user opens or closes a card: then the tapped session (if any) is open.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [applying, setApplying] = useState(false);

  const title = t("changeDay.title");
  if (!doctor.data || !hospital.data || !first || !today || !last) {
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

  const tz = hospital.data.time_zone;
  const selected = day && day >= first && day <= last ? day : today;
  const past = selected < today;
  // A running session's new end must still be ahead (minutes since midnight, today only).
  const nowMinutes = selected === today ? toMinutes(hospitalTime(tz)) : -1;
  const all = sessions.data ?? [];
  const daySessions = all.filter((session) => session.session_date === selected);
  // Parts with no session on today or later: a Not scheduled card each (22b).
  const missing =
    sessions.data && !past ? PARTS.filter((part) => !daySessions.some((session) => partOf(session) === part)) : [];
  const tapped = daySessions.find((session) => session.id === initialSession && editable(session, tz));
  const tappedAdd = startAdd && missing.includes(startAdd) ? addKey(startAdd) : null;
  const openNow = openId === undefined ? (tapped?.id ?? tappedAdd) : openId;
  const seedKind = tapped ? optionFor(tapped, initialOption) : undefined;
  const allPlans: Record<string, Plan> =
    !seedDropped && tapped && seedKind && !plans[tapped.id]
      ? { ...plans, [tapped.id]: { ...fresh(tapped), kind: seedKind } }
      : plans;
  const changes = daySessions.filter((session) => counts(session, allPlans[session.id]));
  const added = missing.filter((part) => adds[part]?.on);
  const invalid =
    daySessions.some((session) => {
      const plan = allPlans[session.id];
      return (
        plan?.kind === "time" && (plan.end <= plan.start || (isRunning(session) && plan.end <= nowMinutes))
      );
    }) || added.some((part) => adds[part]!.end <= adds[part]!.start);
  const changeCount = changes.length + added.length;

  // 7 days back (read-only), Today, Tomorrow, then weekday + date to the window's end.
  const window = hospital.data.booking_window_days;
  const chips = Array.from({ length: HISTORY_DAYS + window + 1 }, (_, index) => {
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
    // Plan 31: no days before the doctor was activated (their record's first day).
  }).filter((item) => item.key >= hospitalDay(tz, 0, new Date(doctor.data.created_at)) || item.key >= today);

  const chooseDay = (key: string) => {
    if (key === selected) return;
    // Changes are per date: a new date starts clean.
    setDay(key);
    setPlans({});
    setSeedDropped(true);
    setAdds({});
    setMoves({});
    setOpenId(null);
    setFailures({});
  };

  const setPlan = (session: DaySession, patch: Partial<Plan>) =>
    setPlans((current) => ({
      ...current,
      [session.id]: { ...(current[session.id] ?? allPlans[session.id] ?? fresh(session)), ...patch },
    }));
  const setAdd = (part: Part, patch: Partial<AddPlan>) =>
    setAdds((current) => ({ ...current, [part]: { ...(current[part] ?? freshAdd(part)), ...patch } }));

  // Where Reschedule All sends a cancelled session's patients: the doctor's next
  // open session that isn't being cancelled too, same day first.
  const targetFor = (session: DaySession) =>
    all.find(
      (other) =>
        other.id !== session.id &&
        takesPatients(other) &&
        allPlans[other.id]?.kind !== "cancel" &&
        (other.session_date > session.session_date ||
          (other.session_date === session.session_date && other.start_time > session.start_time)),
    );

  // Restores and adds run first, then the other changes, each in start-time order.
  // Applied ones drop out, so Apply retries only what is left.
  const apply = async () => {
    setApplying(true);
    setFailures({});
    type Step = { key: string; first: boolean; start: string; run: () => Promise<unknown>; done: () => void };
    const steps: Step[] = [
      ...added.map((part): Step => {
        const plan = adds[part]!;
        return {
          key: addKey(part),
          first: true,
          start: toTime(plan.start),
          run: () =>
            callRpc("session_add_day", {
              p_doctor: doctorId,
              p_date: selected,
              p_name: part,
              p_start_time: toTime(plan.start),
              p_end_time: toTime(plan.end),
              p_token_limit: plan.limit ?? undefined,
            }),
          done: () =>
            setAdds((current) => {
              const next = { ...current };
              delete next[part];
              return next;
            }),
        };
      }),
      ...changes.map((session): Step => {
        const plan = allPlans[session.id];
        let run: () => Promise<unknown>;
        if (plan.kind === "restore") {
          run = () => callRpc("session_restore_day", { p_session: session.id });
        } else if (plan.kind === "cancel") {
          const target = targetFor(session);
          const move = moves[session.id] ?? (target ? "reschedule" : "cancel");
          run = () =>
            callRpc("session_cancel_day", {
              p_session: session.id,
              p_move_to_session: move === "reschedule" && target ? target.id : undefined,
            });
        } else {
          run = () =>
            callRpc("session_change_day", {
              p_session: session.id,
              p_start_time: plan.kind === "time" ? toTime(plan.start) : hhmm(session.start_time),
              p_end_time: plan.kind === "time" ? toTime(plan.end) : hhmm(session.end_time),
              p_token_limit: plan.kind === "limit" ? plan.limit : (session.token_limit ?? undefined),
            });
        }
        return {
          key: session.id,
          first: plan.kind === "restore",
          start: hhmm(session.start_time),
          run,
          done: () =>
            setPlans((current) => {
              const next = { ...current };
              delete next[session.id];
              return next;
            }),
        };
      }),
    ].sort((x, y) => Number(y.first) - Number(x.first) || x.start.localeCompare(y.start));

    for (const step of steps) {
      try {
        await step.run();
        step.done();
      } catch (error) {
        setFailures({ [step.key]: errorMessage(error, t) });
        setOpenId(step.key);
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
    (session) => allPlans[session.id]?.kind === "cancel" && session.booked > 0,
  );

  return (
    <InnerScreen
      title={title}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={apply}
          isDisabled={changeCount === 0 || invalid || applying}
        >
          {applying ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>
            {changeCount > 0 ? t("changeDay.apply", { count: changeCount }) : t("changeDay.noChange")}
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
          <SectionHeading section="date" title={t("changeDay.date")} />
          <DateTimePicker
            mode="date"
            value={dayDate(selected)}
            minimumDate={dayDate(first)}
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
        <DateChipStrip days={chips} value={selected} onChange={chooseDay} scrollTo={today} />
      </View>

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <SectionHeading section="sessions" title={t("changeDay.sessions")} />
          {!past && (missing.length > 0 || daySessions.some((session) => editable(session, tz))) ? (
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
        ) : past && daySessions.length === 0 ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("changeDay.noSessions")}
          </Text>
        ) : (
          PARTS.map((part) => {
            const ofPart = daySessions.filter((session) => partOf(session) === part);
            if (ofPart.length === 0) {
              if (past) return null;
              const key = addKey(part);
              return (
                <AddSession
                  key={key}
                  part={part}
                  plan={adds[part]}
                  open={openNow === key}
                  failure={failures[key]}
                  disabled={applying}
                  onOpen={() => setOpenId(key)}
                  onClose={() => setOpenId(null)}
                  onPlan={(patch) => setAdd(part, patch)}
                />
              );
            }
            return ofPart.map((session) => (
              <SessionChange
                key={session.id}
                session={session}
                plan={allPlans[session.id]}
                canEdit={editable(session, tz)}
                timeZone={tz}
                nowMinutes={nowMinutes}
                open={openNow === session.id}
                failure={failures[session.id]}
                disabled={applying}
                onOpen={() => setOpenId(session.id)}
                onClose={() => setOpenId(null)}
                onPlan={(patch) => setPlan(session, patch)}
              />
            ));
          })
        )}

        {sessions.data && !past ? (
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
  // Upcoming, live or paused before its end, or cancelled and not yet over (restore).
  canEdit: boolean;
  timeZone: string;
  // Now in minutes when the date is today, else -1: a running session's end must be later.
  nowMinutes: number;
  open: boolean;
  failure?: string;
  disabled: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPlan: (patch: Partial<Plan>) => void;
};

function SessionChange({
  session,
  plan,
  canEdit,
  timeZone,
  nowMinutes,
  open,
  failure,
  disabled,
  onOpen,
  onClose,
  onPlan,
}: SessionChangeProps) {
  const { t } = useTranslation();
  const part = partOf(session);
  const kind = plan?.kind ?? "none";
  const cancelled = session.status === "cancelled";
  const running = isRunning(session);
  const isOpenCard = open && canEdit;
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
  let badge: React.ReactNode = <SessionStatusBadge session={session} timeZone={timeZone} />;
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
  } else if (kind === "restore") {
    badge = (
      <Badge variant="mint">
        <BadgeIcon as={RotateCcw} />
        <BadgeText>{t("changeDay.badgeRestore")}</BadgeText>
      </Badge>
    );
  }

  let caption: string;
  if (kind === "restore") caption = t("changeDay.willRestore");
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
  else if (cancelled) caption = session.cancel_note ?? "";
  else if (session.status === "scheduled" && !canEdit) caption = t("changeDay.timePassed");
  else if (!canEdit) caption = "";
  else caption = session.is_custom ? t("changeDay.changedBefore") : t("changeDay.noChange");

  const options = cancelled
    ? [
        { value: "none", label: t("changeDay.optKeepCancelled") },
        { value: "restore", label: t("changeDay.optRestore") },
      ]
    : running
      ? [
          { value: "none", label: t("changeDay.optNone") },
          { value: "time", label: t("changeDay.optEndTime") },
          { value: "limit", label: t("changeDay.optLimit") },
        ]
      : [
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
        times={<DaySessionTimes range={range} old={old} open={isOpenCard} />}
        count={count}
        badge={badge}
        open={isOpenCard}
        caption={caption}
        onPress={canEdit ? onOpen : undefined}
        onHeaderPress={onClose}
        accessibilityLabel={t(`parts.${part}`)}
        accessibilityHint={canEdit ? t("changeDay.tapToChange") : undefined}
        disabled={disabled}
        action={isOpenCard ? <CloseButton onPress={onClose} disabled={disabled} /> : null}
      >
        <RadioList
          label={t("changeDay.optionsFor", { part: t(`parts.${part}`) })}
          options={options}
          value={kind}
          onChange={(value) => onPlan({ kind: value as Kind })}
          disabled={disabled}
        />
        {cancelled ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("changeDay.restoreNote")}
          </Text>
        ) : null}
        {kind === "time" && plan ? (
          <View className="gap-1.5">
            <View className="flex-row gap-3">
              {running ? null : (
                <TimeField
                  label={t("block.start")}
                  sheetTitle={t("block.startTime")}
                  minutes={plan.start}
                  onChange={(value) => onPlan({ start: value })}
                  disabled={disabled}
                />
              )}
              <TimeField
                label={t("block.end")}
                sheetTitle={t("block.endTime")}
                minutes={plan.end}
                onChange={(value) => onPlan({ end: value })}
                disabled={disabled}
              />
            </View>
            {plan.end <= plan.start ? (
              <FieldError message="block.endAfterStart" />
            ) : running && plan.end <= nowMinutes ? (
              <FieldError message="changeDay.endAfterNow" />
            ) : null}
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

// An open card folds with Close; its planned change stays.
function CloseButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  const { t } = useTranslation();
  return (
    <Button variant="tonal" size="sm" hitSlop={HIT_SLOP} onPress={onPress} isDisabled={disabled}>
      <ButtonIcon as={X} />
      <ButtonText>{t("changeDay.close")}</ButtonText>
    </Button>
  );
}

type AddSessionProps = {
  part: Part;
  plan: AddPlan | undefined;
  open: boolean;
  failure?: string;
  disabled: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPlan: (patch: Partial<AddPlan>) => void;
};

// 22b/22c: a part with no session on this date. Tapping opens Not Scheduled / Add
// Session; Add Session takes start, end and an optional token limit.
function AddSession({ part, plan, open, failure, disabled, onOpen, onClose, onPlan }: AddSessionProps) {
  const { t } = useTranslation();
  const on = plan?.on ?? false;
  const current = plan ?? freshAdd(part);

  const badge = on ? (
    <Badge variant="mint">
      <BadgeIcon as={Plus} />
      <BadgeText>{t("changeDay.badgeNew")}</BadgeText>
    </Badge>
  ) : undefined;
  const range = `${toTime(current.start)} – ${toTime(current.end)}`;

  return (
    <View className="gap-1.5">
      <DaySessionCard
        part={part}
        title={t(`parts.${part}`)}
        times={
          on ? (
            <DaySessionTimes range={range} open={open} />
          ) : (
            <DaySessionTimes range={t("changeDay.notScheduled")} muted />
          )
        }
        count={on && !open && current.limit ? t("changeDay.limitOnly", { count: current.limit }) : undefined}
        badge={badge}
        open={open}
        caption={on ? t("changeDay.addedThisDate") : t("changeDay.tapToAdd")}
        onPress={onOpen}
        onHeaderPress={onClose}
        accessibilityLabel={t(`parts.${part}`)}
        accessibilityHint={t("changeDay.tapToAdd")}
        disabled={disabled}
        action={open ? <CloseButton onPress={onClose} disabled={disabled} /> : null}
      >
        <RadioList
          label={t("changeDay.optionsFor", { part: t(`parts.${part}`) })}
          options={[
            { value: "none", label: t("changeDay.optNotScheduled") },
            { value: "add", label: t("changeDay.optAdd") },
          ]}
          value={on ? "add" : "none"}
          onChange={(value) => onPlan({ on: value === "add" })}
          disabled={disabled}
        />
        {on ? (
          <>
            <View className="gap-1.5">
              <View className="flex-row gap-3">
                <TimeField
                  label={t("block.start")}
                  sheetTitle={t("block.startTime")}
                  minutes={current.start}
                  onChange={(value) => onPlan({ start: value })}
                  disabled={disabled}
                />
                <TimeField
                  label={t("block.end")}
                  sheetTitle={t("block.endTime")}
                  minutes={current.end}
                  onChange={(value) => onPlan({ end: value })}
                  disabled={disabled}
                />
              </View>
              {current.end > current.start ? null : <FieldError message="block.endAfterStart" />}
            </View>
            <View className="gap-2 rounded-lg bg-card px-3.5 pb-2.5 pt-1">
              <SwitchRow
                label={t("block.tokenLimit")}
                helper={t("block.noLimitWhenOff")}
                value={current.limit !== null}
                onValueChange={(value) => onPlan({ limit: value ? current.lastLimit : null })}
                disabled={disabled}
              />
              {current.limit !== null ? (
                <View className="min-h-14 flex-row items-center gap-3 rounded-lg bg-tonal py-1.5 pl-3.5 pr-2">
                  <Text variant="caption" className="flex-1 text-muted-foreground">
                    {t("block.tokensPerSession")}
                  </Text>
                  <Stepper
                    value={current.limit}
                    onChange={(value) => onPlan({ limit: value, lastLimit: value })}
                    min={1}
                    max={500}
                    variant="field"
                    decrementLabel={t("block.lessTokens")}
                    incrementLabel={t("block.moreTokens")}
                  />
                </View>
              ) : null}
            </View>
          </>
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
          <SectionHeading section="bookedIn" title={t("changeDay.bookedIn", { part })} />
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
        <SectionHeading section="movePatients" title={t("changeDay.movePatients")} />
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
