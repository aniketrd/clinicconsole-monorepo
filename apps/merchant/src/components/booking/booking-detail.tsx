import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";

import { FeeCard } from "@/components/booking/fee-card";
import { dayLabel, formatBookingCode, sessionPart } from "@/components/booking/booking-format";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { shareBooking } from "@/components/booking/share-booking";
import { StatusTimeline, type TimelineStep } from "@/components/booking/status-timeline";
import { specialtyName, timeRange } from "@/components/doctor/doctor-format";
import {
  ArrowRight,
  CalendarPlus,
  CalendarSync,
  Check,
  CircleCheck,
  CircleX,
  Copy,
  LogOut,
  NotebookPen,
  Phone,
  RotateCcw,
  Send,
  UserCheck,
  UsersRound,
  Zap,
  ZapOff,
  type LucideIcon,
} from "@/components/icons";
import { ageOf, formatPhone, patientGroup, patientLine } from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Notice, NoticeBody, NoticeTitle } from "@/components/ui/notice";
import { PartTag, PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading, type SectionKey } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { checkIn, clearPriority, setFee, useBooking, useBookingNote, useRefreshBookings, type Booking } from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useHospitalSchedule } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { returnToQueue, summarise, useTodayBoard } from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";

// Where New Booking lives in each stack that shows bookings (Book Follow-up, Book Again).
const NEW_BOOKING: Record<string, string> = {
  "/bookings": "/bookings/new",
  "/patients/booking": "/patients/book",
  "/today/booking": "/today/new",
};
export const newBookingPath = (root: string) => NEW_BOOKING[root] ?? root.replace(/\/booking$/, "/new");

// What a booking allows (the server's rules): the row ⋮ menu (07g) uses the same.
export const canReschedule = (status: string) => ["booked", "checked_in", "skipped"].includes(status);
export const canCancel = (status: string) => ["booked", "checked_in", "skipped"].includes(status);
// set_fee accepts these (plan 24): the desk can still adjust a fee after the visit.
const FEE_STATUSES = ["booked", "checked_in", "in_consultation", "skipped", "completed"];

// 10 Booking (plans 20, 22): one screen for a booking in every status, in the token slip
// layout (10, 10b, 10c, 10d; 13 retired). ?booked=1 right after booking shows Confirmed.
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
        <Skeleton className="h-[260px] rounded-2xl" />
        <Skeleton className="h-[56px] rounded-2xl" />
        <Skeleton className="h-[220px] rounded-2xl" />
      </InnerScreen>
    );
  }
  return <Detail booking={booking.data} root={root} />;
}

type Primary = { label: string; icon: LucideIcon; onPress: () => void; busyKey?: string };

