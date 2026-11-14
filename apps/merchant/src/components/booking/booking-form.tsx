import { randomUUID } from "expo-crypto";
import { router, type Href } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { bookingDays, formatFee, sessionLine, sessionPart } from "@/components/booking/booking-format";
import { SessionOption } from "@/components/booking/session-option";
import { dayDate, specialtyName } from "@/components/doctor/doctor-format";
import {
  CalendarDays,
  CalendarPlus,
  CalendarSync,
  CalendarX2,
  CircleAlert,
  Clock,
  IndianRupee,
  Search,
  UserPlus,
} from "@/components/icons";
import { ageOf, formatPhone, matchesPatientQuery, parsePatientQuery, patientGroup, patientLine } from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import { DateTimePicker, DateTimePickerIcon, DateTimePickerTrigger } from "@/components/ui/date-time-picker";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { OptionCard } from "@/components/ui/option-card";
import { PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import {
  bookAppointment,
  findActiveBooking,
  rescheduleAppointment,
  useBookableDoctors,
  useRefreshBookings,
  type BookableDoctor,
  type Booking,
} from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useTokenColors } from "@/hooks/use-token-colors";
import { hospitalDay, hospitalTime, useDoctorSessions, useHospitalSchedule } from "@/hooks/use-doctor";
import { usePatient, usePatientSearch } from "@/hooks/use-patients";
import { AppError } from "@/lib/app-error";
import { errorMessage } from "@/lib/error-message";

type BookingFormProps = {
  // Where bookings open: "/bookings" (Bookings tab) or "/patients/booking" (Patients tab).
  root: string;
  // New Booking opened from Book on a patient (11, 11b, 19): that patient is chosen.
  patientId?: string;
  // Reschedule (12b): the booking being moved.
  booking?: Booking;
};

const toIsoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// 12 New Booking and 12b Reschedule: patient (or the current booking), doctor, date,
// session, fee, then Book or Reschedule. Book is retry-safe: one request id per
// patient + session, reused on retry.
export function BookingForm({ root, patientId, booking }: BookingFormProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const hospital = useHospitalSchedule(hospitalId);
  const doctors = useBookableDoctors(hospitalId);
  const refresh = useRefreshBookings();
  const rescheduling = Boolean(booking);
  const [muted] = useTokenColors(["--color-muted-foreground"]);

  // Patient (New Booking only). The search starts on the given patient's phone.
  const given = usePatient(rescheduling ? undefined : patientId);
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? given.data?.phone ?? "";
  const query = parsePatientQuery(text);
  const search = usePatientSearch(hospitalId, query);
  const [patientChoice, setPatientChoice] = useState<string | null>(null);
  // While typing, earlier matches narrow at once; the server's answer then replaces them.
  const found = search.stale
    ? (search.data ?? []).filter((patient) => matchesPatientQuery(query, patient))
    : (search.data ?? []);
  // A whole Patient ID typed in: its single exact match is chosen at once.
  const exact = query.kind === "search" && query.code ? found.filter((p) => p.patient_code === query.code) : [];
  const autoPatient = exact.length === 1 ? exact[0].id : (given.data?.id ?? null);
  const chosenPatient = booking?.patient_id ?? (found.some((p) => p.id === patientChoice) ? patientChoice : autoPatient);

  // Doctor: the booking's doctor when rescheduling, the only doctor when there is one.
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorChoice, setDoctorChoice] = useState<string | null>(null);
  const doctorList = doctors.data ?? [];
  const chosenDoctor =
    doctorChoice ?? booking?.doctor_id ?? (doctorList.length === 1 ? doctorList[0].id : null);
  const doctor = doctorList.find((item) => item.id === chosenDoctor);
  const needle = doctorSearch.trim().toLowerCase();
  const shownDoctors = needle
    ? doctorList.filter((item) =>
        `${item.full_name} ${specialtyName(t, item) ?? ""}`.toLowerCase().includes(needle),
      )
    : doctorList;

  // Date: today to the end of the booking window.
  const tz = hospital.data?.time_zone;
  const today = tz ? hospitalDay(tz) : undefined;
  const last = tz && hospital.data ? hospitalDay(tz, hospital.data.booking_window_days) : undefined;
  const [dayChoice, setDayChoice] = useState<string | null>(null);
  const day = dayChoice ?? today;
  const days = tz && hospital.data ? bookingDays(t, tz, hospital.data.booking_window_days, i18n.language) : [];

  // Sessions open for booking that day: not cancelled or ended, not over yet, and not
  // the one being moved from.
  const sessions = useDoctorSessions(chosenDoctor ?? undefined, day, day);
  const now = tz ? hospitalTime(tz) : "00:00";
  const open = (sessions.data ?? []).filter(
    (session) =>
      session.status !== "cancelled" &&
      session.status !== "ended" &&
      !(session.session_date === today && session.end_time.slice(0, 5) <= now) &&
      session.id !== booking?.session_id,
  );
  const isFull = (session: (typeof open)[number]) => session.token_limit != null && session.booked >= session.token_limit;
  const [sessionChoice, setSessionChoice] = useState<string | null>(null);
  const chosenSession = open.find((session) => session.id === sessionChoice && !isFull(session)) ?? null;

  // One request id per patient + session, kept across retries of that attempt.
  const request = useRef<{ key: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);

  const submit = async () => {
    if (!chosenPatient || !chosenSession) return;
    const key = `${chosenPatient}|${chosenSession.id}`;
    if (request.current?.key !== key) request.current = { key, id: randomUUID() };
    setBusy(true);
    setError(null);
    setDuplicateId(null);
    try {
      const row = booking
        ? await rescheduleAppointment(booking.id, chosenSession.id, request.current.id)
        : await bookAppointment(chosenSession.id, chosenPatient, request.current.id);
      await refresh(chosenPatient);
      router.replace(`${root}/${row.id}` as Href);
    } catch (caught) {
      const code = caught instanceof AppError ? caught.code : "unknown";
      if (code === "session_full") {
        setError(t("booking.justFilled"));
        setSessionChoice(null);
        void sessions.refetch();
      } else if (code === "duplicate_booking") {
        setError(t("booking.alreadyBooked"));
        setDuplicateId(await findActiveBooking(chosenSession.id, chosenPatient).catch(() => null));
      } else {
        setError(errorMessage(caught, t));
      }
    } finally {
      setBusy(false);
    }
  };

  const newBookingPath = root === "/bookings" ? "/bookings/new" : "/patients/book";
  const phone = query.kind === "phone" ? query.value : null;

  return (
    <InnerScreen
      title={rescheduling ? t("booking.reschedule") : t("booking.newBooking")}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={submit}
          isDisabled={!chosenPatient || !chosenSession || busy}
        >
          {busy ? <ButtonSpinner /> : <ButtonIcon as={rescheduling ? CalendarSync : CalendarPlus} />}
          <ButtonText>{rescheduling ? t("booking.reschedule") : t("booking.book")}</ButtonText>
        </Button>
      }
    >
      {booking ? (
        <>
          <View className="flex-row items-start gap-3 rounded-[18px] bg-butter px-4 py-3.5">
            <Icon as={CalendarX2} size="lg" className="mt-px text-butter-foreground" />
            <View className="flex-1">
              <Text variant="label" className="text-butter-foreground">
                {t("booking.releaseTitle", { token: booking.token })}
              </Text>
              <Text variant="body" className="text-butter-foreground">
                {t("booking.releaseBody")}
              </Text>
            </View>
          </View>
          <Section title={t("booking.currentBooking")}>
            <Card className="gap-0 px-4 py-3.5">
              <View className="flex-row items-center gap-3">
                <PatientIcon group={patientGroup(booking.patient.gender, ageOf(booking.patient))} />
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
              <View className="flex-row items-start gap-2.5">
                <Icon as={Clock} size="md" className="mt-0.5 text-muted-foreground" />
                <View className="flex-1">
                  <Text variant="label">{booking.doctor.full_name}</Text>
                  {today ? (
                    <Text variant="caption" className="text-muted-foreground">
                      {sessionLine(t, booking.session, today, i18n.language)}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Card>
          </Section>
        </>
      ) : (
        <Section title={t("booking.patient")}>
          <Input>
            {/* While a search runs the magnifier becomes a spinner in the same slot. */}
            {(query.kind === "search" || query.kind === "phone") && search.isFetching ? (
              <View className="h-5 w-5 items-center justify-center">
                <ActivityIndicator size="small" color={muted} accessibilityLabel={t("patients.searching")} />
              </View>
            ) : (
              <InputIcon as={Search} />
            )}
            <InputField
              value={text}
              onChangeText={setTyped}
              placeholder={t("patients.search")}
              accessibilityLabel={t("patients.search")}
              autoCorrect={false}
              autoComplete="off"
            />
          </Input>
          {query.kind === "phone" || query.kind === "search" ? (
            // No skeleton swap while typing (emil-design-eng).
            search.isPending && !search.data ? (
              <Skeleton className="h-[76px] rounded-xl" />
            ) : (
              <>
                {found.length > 0 ? (
                  <Text variant="caption" className="text-muted-foreground">
                    {phone
                      ? found.length === 1
                        ? t("booking.onePatientOnNumber")
                        : t("booking.patientsOnNumber", { n: found.length })
                      : found.length === 1
                        ? t("patients.oneMatch")
                        : t("patients.matches", { n: found.length })}
                  </Text>
                ) : null}
                {found.length === 0 ? (
                  <Text variant="caption" className="text-muted-foreground">
                    {phone ? t("patients.noOneOn", { phone: formatPhone(phone) }) : t("patients.noMatch")}
                  </Text>
                ) : null}
                {found.map((patient) => (
                  <OptionCard
                    key={patient.id}
                    title={patient.full_name}
                    caption={patientLine(t, patient)}
                    titleLines={2}
                    selected={patient.id === chosenPatient}
                    onPress={() => setPatientChoice(patient.id)}
                    leading={<PatientIcon group={patientGroup(patient.gender, ageOf(patient))} />}
                  />
                ))}
                {phone ? (
                  <Button
                    variant="add"
                    size="dock"
                    onPress={() =>
                      router.push(
                        `/patients/new?phone=${phone}&then=${encodeURIComponent(newBookingPath)}` as Href,
                      )
                    }
                  >
                    <ButtonIcon as={UserPlus} />
                    <ButtonText>{found.length ? t("patients.addOnNumber") : t("patients.newPatient")}</ButtonText>
                  </Button>
                ) : null}
              </>
            )
          ) : (
            <Text variant="caption" className="text-muted-foreground">
              {query.kind === "short" ? t("patients.keepTyping") : t("booking.choosePatient")}
            </Text>
          )}
        </Section>
      )}

      <Section title={t("booking.doctor")}>
        {doctorList.length > 3 ? (
          <Input>
            <InputIcon as={Search} />
            <InputField
              value={doctorSearch}
              onChangeText={setDoctorSearch}
              placeholder={t("booking.searchDoctor")}
              accessibilityLabel={t("booking.searchDoctor")}
              autoCorrect={false}
            />
          </Input>
        ) : null}
        {doctors.isPending ? (
          <Skeleton className="h-[76px] rounded-xl" />
        ) : shownDoctors.length === 0 ? (
          <Text variant="caption" className="text-muted-foreground">
            {t("booking.noDoctors")}
          </Text>
        ) : (
          shownDoctors.map((item) => (
            <OptionCard
              key={item.id}
              title={item.full_name}
              caption={doctorCaption(t, item)}
              selected={item.id === chosenDoctor}
              onPress={() => {
                setDoctorChoice(item.id);
                setSessionChoice(null);
              }}
              leading={<SpecialtyTile specialty={item.specialty_code ?? ""} />}
            />
          ))
        )}
      </Section>

      {chosenDoctor && day && today && last ? (
        <>
          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-3">
              <Text variant="section" accessibilityRole="header">
                {t("booking.date")}
              </Text>
              <DateTimePicker
                mode="date"
                value={dayDate(day)}
                minimumDate={dayDate(today)}
                maximumDate={dayDate(last)}
                onChange={(date) => {
                  if (!date) return;
                  setDayChoice(toIsoDay(date));
                  setSessionChoice(null);
                }}
                sheetTitle={t("booking.date")}
              >
                <DateTimePickerTrigger variant="icon" accessibilityLabel={t("booking.date")} hitSlop={HIT_SLOP}>
                  <DateTimePickerIcon as={CalendarDays} className="text-foreground" />
                </DateTimePickerTrigger>
              </DateTimePicker>
            </View>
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

          <Section title={t("booking.session")}>
            {sessions.isPending ? (
              <Skeleton className="h-[96px] rounded-[18px]" />
            ) : open.length === 0 ? (
              <Text variant="body" className="text-muted-foreground">
                {t("booking.noSessions")}
              </Text>
            ) : (
              open.map((session, index) => {
                const nextOpen = open.slice(index + 1).find((later) => !isFull(later));
                return (
                  <SessionOption
                    key={session.id}
                    session={session}
                    selected={session.id === chosenSession?.id}
                    nextOpen={nextOpen ? t(`parts.${sessionPart(nextOpen)}`) : undefined}
                    onPress={() => setSessionChoice(session.id)}
                  />
                );
              })
            )}
          </Section>
        </>
      ) : null}

      {doctor?.consultation_fee != null ? <FeeCard fee={doctor.consultation_fee} /> : null}

      {error ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{error}</NoticeTitle>
            {duplicateId ? (
              <Button
                variant="tonal"
                size="sm"
                className="mt-2 self-start"
                onPress={() => router.replace(`${root}/${duplicateId}` as Href)}
              >
                <ButtonText>{t("booking.openBooking")}</ButtonText>
              </Button>
            ) : null}
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}

function doctorCaption(t: ReturnType<typeof useTranslation>["t"], doctor: BookableDoctor) {
  return [specialtyName(t, doctor), doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : null]
    .filter(Boolean)
    .join(" · ");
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

// "OPD Consultation · ₹500 / Paid at the desk" (12, 13).
export function FeeCard({ fee }: { fee: number }) {
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <Text variant="section" accessibilityRole="header">
        {t("booking.consultationFee")}
      </Text>
      <Card className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-butter">
          <Icon as={IndianRupee} size="lg" className="text-butter-foreground" />
        </View>
        <View className="flex-1">
          <Text variant="label">{t("booking.opd", { fee: formatFee(fee) })}</Text>
          <Text variant="caption" className="text-muted-foreground">
            {t("booking.paidAtDesk")}
          </Text>
        </View>
      </Card>
    </View>
  );
}

