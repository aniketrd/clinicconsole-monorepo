import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { formatFee } from "@/components/booking/booking-format";
import { FeeCard } from "@/components/booking/fee-card";
import { dayDate } from "@/components/doctor/doctor-format";
import { Banknote, CircleQuestionMark, MessageSquareText, RotateCcw, Undo2 } from "@/components/icons";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { Icon } from "@/components/ui/icon";
import { ChoiceGroup } from "@/components/ui/option-card";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { TokenStub } from "@/components/ui/token-stub";
import { recordPayment, setFee, useRefreshBookings, voidPayment, type Booking } from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { errorMessage } from "@/lib/error-message";
import { formatDate } from "@/lib/format-date";

// set_fee accepts these (plans 24, 31): the desk can adjust a fee after the visit, and
// cancelled, no-show and not-seen bookings can take one (a cancellation fee).
const FEE_STATUSES = ["booked", "checked_in", "in_consultation", "skipped", "completed", "cancelled", "no_show", "not_seen"];
// Bookings that never became a visit.
const MISSED = ["cancelled", "no_show", "not_seen"];
type VoidReason = "mistake" | "refunded" | "other";
const NOTE_LIMIT = 140;

// The fee on Booking (10, plan 31): Due with Record Payment, ✓ Paid with Undo payment,
// No fee charged with Add fee, a cancellation fee, or Fee moved; and the two sheets.
export function BookingFee({ booking, timeZone, onError }: { booking: Booking; timeZone: string; onError: (message: string | null) => void }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const refresh = useRefreshBookings();
  const toast = useDoneToast();
  const [paying, setPaying] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [reason, setReason] = useState<VoidReason | null>(null);
  const [note, setNote] = useState("");
  const request = useRef<string | null>(null);

  const status = booking.status;
  const payment = booking.payment;
  const fee = booking.fee;
  const missed = MISSED.includes(status);
  const time = (iso: string) => hospitalTime(timeZone, new Date(iso));
  const amount = `₹${formatFee(fee ?? 0)}`;
  // When the booking ended without a visit: its last change to this status.
  const endedAt = [...(booking.events ?? [])].filter((event) => event.to_status === status).pop()?.at;
  const recorder = payment?.recorder?.full_name ?? "";
  // Undo: owners and admins any time; the person who recorded it on the same hospital day.
  const canUndo = Boolean(
    payment &&
      (member?.role === "owner" ||
        member?.role === "admin" ||
        (payment.recorded_by === member?.member_id &&
          hospitalDay(timeZone, 0, new Date(payment.recorded_at)) === hospitalDay(timeZone))),
  );

  const close = () => {
    setPaying(false);
    setUndoing(false);
    setSheetError(null);
    setReason(null);
    setNote("");
    request.current = null;
  };
  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setSheetError(null);
    try {
      await action();
      await refresh(booking.patient_id);
      close();
      toast(done);
    } catch (caught) {
      setSheetError(errorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  };

  // Rescheduled: the fee went with the booking.
  const none =
    status === "rescheduled"
      ? {
          title: t("fee.moved"),
          caption: booking.movedTo
            ? t("fee.movedTo", { day: formatDate(dayDate(booking.movedTo.session_date), i18n.language) })
            : t("fee.movedNoDay"),
        }
      : missed
        ? { title: t("fee.none"), caption: t(`fee.noneReason.${status}`) }
        : undefined;

  const caption = payment
    ? t("fee.paidCaption", { method: t(`fee.method.${payment.method}`), time: time(payment.recorded_at), name: recorder })
    : missed && endedAt
      ? t(`fee.when.${status}`, { time: time(endedAt) })
      : t("fee.doctorsFee", { name: booking.doctor.full_name });

  const footer = payment ? (
    canUndo ? (
      <Button variant="ghost" size="sm" className="self-start" hitSlop={HIT_SLOP} onPress={() => setUndoing(true)}>
        <ButtonIcon as={RotateCcw} />
        <ButtonText>{t("pay.undoLink")}</ButtonText>
      </Button>
    ) : null
  ) : fee ? (
    <Button variant="tonal" onPress={() => setPaying(true)}>
      <ButtonIcon as={Banknote} />
      <ButtonText>{t("pay.record")}</ButtonText>
    </Button>
  ) : null;

  const summary = {
    leading: <TokenStub value={booking.token} notchClassName="bg-tint-2" />,
    title: booking.patient.full_name,
  };

  return (
    <>
      <FeeCard
        fee={fee}
        doctorFee={booking.doctor.consultation_fee}
        doctorName={booking.doctor.full_name}
        editable={FEE_STATUSES.includes(status) && !payment}
        mode="save"
        badge={payment ? "paid" : fee ? "due" : undefined}
        title={missed ? t(`fee.title.${status}`) : undefined}
        caption={caption}
        footer={footer}
        none={none}
        onSave={async (next) => {
          try {
            await setFee(booking.id, next);
            await refresh(booking.patient_id);
            onError(null);
            toast(t("fee.saved"));
          } catch (caught) {
            onError(errorMessage(caught, t));
          }
        }}
      />

      {/* 10f: record a cash payment. Paid by lists the methods; cash is the only one for now. */}
      <ConfirmSheet
        isOpen={paying}
        onClose={close}
        title={t("pay.title")}
        sheet="recordPayment"
        rows={[{ ...summary, caption: missed ? t(`fee.title.${status}`) : t("checkout.opd"), trailing: <Text variant="section" className="text-strong">{amount}</Text> }]}
        field={
          <View className="gap-2">
            <SectionHeading section="paidBy" title={t("pay.paidBy")} />
            <Card className="min-h-14 flex-row items-center gap-3 px-4 py-3">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-butter">
                <Icon as={Banknote} size="sm" className="text-butter-foreground" />
              </View>
              <View className="flex-1 gap-0.5">
                <Text variant="label">{t("fee.method.cash")}</Text>
                <Text variant="caption" className="text-muted-foreground">
                  {t("pay.cashCaption")}
                </Text>
              </View>
            </Card>
          </View>
        }
        action={{
          label: t("pay.recordCash", { amount }),
          icon: Banknote,
          busy,
          onPress: () => {
            if (!fee) return;
            request.current ??= randomUUID();
            const id = request.current;
            void run(() => recordPayment(booking.id, fee, id), t("pay.recorded", { amount }));
          },
        }}
        cancel={{ label: t("pay.notNow"), onPress: close }}
        error={sheetError}
      />

      {/* 10g: undo a payment, with a reason; it stays in the booking's history. */}
      {payment ? (
        <ConfirmSheet
          isOpen={undoing}
          onClose={close}
          title={t("pay.undoTitle", { amount: `₹${formatFee(payment.amount)}`, method: t(`fee.method.${payment.method}`).toLowerCase() })}
          sheet="undoPayment"
          rows={[
            {
              ...summary,
              caption: t("pay.paidBy2", { time: time(payment.recorded_at), name: recorder }),
              trailing: (
                <Badge variant="butter">
                  <BadgeText>{t("pay.dueAgain")}</BadgeText>
                </Badge>
              ),
            },
          ]}
          field={
            <View className="gap-3">
              <ChoiceGroup<VoidReason>
                section="reason"
                title={t("pay.reason")}
                value={reason}
                onChange={setReason}
                clearLabel={t("booking.changeReason")}
                choices={(
                  [
                    { value: "mistake", icon: CircleQuestionMark },
                    { value: "refunded", icon: Undo2 },
                    { value: "other", icon: MessageSquareText },
                  ] as const
                ).map((item) => ({
                  value: item.value,
                  title: t(`pay.reasons.${item.value}`),
                  leading: (
                    <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-neutral">
                      <Icon as={item.icon} size="sm" className="h-[15px] w-[15px] text-neutral-foreground" />
                    </View>
                  ),
                }))}
              />
              {reason === "other" ? (
                <Textarea isDisabled={busy}>
                  <TextareaInput
                    value={note}
                    onChangeText={(text) => setNote(text.slice(0, NOTE_LIMIT))}
                    placeholder={t("pay.notePlaceholder")}
                    accessibilityLabel={t("booking.note")}
                  />
                </Textarea>
              ) : null}
              <Text variant="caption" className="text-muted-foreground">
                {t("pay.undoHint")}
              </Text>
            </View>
          }
          action={{
            label: t("pay.undo"),
            icon: RotateCcw,
            variant: "destructive",
            busy,
            disabled: !reason || (reason === "other" && !note.trim()),
            onPress: () => {
              if (!reason) return;
              void run(() => voidPayment(payment.id, reason, reason === "other" ? note.trim() : null), t("pay.undone"));
            },
          }}
          cancel={{ label: t("pay.keep"), onPress: close }}
          error={sheetError}
        />
      ) : null}
    </>
  );
}

