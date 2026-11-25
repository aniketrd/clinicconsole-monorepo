import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { FeeCard } from "@/components/booking/fee-card";
import { SessionOption } from "@/components/booking/session-option";
import { dayMonth, shortDay } from "@/components/doctor/doctor-format";
import { CalendarCheck, CircleAlert, LogOut, Megaphone, TriangleAlert } from "@/components/icons";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { StatusScreen } from "@/components/system/status-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip, type DateChip } from "@/components/ui/date-chip-strip";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { SwitchRow } from "@/components/ui/switch";
import { SectionHeading, SheetTitle } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { TokenStub } from "@/components/ui/token-stub";
import {
  bookAppointment,
  recordPayment,
  setFee,
  useBooking,
  useBookingNote,
  useDoctorOpenings,
  useRefreshBookings,
  type Booking,
} from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, hospitalTime, useDoctorForMember, useDoctorSessions, useHospitalSchedule } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { callNext, markDone, saveNote, summarise, useBoardSession, useMinuteTick } from "@/hooks/use-today";
import { todayBoardKey } from "@/lib/data-keys";
import { AppError } from "@/lib/app-error";
import { errorMessage } from "@/lib/error-message";
import { formatToken } from "@/lib/format-token";
import { useNoteDraft } from "@/stores/note-draft";

// Follow-ups are suggested this many days after the visit (plan 20).
const FOLLOW_UP_DAYS = 7;
// The note's limit in the database (note_save).
const NOTE_LIMIT = 2000;
const ARM_MS = 250;