function Detail({ booking, root }: { booking: Booking; root: string }) {
  const { t, i18n } = useTranslation();
  const { booked } = useLocalSearchParams<{ booked?: string }>();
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
  const ahead = status === "checked_in" ? order.findIndex((row) => row.id === booking.id) : -1;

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
  const notify = () => shareBooking(i18n, booking, hospitalName, today, status === "cancelled" ? "cancelled" : "slip");
  const go = (path: string) => router.push(`${root}/${booking.id}/${path}` as Href);
  const bookNew = (followUp: boolean) =>
    router.push(
      `${newBookingPath(root)}?patient=${booking.patient_id}&doctor=${booking.doctor_id}${
        followUp ? `&followUp=${booking.id}&from=${booking.session.session_date}` : ""
      }` as Href,
    );

  // The next step for this booking (plan 22).
  const primary: Primary | null =
    status === "booked"
      ? sessionToday
        ? {
            label: t("booking.checkInNow"),
            icon: UserCheck,
            busyKey: "check-in",
            onPress: () => run("check-in", () => checkIn(booking.id), t("booking.checkedIn")),
          }
        : { label: t("booking.notify"), icon: Send, onPress: notify }
      : status === "checked_in"
        ? booking.priority_at
          ? {
              label: t("detail.undoPriority"),
              icon: ZapOff,
              busyKey: "unpriority",
              onPress: () => run("unpriority", () => clearPriority(booking.id), t("detail.priorityRemoved")),
            }
          : { label: t("detail.markPriority"), icon: Zap, onPress: () => go("priority") }
        : status === "in_consultation"
          ? { label: t("today.checkout"), icon: LogOut, onPress: () => go("checkout") }
          : status === "skipped"
            ? {
                label: t("board.return"),
                icon: RotateCcw,
                busyKey: "return",
                onPress: () => run("return", () => returnToQueue(booking.id), t("board.returned")),
              }
            : status === "completed"
              ? { label: t("detail.bookFollowUp"), icon: CalendarPlus, onPress: () => bookNew(true) }
              : status === "rescheduled" && booking.movedTo
                ? {
                    label: t("booking.openNew"),
                    icon: ArrowRight,
                    onPress: () => router.replace(`${root}/${booking.movedTo?.id}` as Href),
                  }
                : { label: t("detail.bookAgain"), icon: CalendarPlus, onPress: () => bookNew(false) };

  // The status history: Booked, Checked In, In Consultation, Checkout; an ending off that
  // path replaces the steps not reached.
  const at = (action: string) => booking.events?.find((event) => event.action === action)?.at ?? null;
  const reached = {
    checkIn: Boolean(booking.checked_in_at) || ["checked_in", "in_consultation", "completed"].includes(status),
    consult: Boolean(booking.called_at) || ["in_consultation", "completed"].includes(status),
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
    { label: t("detail.stepCheckout"), time: time(booking.completed_at), state: status === "completed" ? "done" : "pending" },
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

  const badge =
    booked === "1" && status === "booked" ? (
      <Badge variant="mint">
        <BadgeIcon as={CircleCheck} />
        <BadgeText>{t("detail.confirmed")}</BadgeText>
      </Badge>
    ) : status === "checked_in" ? (
      <Badge variant="mint">
        <BadgeIcon as={Check} />
        <BadgeText>{t("enums.appointment_status.checked_in")}</BadgeText>
      </Badge>
    ) : (
      <BookingStatusBadge status={status} />
    );

  return (
    <InnerScreen
      title={t("detail.title")}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={primary.onPress}
          isDisabled={busy !== null}
        >
          {primary.busyKey && busy === primary.busyKey ? <ButtonSpinner /> : <ButtonIcon as={primary.icon} />}
          <ButtonText>{primary.label}</ButtonText>
        </Button>
      }
      secondary={
        <>
          {/* Always these two slots; greyed when the status doesn't allow them (plan 22). */}
          <Button
            variant="tonal"
            size="dock"
            className="flex-1"
            onPress={() => go("reschedule")}
            isDisabled={!canReschedule(status) || busy !== null}
          >
            <ButtonIcon as={CalendarSync} />
            <ButtonText>{t("booking.reschedule")}</ButtonText>
          </Button>
          <Button
            variant="destructive"
            size="dock"
            className="flex-1"
            onPress={() => go("cancel")}
            isDisabled={!canCancel(status) || busy !== null}
          >
            <ButtonIcon as={CircleX} />
            <ButtonText>{t("booking.cancel")}</ButtonText>
          </Button>
        </>
      }
    >
      <View className="min-h-7 flex-row items-center justify-between gap-3">
        <SectionHeading section="tokenSlip" title={t("booking.tokenSlip")} />
        {badge}
      </View>

      {/* The ticket (13's slip): the booking's identity in every status. */}
      <Card variant="focus" className="gap-0 overflow-hidden p-0">
        {/* The stub runs the ticket's full height, like a paper ticket (plan 24). */}
        <View className="flex-row items-stretch justify-between gap-3 px-[18px] pb-4 pt-[18px]">
          <TokenStub
            value={booking.token}
            size="hero"
            now={status === "in_consultation"}
            notchClassName="bg-card"
            className="self-stretch"
          />
          <View className="flex-1 items-end justify-center gap-1">
            <Text variant="caption" numberOfLines={2} className="text-right text-strong">
              {hospitalName}
            </Text>
            <Text variant="inner-title" className="text-right">
              {dayLabel(t, booking.session.session_date, today, i18n.language)}
            </Text>
            <View className="flex-row items-center justify-end gap-1.5">
              <PartTag part={sessionPart(booking.session)} label={t(`parts.${sessionPart(booking.session)}`)} size="sm" />
              <Text variant="caption" className="text-right text-muted-foreground">
                {timeRange(booking.session.start_time, booking.session.end_time)}
              </Text>
            </View>
            <Text variant="caption" className="mt-1 text-muted-foreground">
              {t("booking.codeShort")} <Text variant="label">{formatBookingCode(booking.booking_code)}</Text>
            </Text>
            {ahead >= 0 ? (
              <View className="flex-row items-center gap-1.5">
                <Icon as={UsersRound} size="xs" className="text-muted-foreground" />
                <Text variant="label">{t("detail.aheadCount", { count: ahead })}</Text>
              </View>
            ) : null}
            {booking.movedTo ? (
              <View className="flex-row items-center gap-1.5">
                <Icon as={CalendarSync} size="xs" className="text-strong" />
                <Text variant="label" className="text-right">
                  {t("booking.movedTo", {
                    when: `${dayLabel(t, booking.movedTo.session_date, today, i18n.language)} · ${t(`parts.${sessionPart(booking.movedTo)}`)}`,
                  })}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        <View className="mx-3.5 border-t-2 border-dashed border-border" />
        <View className="gap-0 px-[18px] pb-4 pt-3.5">
          <TicketRow
            leading={<PatientIcon group={patientGroup(booking.patient.gender, ageOf(booking.patient))} />}
            title={booking.patient.full_name}
            caption={patientLine(t, booking.patient)}
          />
          <View className="my-3 h-[1.5px] bg-border" />
          <TicketRow
            leading={<SpecialtyTile specialty={booking.doctor.specialty_code ?? ""} />}
            title={booking.doctor.full_name}
            caption={[
              specialtyName(t, booking.doctor),
              booking.doctor.chamber ? t("doctor.chamber", { chamber: booking.doctor.chamber }) : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        </View>
      </Card>

      {/* Phone row: Copy, Call and Notify (the patient's slip, or the cancellation). */}
      <View className="flex-row items-center gap-2.5 rounded-2xl bg-card py-2 pl-3.5 pr-2 shadow-rest">
        <Icon as={Phone} size="md" className="text-muted-foreground" />
        <Text variant="body" className="flex-1">{`+91 ${formatPhone(booking.patient.phone)}`}</Text>
        <Button variant="tonal" size="icon" onPress={copy} accessibilityLabel={t("patients.copyPhone")}>
          <ButtonIcon as={Copy} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onPress={() => Linking.openURL(`tel:${booking.patient.phone}`)}
          accessibilityLabel={t("patients.callPatient")}
        >
          <ButtonIcon as={Phone} className="text-strong" />
        </Button>
        <Button variant="ghost" size="icon" onPress={notify} accessibilityLabel={t("booking.notify")}>
          <ButtonIcon as={Send} className="text-strong" />
        </Button>
      </View>

      {status === "completed" && note.data ? (
        <Section section="doctorsNote" title={t("detail.doctorsNote")}>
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

      <Section section="status" title={t("detail.status")}>
        <StatusTimeline steps={timeline} />
      </Section>

      {/* Fee per visit (plan 24): staff, owners and admins change it here; Save in the card. */}
      <FeeCard
        fee={booking.fee}
        doctorFee={booking.doctor.consultation_fee}
        doctorName={booking.doctor.full_name}
        editable={member?.role !== "doctor" && FEE_STATUSES.includes(status)}
        mode="save"
        onSave={async (fee) => {
          try {
            await setFee(booking.id, fee);
            await refresh(booking.patient_id);
            toast(t("fee.saved"));
          } catch (caught) {
            setError(errorMessage(caught, t));
          }
        }}
      />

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

function TicketRow({ leading, title, caption }: { leading: React.ReactNode; title: string; caption: string }) {
  return (
    <View className="flex-row items-center gap-3">
      {leading}
      <View className="flex-1">
        <Text variant="row-title" numberOfLines={2}>
          {title}
        </Text>
        <Text variant="caption" className="text-muted-foreground">
          {caption}
        </Text>
      </View>
    </View>
  );
}

function Section({ title, section, children }: { title: string; section: SectionKey; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <SectionHeading section={section} title={title} />
      {children}
    </View>
  );
}
