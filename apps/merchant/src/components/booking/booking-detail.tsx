import * as Clipboard from "expo-clipboard";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";

import { dayLabel, sessionPart } from "@/components/booking/booking-format";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { shareBooking } from "@/components/booking/share-booking";
import { StatusTimeline, type TimelineStep } from "@/components/booking/status-timeline";
import { specialtyName, timeRange } from "@/components/doctor/doctor-format";
import {
  CalendarPlus,
  CalendarSync,
  Check,
  CircleX,
  Clock,
  Copy,
  DoorOpen,
  LogOut,
  NotebookPen,
  Phone,
  RotateCcw,
  Send,
  Star,
  UserCheck,
  Zap,
} from "@/components/icons";
import { ageOf, formatPhone, patientGroup, patientLine } from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Notice, NoticeBody, NoticeTitle } from "@/components/ui/notice";
import { PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { checkIn, useBooking, useBookingNote, useRefreshBookings, type Booking } from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useHospitalSchedule } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { returnToQueue, summarise, useTodayBoard } from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";

// Where New Booking lives in each stack that shows bookings (for Book Follow-up).
const NEW_BOOKING: Record<string, string> = {
  "/bookings": "/bookings/new",
  "/patients/booking": "/patients/book",
  "/today/booking": "/today/new",
};

// 10 Booking detail (plan 20): who, which doctor and session, the token and patients
// ahead, the status history, and only the actions this booking allows (10, 10b, 10c).
export function BookingDetail({ id, root }: { id: string; root: string }) {
  const { t } = useTranslation();
  const booking = useBooking(id);

  if (booking.error && !booking.data) {
    return (
      <StatusScreen
        title={t("booking.notAvailable")}
        body={errorMessage(booking.error, t)}
        actionLabel={t("common.back")}
        onAction={() => router.back()}
      />
    );
  }
  if (!booking.data) {
    return (
      <InnerScreen title={t("detail.title")}>
        <Skeleton className="h-[150px] rounded-2xl" />
        <Skeleton className="h-[120px] rounded-2xl" />
        <Skeleton className="h-[220px] rounded-2xl" />
      </InnerScreen>
    );
  }
  return <Detail booking={booking.data} root={root} />;
}