const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00Z`).getTime() - new Date(`${from}T12:00:00Z`).getTime()) / 86_400_000);

// 17 / 17b Checkout sheet (plans 20, 23): every way a visit ends comes here, for every
// role. A form sheet over the queue: the doctor's note (the session's doctor edits it;
// others read it), the fee due and Book follow-up. ?next=1 (Call Next with someone with
// the doctor) also calls the next patient. This sheet is the confirmation.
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
      <View className="flex-1 gap-3 bg-background px-4 pt-7">
        <Skeleton className="h-[72px] rounded-2xl" />
        <Skeleton className="h-[220px] rounded-2xl" />
      </View>
    );
  }
  return <Checkout booking={booking.data} />;
}

function Checkout({ booking }: { booking: Booking }) {
  const { t, i18n } = useTranslation();
  const { next: nextParam } = useLocalSearchParams<{ next?: string }>();
  const queryClient = useQueryClient();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const doctor = useDoctorForMember(member?.member_id);
  const note = useBookingNote(booking.id);
  // Only the session's own doctor writes the note (note_save allows only them).
  const isDoctor = Boolean(doctor.data?.id) && doctor.data?.id === booking.doctor_id;
  const draft = useNoteDraft((state) => state.drafts[booking.id]);
  const setDraft = useNoteDraft((state) => state.setDraft);
  const clearDraft = useNoteDraft((state) => state.clearDraft);
  const noteText = draft ?? note.data ?? "";
  // Call next mode: the session's next patient, from the live board.
  const callMode = nextParam === "1";
  const live = useBoardSession(member?.hospital_id, callMode ? booking.session_id : undefined);
  const summary = live.data ? summarise(live.data) : null;
  const nextUp = callMode ? (summary?.callOrder[0] ?? null) : null;
  // "Call token N next" (plan 30): on each time the sheet opens; off checks out only, so the
  // session can be paused after. `next` is who gets called.
  const [callOn, setCallOn] = useState(true);
  const next = callOn ? nextUp : null;
  // Like ConfirmSheet: taps on the action count only once the sheet has come up.
  const armed = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      armed.current = true;
    }, ARM_MS);
    return () => clearTimeout(timer);
  }, []);
  const now = useMinuteTick();
  const refresh = useRefreshBookings();
  const toast = useDoneToast();
  const [followUp, setFollowUp] = useState(false);
  const [fee, setFeeValue] = useState<number | null>(booking.fee);
  // "Paid in cash" (plan 31): on each time; recorded with checkout. One request id per sheet,
  // so a retry after an error can't record twice.
  const [paidCash, setPaidCash] = useState(true);
  const payRequest = useRef<string | null>(null);
  const [dayChoice, setDayChoice] = useState<string | null>(null);
  const [sessionChoice, setSessionChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The visit is done but the follow-up failed: only the booking is left to retry.
  const [visitDone, setVisitDone] = useState(booking.status === "completed");
  const request = useRef<{ key: string; id: string } | null>(null);

  const tz = hospital.data?.time_zone ?? "Asia/Kolkata";
  const canPayCash = !visitDone && !booking.payment && Boolean(fee);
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

  const token = (value: number) => formatToken(value, i18n.language);
  const submit = async () => {
    if (!armed.current) return;
    setBusy(true);
    setError(null);
    try {
      if (!visitDone) {
        if (fee !== booking.fee) await setFee(booking.id, fee);
        const text = noteText.trim();
        if (isDoctor && text && text !== (note.data ?? "").trim()) await saveNote(booking.id, text);
        if (canPayCash && paidCash && fee) {
          payRequest.current ??= randomUUID();
          await recordPayment(booking.id, fee, payRequest.current);
        }
        if (callMode && callOn) {
          // call_next finishes whoever is with the doctor: only when that is still this visit.
          const current = live.data ? summarise(live.data).nowServing : null;
          if (current?.id !== booking.id) throw new AppError("status_changed");
          await callNext(booking.session_id);
        } else {
          await markDone(booking.id);
        }
        setVisitDone(true);
        clearDraft(booking.id);
      }
      if (followUp && chosen) {
        const key = chosen.id;
        if (request.current?.key !== key) request.current = { key, id: randomUUID() };
        await bookAppointment(chosen.id, booking.patient_id, request.current.id, false, booking.id);
      }
      await refresh(booking.patient_id);
      void queryClient.invalidateQueries({ queryKey: todayBoardKey(member?.hospital_id) });
      toast(
        followUp && chosen
          ? t("checkout.doneWithFollowUp")
          : next
            ? t("myQueue.called", { done: token(booking.token), next: token(next.token) })
            : t("today.checkedOut"),
      );
      router.back();
    } catch (caught) {
      setError(errorMessage(caught, t));
      void refresh(booking.patient_id);
      void queryClient.invalidateQueries({ queryKey: todayBoardKey(member?.hospital_id) });
    } finally {
      setBusy(false);
    }
  };

  const base = visitDone ? t("detail.bookFollowUp") : followUp ? t("checkout.checkoutAndFollowUp") : t("today.checkout");
  const action = next && !visitDone ? t("checkout.andCall", { action: base, next: token(next.token) }) : base;
  const missingNote = isDoctor && !noteText.trim() && !visitDone;
  const age = ageGender(t, booking.patient.gender, ageOf(booking.patient));
  const withYou = booking.called_at
    ? Math.max(1, Math.round((now.getTime() - new Date(booking.called_at).getTime()) / 60_000))
    : null;
  const caption = isDoctor
    ? withYou
      ? `${age} · ${t("checkout.withYou", { count: withYou })}`
      : age
    : `${age} · ${booking.doctor.full_name}`;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-3 px-4 pb-10 pt-7"
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-0.5">
        <SheetTitle title={t("checkout.sheetTitle", { token: token(booking.token) })} sheet="checkout" />
        {next ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("checkout.thenCalled", { next: token(next.token) })}
          </Text>
        ) : nextUp && !visitDone ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("checkout.nobodyCalled")}
          </Text>
        ) : null}
      </View>

      <View className="flex-row items-center gap-3 rounded-2xl bg-tint-2 px-3.5 py-2.5">
        <TokenStub value={booking.token} now notchClassName="bg-tint-2" />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title" numberOfLines={2}>
            {booking.patient.full_name}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {caption}
          </Text>
        </View>
      </View>


      {isDoctor && !visitDone ? (
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <SectionHeading section="doctorsNote" title={t("detail.doctorsNote")} />
            <Text variant="caption" className="text-muted-foreground">{`${noteText.length}/${NOTE_LIMIT}`}</Text>
          </View>
          <Textarea isDisabled={busy}>
            <TextareaInput
              value={noteText}
              onChangeText={(text) => setDraft(booking.id, text)}
              maxLength={NOTE_LIMIT}
              placeholder={t("myQueue.notePlaceholder")}
              accessibilityLabel={t("detail.doctorsNote")}
            />
          </Textarea>
          {missingNote ? (
            <Notice variant="warning">
              <NoticeIcon as={TriangleAlert} />
              <NoticeBody>
                <NoticeTitle>{t("confirm.noNoteTitle", { name: booking.patient.full_name.split(/\s+/)[0] })}</NoticeTitle>
                <Text variant="body" className="text-butter-foreground">
                  {t("checkout.noNoteBody")}
                </Text>
              </NoticeBody>
            </Notice>
          ) : null}
        </View>
      ) : note.data ? (
        <View className="gap-2">
          <SectionHeading section="doctorsNote" title={t("detail.doctorsNote")} />
          <View className="rounded-2xl bg-selected-fill px-3.5 py-3">
            <Text variant="body">{note.data}</Text>
          </View>
        </View>
      ) : null}

      {/* Fee per visit (plan 24): saved with Checkout. Every role changes it until the visit is done
          or paid; Paid in cash records the payment with checkout (plan 31). */}
      <FeeCard
        fee={fee}
        doctorFee={booking.doctor.consultation_fee}
        doctorName={booking.doctor.full_name}
        editable={!visitDone && !booking.payment}
        mode="form"
        onChange={setFeeValue}
        badge={booking.payment ? "paid" : "due"}
        caption={
          booking.payment
            ? t("fee.paidCaption", {
                method: t(`fee.method.${booking.payment.method}`),
                time: hospitalTime(tz, new Date(booking.payment.recorded_at)),
                name: booking.payment.recorder?.full_name ?? "",
              })
            : undefined
        }
        footer={
          canPayCash ? (
            <View className="border-t border-border pt-1">
              <SwitchRow
                label={t("checkout.paidCash")}
                helper={t("checkout.paidCashHelp")}
                value={paidCash}
                onValueChange={setPaidCash}
              />
            </View>
          ) : null
        }
      />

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
            <SectionHeading section="followUpDate" title={t("checkout.followUpDate")} />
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
            <SectionHeading section="session" title={t("booking.session")} />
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

      {nextUp && !visitDone ? (
        <Card className="px-3 py-2.5">
          <SwitchRow
            leading={<TokenStub value={nextUp.token} notchClassName="bg-card" />}
            label={t("checkout.callNextSwitch", { token: token(nextUp.token) })}
            helper={`${nextUp.patient.full_name} · ${ageGender(t, nextUp.patient.gender, ageOf(nextUp.patient))}`}
            value={callOn}
            onValueChange={setCallOn}
          />
        </Card>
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

      <View className="mt-1 gap-2">
        <Button
          variant="primary"
          size="dock"
          onPress={submit}
          isDisabled={busy || (followUp && !chosen) || (visitDone && !followUp)}
        >
          {busy ? <ButtonSpinner /> : <ButtonIcon as={followUp ? CalendarCheck : next ? Megaphone : LogOut} />}
          <ButtonText>{action}</ButtonText>
        </Button>
        <Button variant="tonal" size="dock" onPress={() => router.back()} isDisabled={busy}>
          <ButtonText>{t("checkout.notYet")}</ButtonText>
        </Button>
      </View>
    </ScrollView>
  );
}
