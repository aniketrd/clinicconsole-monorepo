import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { dayLabel, formatFee, sessionPart } from "@/components/booking/booking-format";
import { SessionOption } from "@/components/booking/session-option";
import { dayMonth, shortDay, specialtyName, timeRange } from "@/components/doctor/doctor-format";
import { CalendarCheck, CircleAlert, Clock, IndianRupee, LogOut, NotebookPen } from "@/components/icons";
import { ageOf, patientGroup, patientLine } from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip, type DateChip } from "@/components/ui/date-chip-strip";
import { Icon } from "@/components/ui/icon";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import {
  bookAppointment,
  useBooking,
  useBookingNote,
  useDoctorOpenings,
  useRefreshBookings,
  type Booking,
} from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useDoctorSessions, useHospitalSchedule } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { markDone } from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";

// Follow-ups are suggested this many days after the visit (plan 20).
const FOLLOW_UP_DAYS = 7;

const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00Z`).getTime() - new Date(`${from}T12:00:00Z`).getTime()) / 86_400_000);

// 17 Checkout (plan 20): staff, owners and admins finish a visit here. It shows the
// doctor's note (hidden when it can't be read), the fee and that it's due, and can book a
// follow-up with the same doctor in the same step. This screen is the confirmation.
export function CheckoutVisit({ id }: { id: string }) {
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
      <InnerScreen title={t("checkout.title")}>
        <Skeleton className="h-[220px] rounded-2xl" />
      </InnerScreen>
    );
  }
  return <Checkout booking={booking.data} />;
}

function Checkout({ booking }: { booking: Booking }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const note = useBookingNote(booking.id);
  const refresh = useRefreshBookings();
  const toast = useDoneToast();
  const [followUp, setFollowUp] = useState(false);
  const [dayChoice, setDayChoice] = useState<string | null>(null);
  const [sessionChoice, setSessionChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The visit is done but the follow-up failed: only the booking is left to retry.
  const [visitDone, setVisitDone] = useState(booking.status === "completed");
  const request = useRef<{ key: string; id: string } | null>(null);

  const tz = hospital.data?.time_zone ?? "Asia/Kolkata";
  const today = hospitalDay(tz);
  const last = hospital.data ? hospitalDay(tz, hospital.data.booking_window_days) : undefined;
  const visitDay = booking.session.session_date;
  const suggested = (() => {
    const day = addDays(visitDay, FOLLOW_UP_DAYS);
    return last && day > last ? last : day;
  })();
  const openings = useDoctorOpenings(member?.hospital_id, followUp ? suggested : undefined, last, hospitalTime(tz));
  const day = dayChoice ?? openings.data?.[booking.doctor_id]?.session_date ?? suggested;

  const days: DateChip[] = [];
  if (last) {
    for (let offset = 1; addDays(today, offset) <= last; offset += 1) {
      const key = addDays(today, offset);
      days.push({
        key,
        top: shortDay(t, key),
        middle: dayMonth(key, i18n.language),
        bottom: t("checkout.plusDays", { count: daysBetween(visitDay, key) }),
      });
    }
  }

  const sessions = useDoctorSessions(followUp ? booking.doctor_id : undefined, day, day);
  const open = (sessions.data ?? []).filter((session) => session.status !== "cancelled" && session.status !== "ended");
  const isFull = (session: (typeof open)[number]) => session.token_limit != null && session.booked >= session.token_limit;
  const chosen = open.find((session) => session.id === sessionChoice && !isFull(session)) ?? null;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!visitDone) {
        await markDone(booking.id);
        setVisitDone(true);
      }
      if (followUp && chosen) {
        const key = chosen.id;
        if (request.current?.key !== key) request.current = { key, id: randomUUID() };
        await bookAppointment(chosen.id, booking.patient_id, request.current.id, false, booking.id);
      }
      await refresh(booking.patient_id);
      toast(followUp && chosen ? t("checkout.doneWithFollowUp") : t("today.checkedOut"));
      router.back();
    } catch (caught) {
      setError(errorMessage(caught, t));
      void refresh(booking.patient_id);
    } finally {
      setBusy(false);
    }
  };

  const action = visitDone
    ? t("detail.bookFollowUp")
    : followUp
      ? t("checkout.checkoutAndFollowUp")
      : t("today.checkout");

  return (
    <InnerScreen
      title={t("checkout.title")}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={submit}
          isDisabled={busy || (followUp && !chosen) || (visitDone && !followUp)}
        >
          {busy ? <ButtonSpinner /> : <ButtonIcon as={followUp ? CalendarCheck : LogOut} />}
          <ButtonText>{action}</ButtonText>
        </Button>
      }
    >
      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("priority.booking")}
        </Text>
        <Card className="gap-0 px-4 py-3.5">
          <View className="flex-row items-center gap-3">
            <PatientIcon group={patientGroup(booking.patient.gender, ageOf(booking.patient))} />
            <View className="flex-1 gap-0.5">
              <Text variant="row-title" numberOfLines={2}>
                {booking.patient.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {patientLine(t, booking.patient)}
              </Text>
            </View>
            <TokenStub value={booking.token} notchClassName="bg-card" />
          </View>
          <View className="my-3 h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-3">
            <SpecialtyTile specialty={booking.doctor.specialty_code ?? ""} />
            <View className="flex-1 gap-0.5">
              <Text variant="label" numberOfLines={1}>
                {booking.doctor.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {[specialtyName(t, booking.doctor), booking.doctor.chamber ? t("doctor.chamber", { chamber: booking.doctor.chamber }) : null]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
          <View className="my-3 h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-2.5">
            <Icon as={Clock} size="sm" className="text-muted-foreground" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {`${t(`parts.${sessionPart(booking.session)}`)} · ${dayLabel(t, visitDay, today, i18n.language)} · ${timeRange(booking.session.start_time, booking.session.end_time)}`}
            </Text>
          </View>
        </Card>
      </View>

      {note.data ? (
        <View className="gap-2">
          <Text variant="section" accessibilityRole="header">
            {t("detail.doctorsNote")}
          </Text>
          <Card className="flex-row items-start gap-3 px-4 py-3.5">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-tint">
              <Icon as={NotebookPen} size="md" className="text-strong" />
            </View>
            <Text variant="body" className="flex-1">
              {note.data}
            </Text>
          </Card>
        </View>
      ) : null}

      {booking.doctor.consultation_fee != null ? (
        <View className="gap-2">
          <Text variant="section" accessibilityRole="header">
            {t("booking.consultationFee")}
          </Text>
          <Card className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-butter">
              <Icon as={IndianRupee} size="lg" className="text-butter-foreground" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text variant="label">{t("checkout.opd")}</Text>
              <Text variant="caption" className="text-muted-foreground">
                {t("checkout.collect")}
              </Text>
            </View>
            <View className="items-end gap-1">
              <Badge variant="butter">
                <BadgeText>{t("checkout.due")}</BadgeText>
              </Badge>
              <Text variant="section" className="text-strong">{`₹${formatFee(booking.doctor.consultation_fee)}`}</Text>
            </View>
          </Card>
        </View>
      ) : null}

      <Card className="px-4 py-3">
        <SwitchRow
          label={t("checkout.followUp")}
          helper={t("checkout.followUpHelp", { count: FOLLOW_UP_DAYS })}
          value={followUp}
          onValueChange={(on) => {
            setFollowUp(on);
            setDayChoice(null);
            setSessionChoice(null);
          }}
        />
      </Card>

      {followUp ? (
        <>
          <View className="gap-2">
            <Text variant="section" accessibilityRole="header">
              {t("checkout.followUpDate")}
            </Text>
            <DateChipStrip
              days={days}
              value={day}
              onChange={(key) => {
                setDayChoice(key);
                setSessionChoice(null);
              }}
              scrollTo={day}
            />
          </View>
          <View className="gap-2">
            <Text variant="section" accessibilityRole="header">
              {t("booking.session")}
            </Text>
            {sessions.isPending ? (
              <Skeleton className="h-[96px] rounded-[18px]" />
            ) : open.length === 0 ? (
              <Text variant="body" className="text-muted-foreground">
                {t("booking.noSessions")}
              </Text>
            ) : (
              open.map((session) => (
                <SessionOption
                  key={session.id}
                  session={session}
                  selected={session.id === chosen?.id}
                  onPress={() => setSessionChoice(session.id)}
                />
              ))
            )}
          </View>
        </>
      ) : null}

      {error ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{visitDone ? t("checkout.followUpFailed") : error}</NoticeTitle>
            {visitDone ? (
              <Text variant="body" className="text-rose-foreground">
                {error}
              </Text>
            ) : null}
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}
