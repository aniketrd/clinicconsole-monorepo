import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { sessionLine, sessionPart } from "@/components/booking/booking-format";
import { shareBooking } from "@/components/booking/share-booking";
import { specialtyName } from "@/components/doctor/doctor-format";
import {
  ArrowLeft,
  CalendarX2,
  CircleAlert,
  CircleX,
  Clock,
  Copy,
  Ellipsis,
  UserX,
  type LucideIcon,
} from "@/components/icons";
import {
  ageOf,
  patientGroup,
  patientLine,
} from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  Notice,
  NoticeBody,
  NoticeIcon,
  NoticeTitle,
} from "@/components/ui/notice";
import { ChoiceGroup } from "@/components/ui/option-card";
import { PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { TokenStub } from "@/components/ui/token-stub";
import {
  cancelAppointment,
  useBooking,
  useRefreshBookings,
  type Booking,
} from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, useHospitalSchedule } from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";

type Reason = "patient_request" | "doctor_unavailable" | "duplicate" | "other";

// Reason tiles from 15: peach person, rose calendar, sky copy, neutral more.
const REASONS: { code: Reason; icon: LucideIcon; tile: string; ink: string }[] =
  [
    {
      code: "patient_request",
      icon: UserX,
      tile: "bg-tint",
      ink: "text-strong",
    },
    {
      code: "doctor_unavailable",
      icon: CalendarX2,
      tile: "bg-rose",
      ink: "text-rose-foreground",
    },
    {
      code: "duplicate",
      icon: Copy,
      tile: "bg-sky",
      ink: "text-sky-foreground",
    },
    {
      code: "other",
      icon: Ellipsis,
      tile: "bg-tonal",
      ink: "text-muted-foreground",
    },
  ];

const NOTE_LIMIT = 140;

// 15 Cancel Booking (15, 15b): the booking, a reason (chosen, then locked), an optional note, Notify patient, then
// Cancel Booking or Keep Booking. Afterwards the slip (13) shows Cancelled.
export function CancelBooking({ id, root }: { id: string; root: string }) {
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
      <InnerScreen title={t("booking.cancelTitle")}>
        <Skeleton className="h-[300px] rounded-2xl" />
      </InnerScreen>
    );
  }
  return <CancelForm booking={booking.data} root={root} />;
}

function CancelForm({ booking, root }: { booking: Booking; root: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const refresh = useRefreshBookings();
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = hospital.data
    ? hospitalDay(hospital.data.time_zone)
    : booking.session.session_date;

  const leave = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(`${root}/${booking.id}` as Href);

  const confirm = async () => {
    if (!reason) return;
    setBusy(true);
    setError(null);
    try {
      await cancelAppointment(booking.id, reason, note.trim() || null);
      await refresh(booking.patient_id);
      if (notify)
        await shareBooking(
          i18n,
          booking,
          member?.hospital_name ?? "",
          today,
          "cancelled",
        );
      leave();
    } catch (caught) {
      setError(errorMessage(caught, t));
      setBusy(false);
    }
  };

  return (
    <InnerScreen
      title={t("booking.cancelTitle")}
      primary={
        <Button
          variant="destructive"
          size="dock"
          onPress={confirm}
          isDisabled={!reason || busy}
        >
          {busy ? <ButtonSpinner /> : <ButtonIcon as={CircleX} />}
          <ButtonText>{t("booking.cancelBooking")}</ButtonText>
        </Button>
      }
      secondary={
        <Button
          variant="tonal"
          size="dock"
          className="flex-1"
          onPress={leave}
          isDisabled={busy}
        >
          <ButtonIcon as={ArrowLeft} />
          <ButtonText>{t("booking.keepBooking")}</ButtonText>
        </Button>
      }
    >
      <View className="flex-row items-start gap-3 rounded-[18px] bg-butter px-4 py-3.5">
        <Icon
          as={CalendarX2}
          size="lg"
          className="mt-px text-butter-foreground"
        />
        <View className="flex-1">
          <Text variant="label" className="text-butter-foreground">
            {t("booking.releaseTitle", { token: booking.token })}
          </Text>
          <Text variant="body" className="text-butter-foreground">
            {t("booking.cancelBody", {
              part: t(`parts.${sessionPart(booking.session)}`),
            })}
          </Text>
        </View>
      </View>

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("booking.bookingSection")}
        </Text>
        <Card className="gap-0 px-4 py-3.5">
          <View className="flex-row items-center gap-3">
            <PatientIcon
              group={patientGroup(
                booking.patient.gender,
                ageOf(booking.patient),
              )}
            />
            <View className="flex-1">
              <Text variant="row-title" numberOfLines={2}>
                {booking.patient.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {patientLine(t, booking.patient)}
              </Text>
            </View>
            <TokenStub value={booking.token} />
          </View>
          <View className="my-3 h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-3">
            <SpecialtyTile specialty={booking.doctor.specialty_code ?? ""} />
            <View className="flex-1">
              <Text variant="label">{booking.doctor.full_name}</Text>
              <Text variant="caption" className="text-muted-foreground">
                {[
                  specialtyName(t, booking.doctor),
                  booking.doctor.chamber
                    ? t("doctor.chamber", { chamber: booking.doctor.chamber })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
          <View className="my-3 h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-2.5">
            <Icon as={Clock} size="md" className="text-muted-foreground" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {sessionLine(t, booking.session, today, i18n.language)}
            </Text>
          </View>
        </Card>
      </View>

      {/* Choose, then lock (15, 15b): nothing starts chosen; the list folds to the reason. */}
      <ChoiceGroup
        title={t("booking.reason")}
        value={reason}
        onChange={setReason}
        clearLabel={t("booking.changeReason")}
        choices={REASONS.map((item) => ({
          value: item.code,
          title: t(`booking.reasons.${item.code}.title`),
          leading: (
            <View
              className={`h-[30px] w-[30px] items-center justify-center rounded-full ${item.tile}`}
            >
              <Icon
                as={item.icon}
                size="sm"
                className={`h-[15px] w-[15px] ${item.ink}`}
              />
            </View>
          ),
        }))}
      />

      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="section" accessibilityRole="header">
            {t("booking.note")}
          </Text>
          <Text
            variant="caption"
            className="text-muted-foreground"
          >{`${note.length}/${NOTE_LIMIT}`}</Text>
        </View>
        <Textarea isDisabled={busy}>
          <TextareaInput
            value={note}
            onChangeText={setNote}
            maxLength={NOTE_LIMIT}
            placeholder={t("booking.notePlaceholder")}
            accessibilityLabel={t("booking.note")}
          />
        </Textarea>
      </View>

      <Card>
        <SwitchRow
          label={t("booking.notifySwitch")}
          helper={t("booking.notifyCaption")}
          value={notify}
          onValueChange={setNotify}
          disabled={busy}
        />
      </Card>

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
