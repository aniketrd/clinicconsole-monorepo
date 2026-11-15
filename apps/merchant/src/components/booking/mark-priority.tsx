import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { specialtyName } from "@/components/doctor/doctor-format";
import {
  ArrowLeft,
  Check,
  CircleAlert,
  UsersRound,
  Zap,
} from "@/components/icons";
import {
  ageOf,
  patientGroup,
  patientLine,
} from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Icon } from "@/components/ui/icon";
import {
  Notice,
  NoticeBody,
  NoticeIcon,
  NoticeTitle,
} from "@/components/ui/notice";
import { ChoiceGroup } from "@/components/ui/option-card";
import {
  PatientIcon,
  PriorityTile,
  SpecialtyTile,
} from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { TokenStub } from "@/components/ui/token-stub";
import {
  markPriority,
  useBooking,
  useRefreshBookings,
} from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { summarise, useTodayBoard } from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";
import { formatToken } from "@/lib/format-token";

type Reason = "emergency" | "elderly" | "pregnancy" | "other";
const REASONS: Reason[] = ["emergency", "elderly", "pregnancy", "other"];
const NOTE_LIMIT = 140;

// 16 Mark Priority (plan 20): why this checked-in patient goes next. Other needs a note
// (the server refuses it without one). Queue and display update at once.
export function MarkPriority({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const booking = useBooking(id);
  const board = useTodayBoard(member?.hospital_id);
  const refresh = useRefreshBookings();
  const toast = useDoneToast();
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noteMissing, setNoteMissing] = useState(false);
  const noteInput = useRef<ComponentRef<typeof TextareaInput>>(null);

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
      <InnerScreen title={t("priority.title")}>
        <Skeleton className="h-[220px] rounded-2xl" />
      </InnerScreen>
    );
  }

  const data = booking.data;
  const token = formatToken(data.token, i18n.language);
  const live = board.data?.find((session) => session.id === data.session_id);
  const ahead = live
    ? summarise(live).callOrder.findIndex((row) => row.id === data.id)
    : -1;

  const submit = async () => {
    if (!reason) return;
    if (reason === "other" && !note.trim()) {
      setNoteMissing(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await markPriority(data.id, reason, note.trim() || null);
      await refresh(data.patient_id);
      toast(t("priority.done", { token }));
      router.back();
    } catch (caught) {
      setError(errorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <InnerScreen
      title={t("priority.title")}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={submit}
          isDisabled={!reason || busy}
        >
          {busy ? <ButtonSpinner /> : <ButtonIcon as={Zap} />}
          <ButtonText>{t("priority.prioritize")}</ButtonText>
        </Button>
      }
      secondary={
        <Button
          variant="tonal"
          size="dock"
          className="flex-1"
          onPress={() => router.back()}
        >
          <ButtonIcon as={ArrowLeft} />
          <ButtonText>{t("priority.keepOrder")}</ButtonText>
        </Button>
      }
    >
      <Notice variant="warning">
        <NoticeIcon as={Zap} />
        <NoticeBody>
          <NoticeTitle>{t("priority.goesNext", { token })}</NoticeTitle>
          <Text variant="body" className="text-butter-foreground">
            {t("priority.goesNextBody")}
          </Text>
        </NoticeBody>
      </Notice>

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("priority.booking")}
        </Text>
        <Card className="gap-0 px-4 py-3.5">
          <View className="flex-row items-center gap-3">
            <PatientIcon
              group={patientGroup(data.patient.gender, ageOf(data.patient))}
            />
            <View className="flex-1 gap-0.5">
              <Text variant="row-title" numberOfLines={2}>
                {data.patient.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {patientLine(t, data.patient)}
              </Text>
            </View>
            <TokenStub value={data.token} notchClassName="bg-card" />
          </View>
          <View className="my-3 h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-3">
            <SpecialtyTile specialty={data.doctor.specialty_code ?? ""} />
            <View className="flex-1 gap-0.5">
              <Text variant="label" numberOfLines={1}>
                {data.doctor.full_name}
              </Text>
              <Text variant="caption" className="text-muted-foreground">
                {[
                  specialtyName(t, data.doctor),
                  data.doctor.chamber
                    ? t("doctor.chamber", { chamber: data.doctor.chamber })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
          <View className="my-3 h-[1.5px] bg-border" />
          <View className="flex-row items-center gap-2.5">
            <Icon as={UsersRound} size="sm" className="text-muted-foreground" />
            <Text variant="body" className="flex-1">
              {ahead >= 0 ? t("priority.aheadNow", { count: ahead }) : ""}
            </Text>
            <Badge variant="mint">
              <BadgeIcon as={Check} />
              <BadgeText>{t("enums.appointment_status.checked_in")}</BadgeText>
            </Badge>
          </View>
        </Card>
      </View>

      {/* Choose, then lock (16, 16b): nothing starts chosen; Other needs the note, so it focuses it. */}
      <ChoiceGroup
        title={t("priority.reason")}
        value={reason}
        onChange={(value) => {
          setReason(value);
          setNoteMissing(false);
          if (value === "other")
            setTimeout(() => (noteInput.current as { focus?: () => void } | null)?.focus?.(), 220);
        }}
        clearLabel={t("priority.changeReason")}
        choices={REASONS.map((value) => ({
          value,
          title: t(`priority.reasons.${value}`),
          leading:
            value === "elderly" ? (
              <PatientIcon group="senior" size="xs" />
            ) : (
              <PriorityTile reason={value} size="xs" />
            ),
        }))}
      />

      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <Text variant="section" accessibilityRole="header">
            {t("priority.note")}
          </Text>
          <Text
            variant="caption"
            className="text-muted-foreground"
          >{`${note.length}/${NOTE_LIMIT}`}</Text>
        </View>
        <Textarea isInvalid={noteMissing}>
          <TextareaInput
            ref={noteInput}
            value={note}
            onChangeText={(text) => {
              setNote(text);
              if (text.trim()) setNoteMissing(false);
            }}
            maxLength={NOTE_LIMIT}
            placeholder={t("priority.notePlaceholder")}
            accessibilityLabel={t("priority.note")}
          />
        </Textarea>
        {noteMissing ? <FieldError message="priority.noteRequired" /> : null}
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
