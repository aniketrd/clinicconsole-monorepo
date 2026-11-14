import * as Clipboard from "expo-clipboard";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";

import { FeeCard } from "@/components/booking/booking-form";
import { dayLabel, formatBookingCode, sessionPart } from "@/components/booking/booking-format";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { shareBooking } from "@/components/booking/share-booking";
import { specialtyName, timeRange } from "@/components/doctor/doctor-format";
import { CalendarDays, CalendarSync, CircleX, Copy, Phone, Send, UserCheck } from "@/components/icons";
import { ageOf, formatPhone, patientGroup, patientLine } from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { checkIn, useBooking, useRefreshBookings, type Booking } from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useHospitalSchedule } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { errorMessage } from "@/lib/error-message";
import { formatToken } from "@/lib/format-token";

// 13 Booked: the token slip for any booking, in any state. Bookings rows (28) and a
// patient's Visits (19) open it too until Booking detail (10) is built.
export function BookingView({ id, root }: { id: string; root: string }) {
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
      <InnerScreen title={t("booking.bookedTitle")}>
        <Skeleton className="h-[420px] rounded-2xl" />
      </InnerScreen>
    );
  }
  return <Slip booking={booking.data} root={root} />;
}

function Slip({ booking, root }: { booking: Booking; root: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const refresh = useRefreshBookings();
  const toast = useDoneToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tz = hospital.data?.time_zone;
  const today = tz ? hospitalDay(tz) : booking.session.session_date;
  const hospitalName = member?.hospital_name ?? "";
  const actionable = booking.status === "booked" || booking.status === "skipped";
  const sessionOpen =
    ["scheduled", "live", "paused"].includes(booking.session.status) &&
    booking.session.session_date === today &&
    (!tz || booking.session.end_time.slice(0, 5) > hospitalTime(tz));

  const doCheckIn = async () => {
    setBusy(true);
    setError(null);
    try {
      await checkIn(booking.id);
      await refresh(booking.patient_id);
      toast(t("booking.checkedIn"));
    } catch (caught) {
      setError(errorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(booking.patient.phone);
    toast(t("patients.copied"));
  };

  return (
    <InnerScreen
      title={t("booking.bookedTitle")}
      primary={
        <>
          <Button
            variant="primary"
            size="dock"
            onPress={() => shareBooking(i18n, booking, hospitalName, today, booking.status === "cancelled" ? "cancelled" : "slip")}
          >
            <ButtonIcon as={Send} />
            <ButtonText>{t("booking.notify")}</ButtonText>
          </Button>
          {actionable && sessionOpen ? (
            <Button variant="tonal" size="dock" onPress={doCheckIn} isDisabled={busy}>
              {busy ? <ButtonSpinner /> : <ButtonIcon as={UserCheck} />}
              <ButtonText>{t("booking.checkInNow")}</ButtonText>
            </Button>
          ) : null}
        </>
      }
      secondary={
        actionable ? (
          <>
            <Button
              variant="tonal"
              size="dock"
              className="flex-1"
              onPress={() => router.push(`${root}/${booking.id}/reschedule` as Href)}
              isDisabled={busy}
            >
              <ButtonIcon as={CalendarSync} />
              <ButtonText>{t("booking.reschedule")}</ButtonText>
            </Button>
            <Button
              variant="destructive"
              size="dock"
              className="flex-1"
              onPress={() => router.push(`${root}/${booking.id}/cancel` as Href)}
              isDisabled={busy}
            >
              <ButtonIcon as={CircleX} />
              <ButtonText>{t("booking.cancel")}</ButtonText>
            </Button>
          </>
        ) : undefined
      }
    >
      <View className="min-h-7 flex-row items-center justify-between gap-3">
        <Text variant="section" accessibilityRole="header">
          {t("booking.tokenSlip")}
        </Text>
        <BookingStatusBadge status={booking.status} confirmed />
      </View>

      <Card variant="focus" className="gap-0 overflow-hidden p-0">
        <View className="flex-row items-end justify-between gap-3 bg-tint px-[18px] pb-4 pt-[18px]">
          <View className="flex-1">
            <Text variant="caption" numberOfLines={1} className="text-strong">
              {hospitalName}
            </Text>
            <Text variant="caption" className="mt-2 text-muted-foreground">
              {t("token.label")}
            </Text>
            <Text variant="token-hero" className="text-strong">
              {formatToken(booking.token, i18n.language)}
            </Text>
          </View>
          <View className="items-end">
            <Text variant="caption" className="text-muted-foreground">
              {t("booking.bookingCode")}
            </Text>
            <Text variant="row-title">{formatBookingCode(booking.booking_code)}</Text>
          </View>
        </View>
        <View className="mx-3.5 border-t-2 border-dashed border-border" />
        <View className="gap-0 px-[18px] pb-4 pt-3.5">
          <SlipRow
            leading={<PatientIcon group={patientGroup(booking.patient.gender, ageOf(booking.patient))} />}
            title={booking.patient.full_name}
            caption={patientLine(t, booking.patient)}
          />
          <Divider />
          <SlipRow
            leading={<SpecialtyTile specialty={booking.doctor.specialty_code ?? ""} />}
            title={booking.doctor.full_name}
            caption={[
              specialtyName(t, booking.doctor),
              booking.doctor.chamber ? t("doctor.chamber", { chamber: booking.doctor.chamber }) : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <Divider />
          <SlipRow
            leading={
              <View className="h-12 w-12 items-center justify-center rounded-full bg-tint">
                <Icon as={CalendarDays} size="lg" className="text-strong" />
              </View>
            }
            title={dayLabel(t, booking.session.session_date, today, i18n.language)}
            caption={`${t(`parts.${sessionPart(booking.session)}`)} · ${timeRange(booking.session.start_time, booking.session.end_time)}`}
          />
        </View>
      </Card>

      {booking.movedTo ? (
        <Notice variant="info">
          <NoticeIcon as={CalendarSync} className="text-strong" />
          <NoticeBody>
            <NoticeTitle>
              {t("booking.movedTo", {
                when: `${dayLabel(t, booking.movedTo.session_date, today, i18n.language)} · ${t(`parts.${sessionPart(booking.movedTo)}`)}`,
              })}
            </NoticeTitle>
            <Button
              variant="tonal"
              size="sm"
              className="mt-2 self-start"
              onPress={() => router.replace(`${root}/${booking.movedTo?.id}` as Href)}
            >
              <ButtonText>{t("booking.openNew")}</ButtonText>
            </Button>
          </NoticeBody>
        </Notice>
      ) : null}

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
      </View>

      {booking.doctor.consultation_fee != null ? <FeeCard fee={booking.doctor.consultation_fee} /> : null}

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

function SlipRow({ leading, title, caption }: { leading: React.ReactNode; title: string; caption: string }) {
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

function Divider() {
  return <View className="my-3 h-[1.5px] bg-border" />;
}