function Detail({ booking, root }: { booking: Booking; root: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const board = useTodayBoard(member?.hospital_id);
  const note = useBookingNote(booking.status === "completed" ? booking.id : undefined);
  const refresh = useRefreshBookings();
  const toast = useDoneToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tz = hospital.data?.time_zone ?? "Asia/Kolkata";
  const today = hospitalDay(tz);
  const time = (iso: string | null | undefined) => (iso ? hospitalTime(tz, new Date(iso)) : null);
  const hospitalName = member?.hospital_name ?? "";
  const status = booking.status;
  const sessionToday =
    ["scheduled", "live", "paused"].includes(booking.session.status) &&
    booking.session.session_date === today &&
    booking.session.end_time.slice(0, 5) > hospitalTime(tz);

  // Patients ahead, from today's queue (plan 18's call order).
  const live = board.data?.find((session) => session.id === booking.session_id);
  const order = live ? summarise(live).callOrder : [];
  const ahead = status === "in_consultation" ? 0 : status === "checked_in" ? order.findIndex((row) => row.id === booking.id) : -1;

  const run = async (key: string, action: () => Promise<unknown>, done: string) => {
    setBusy(key);
    setError(null);
    try {
      await action();
      await refresh(booking.patient_id);
      toast(done);
    } catch (caught) {
      setError(errorMessage(caught, t));
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(booking.patient.phone);
    toast(t("patients.copied"));
  };
  const notify = () =>
    shareBooking(i18n, booking, hospitalName, today, status === "cancelled" ? "cancelled" : "slip");
  const go = (path: string) => router.push(`${root}/${booking.id}/${path}` as Href);
  const followUp = () =>
    router.push(
      `${NEW_BOOKING[root] ?? root.replace(/\/booking$/, "/new")}?patient=${booking.patient_id}&doctor=${booking.doctor_id}&followUp=${booking.id}&from=${booking.session.session_date}` as Href,
    );

  // Buttons by status (plan 20): only what the server allows.
  const notifyButton = (primary: boolean) => (
    <Button variant={primary ? "primary" : "tonal"} size="dock" onPress={notify}>
      <ButtonIcon as={Send} />
      <ButtonText>{t("booking.notify")}</ButtonText>
    </Button>
  );
  const reschedule = (
    <Button variant="tonal" size="dock" className="flex-1" onPress={() => go("reschedule")} isDisabled={busy !== null}>
      <ButtonIcon as={CalendarSync} />
      <ButtonText>{t("booking.reschedule")}</ButtonText>
    </Button>
  );
  const cancel = (
    <Button variant="destructive" size="dock" className="flex-1" onPress={() => go("cancel")} isDisabled={busy !== null}>
      <ButtonIcon as={CircleX} />
      <ButtonText>{t("booking.cancel")}</ButtonText>
    </Button>
  );
  let primary: React.ReactNode = null;
  let secondary: React.ReactNode = null;
  if (status === "booked") {
    primary = sessionToday ? (
      <>
        <Button
          variant="primary"
          size="dock"
          isDisabled={busy !== null}
          onPress={() => run("check-in", () => checkIn(booking.id), t("booking.checkedIn"))}
        >
          {busy === "check-in" ? <ButtonSpinner /> : <ButtonIcon as={UserCheck} />}
          <ButtonText>{t("booking.checkInNow")}</ButtonText>
        </Button>
        {notifyButton(false)}
      </>
    ) : (
      notifyButton(true)
    );
    secondary = (
      <>
        {reschedule}
        {cancel}
      </>
    );
  } else if (status === "checked_in") {
    primary = (
      <>
        <Button variant="tonal" size="dock" onPress={() => go("priority")}>
          <ButtonIcon as={Zap} />
          <ButtonText>{t("detail.markPriority")}</ButtonText>
        </Button>
      </>
    );
    secondary = (
      <>
        <Button variant="tonal" size="dock" className="flex-1" onPress={notify}>
          <ButtonIcon as={Send} />
          <ButtonText>{t("booking.notify")}</ButtonText>
        </Button>
        {cancel}
      </>
    );
  } else if (status === "in_consultation") {
    primary = (
      <Button variant="primary" size="dock" onPress={() => go("checkout")}>
        <ButtonIcon as={LogOut} />
        <ButtonText>{t("today.checkout")}</ButtonText>
      </Button>
    );
  } else if (status === "skipped") {
    primary = (
      <Button
        variant="primary"
        size="dock"
        isDisabled={busy !== null}
        onPress={() => run("return", () => returnToQueue(booking.id), t("board.returned"))}
      >
        {busy === "return" ? <ButtonSpinner /> : <ButtonIcon as={RotateCcw} />}
        <ButtonText>{t("board.return")}</ButtonText>
      </Button>
    );
    secondary = (
      <>
        {reschedule}
        {cancel}
      </>
    );
  } else if (status === "completed") {
    primary = (
      <>
        <Button variant="primary" size="dock" onPress={followUp}>
          <ButtonIcon as={CalendarPlus} />
          <ButtonText>{t("detail.bookFollowUp")}</ButtonText>
        </Button>
        {notifyButton(false)}
      </>
    );
  } else if (status === "cancelled") {
    primary = notifyButton(false);
  } else if (status === "rescheduled" && booking.movedTo) {
    primary = (
      <Button variant="tonal" size="dock" onPress={() => router.replace(`${root}/${booking.movedTo?.id}` as Href)}>
        <ButtonIcon as={CalendarSync} />
        <ButtonText>{t("booking.openNew")}</ButtonText>
      </Button>
    );
  }

  // The status history (10): Booked, Checked In, In Consultation, Checkout; an ending
  // off that path replaces the steps not reached.
  const at = (action: string) => booking.events?.find((event) => event.action === action)?.at ?? null;
  const reached = {
    book: true,
    checkIn: Boolean(booking.checked_in_at) || ["checked_in", "in_consultation", "completed"].includes(status),
    consult: Boolean(booking.called_at) || ["in_consultation", "completed"].includes(status),
    done: status === "completed",
  };
  const steps: TimelineStep[] = [
    { label: t("detail.stepBooked"), time: time(at("book")), state: "done" },
    {
      label: t("detail.stepCheckedIn"),
      time: time(booking.checked_in_at ?? at("check_in")),
      state: status === "checked_in" ? "now" : reached.checkIn ? "done" : "pending",
    },
    {
      label: t("detail.stepConsult"),
      time: time(booking.called_at ?? at("call_next")),
      state: status === "in_consultation" ? "now" : reached.consult ? "done" : "pending",
    },
    {
      label: t("detail.stepCheckout"),
      time: time(booking.completed_at),
      state: reached.done ? "done" : "pending",
    },
  ];
  const ending = ["cancelled", "rescheduled", "no_show", "not_seen", "skipped"].includes(status);
  const timeline: TimelineStep[] = ending
    ? [
        ...steps.filter((step) => step.state === "done"),
        {
          label: t(`enums.appointment_status.${status}`),
          time: time([...(booking.events ?? [])].reverse().find((event) => event.to_status === status)?.at),
          state: "end",
        },
      ]
    : steps;

  const priority = Boolean(booking.priority_at);

  return (
    <InnerScreen title={t("detail.title")} primary={primary ?? undefined} secondary={secondary ?? undefined}>
      <Section title={t("booking.patient")}>
        <Card className="gap-3.5 p-4">
          <View className="flex-row items-start gap-3">
            <PatientIcon group={patientGroup(booking.patient.gender, ageOf(booking.patient))} />
            <View className="flex-1 gap-0.5">
              <Text variant="row-title" numberOfLines={2}>
                {booking.patient.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {patientLine(t, booking.patient)}
              </Text>
            </View>
            {priority ? (
              <Badge variant="rose">
                <BadgeIcon as={Star} />
                <BadgeText>{t("today.priority")}</BadgeText>
              </Badge>
            ) : null}
          </View>
          <View className="flex-row items-center gap-2.5 rounded-lg bg-field py-2 pl-3.5 pr-2">
            <Icon as={Phone} size="md" className="text-muted-foreground" />
            <Text variant="body" className="flex-1">{`+91 ${formatPhone(booking.patient.phone)}`}</Text>
            <Button variant="surface" size="icon" onPress={copy} accessibilityLabel={t("patients.copyPhone")}>
              <ButtonIcon as={Copy} />
            </Button>
            <Button
              variant="surface"
              size="icon"
              onPress={() => Linking.openURL(`tel:${booking.patient.phone}`)}
              accessibilityLabel={t("patients.callPatient")}
            >
              <ButtonIcon as={Phone} />
            </Button>
          </View>
        </Card>
      </Section>

      <Section title={t("booking.doctor")}>
        <Card className="gap-3 px-4 py-3.5">
          <View className="flex-row items-start gap-3">
            <SpecialtyTile specialty={booking.doctor.specialty_code ?? ""} />
            <View className="flex-1 gap-0.5">
              <Text variant="label" numberOfLines={2}>
                {booking.doctor.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {specialtyName(t, booking.doctor)}
              </Text>
            </View>
            {booking.doctor.chamber ? (
              <Badge variant="sky">
                <BadgeIcon as={DoorOpen} />
                <BadgeText>{t("doctor.chamber", { chamber: booking.doctor.chamber })}</BadgeText>
              </Badge>
            ) : null}
          </View>
          <View className="h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-2.5">
            <Icon as={Clock} size="sm" className="text-muted-foreground" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {`${t(`parts.${sessionPart(booking.session)}`)} · ${dayLabel(t, booking.session.session_date, today, i18n.language)} · ${timeRange(booking.session.start_time, booking.session.end_time)}`}
            </Text>
          </View>
        </Card>
      </Section>

      <Section title={t("detail.token")}>
        <Card className="flex-row items-center gap-4 p-4">
          <TokenStub value={booking.token} now={status === "in_consultation"} notchClassName="bg-card" />
          <View className="flex-1 gap-0.5">
            {status === "completed" ? (
              <>
                <Text variant="caption" className="text-muted-foreground">
                  {t("detail.checkedOut")}
                </Text>
                <Text variant="section">{time(booking.completed_at) ?? "—"}</Text>
              </>
            ) : ahead >= 0 ? (
              <>
                <Text variant="caption" className="text-muted-foreground">
                  {t("detail.patientsAhead")}
                </Text>
                <Text variant="section">{ahead}</Text>
              </>
            ) : null}
          </View>
          {/* Checked In is mint with a check, as on the board (07) and 10b. */}
          <View className="self-center">
            {status === "checked_in" ? (
              <Badge variant="mint">
                <BadgeIcon as={Check} />
                <BadgeText>{t("enums.appointment_status.checked_in")}</BadgeText>
              </Badge>
            ) : (
              <BookingStatusBadge status={status} />
            )}
          </View>
        </Card>
      </Section>

      {status === "completed" && note.data ? (
        <Section title={t("detail.doctorsNote")}>
          <Card className="flex-row items-start gap-3 px-4 py-3.5">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-tint">
              <Icon as={NotebookPen} size="md" className="text-strong" />
            </View>
            <Text variant="body" className="flex-1">
              {note.data}
            </Text>
          </Card>
        </Section>
      ) : null}

      <Section title={t("detail.status")}>
        <StatusTimeline steps={timeline} />
      </Section>

      {error ? (
        <Notice variant="error">
          <NoticeBody>
            <NoticeTitle>{error}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="section" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
