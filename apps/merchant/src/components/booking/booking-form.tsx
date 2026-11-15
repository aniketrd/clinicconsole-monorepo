import { randomUUID } from "expo-crypto";
import { router, type Href } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import {
  bookingDays,
  dayLabel,
  formatFee,
  sessionLine,
  sessionPart,
} from "@/components/booking/booking-format";
import { SessionOption } from "@/components/booking/session-option";
import { dayDate, specialtyName } from "@/components/doctor/doctor-format";
import {
  Calendar,
  CalendarDays,
  CalendarPlus,
  CalendarSync,
  CalendarX2,
  CircleAlert,
  CircleX,
  ClipboardCheck,
  Clock,
  IndianRupee,
  Lock,
  Search,
  UserPlus,
  X,
} from "@/components/icons";
import {
  ageOf,
  formatPhone,
  matchesPatientQuery,
  parsePatientQuery,
  patientGroup,
  patientLine,
} from "@/components/patient/patient-format";
import { FamilyRow } from "@/components/patient/family-row";
import { WalkInSession } from "@/components/booking/walk-in-session";
import { InnerScreen } from "@/components/staff/inner-screen";
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import {
  DateTimePicker,
  DateTimePickerIcon,
  DateTimePickerTrigger,
} from "@/components/ui/date-time-picker";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import {
  Notice,
  NoticeBody,
  NoticeIcon,
  NoticeTitle,
} from "@/components/ui/notice";
import {
  ChoiceHeader,
  ChosenCard,
  Fold,
  OptionCard,
} from "@/components/ui/option-card";
import { PatientIcon, SpecialtyTile } from "@/components/ui/person-icon";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import {
  bookAppointment,
  findActiveBooking,
  rescheduleAppointment,
  useBookableDoctors,
  useDoctorOpenings,
  useRefreshBookings,
  type BookableDoctor,
  type Booking,
} from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useTodayBoard } from "@/hooks/use-today";
import { useTokenColors } from "@/hooks/use-token-colors";
import {
  hospitalDay,
  hospitalTime,
  useDoctorSessions,
  useHospitalSchedule,
} from "@/hooks/use-doctor";
import {
  usePatient,
  usePatientSearch,
  usePatientsOnPhone,
} from "@/hooks/use-patients";
import { AppError } from "@/lib/app-error";
import { errorMessage } from "@/lib/error-message";

type BookingFormProps = {
  // Where bookings open: "/bookings" (Bookings tab) or "/patients/booking" (Patients tab).
  root: string;
  // New Booking opened from Book on a patient (11, 11b, 19): that patient is chosen.
  patientId?: string;
  // Reschedule (12b): the booking being moved.
  booking?: Booking;
  // Walk In (12d, plan 18): this session today is locked in, and Book also checks in.
  walkInSessionId?: string;
  // Walk In from a board outside Today (plan 21): where New Patient returns to.
  walkInPath?: string;
  // Book Follow-up (10c, plan 20): the doctor is chosen, the booking links to the visit,
  // and the date opens 7 days after the visit's date.
  doctorId?: string;
  followUpOf?: string;
  followUpFrom?: string;
};

const toIsoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// 12 New Booking and 12b Reschedule: patient (or the current booking), doctor, date,
// session, fee, then Book or Reschedule. Book is retry-safe: one request id per
// patient + session, reused on retry.
export function BookingForm({
  root,
  patientId,
  booking,
  walkInSessionId,
  walkInPath,
  doctorId,
  followUpOf,
  followUpFrom,
}: BookingFormProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const hospital = useHospitalSchedule(hospitalId);
  const doctors = useBookableDoctors(hospitalId);
  const refresh = useRefreshBookings();
  const rescheduling = Boolean(booking);
  // Walk In: the session from the board, read from Today's query.
  const todayBoard = useTodayBoard(walkInSessionId ? hospitalId : undefined);
  const walkIn = walkInSessionId
    ? todayBoard.data?.find((session) => session.id === walkInSessionId)
    : undefined;
  const [muted] = useTokenColors(["--color-muted-foreground"]);

  // Patient (New Booking only), designs 12c and 12 (user, 14 Nov). Search by name, phone
  // or Patient ID (12c); tapping a card locks that patient (12): Book is enabled, and the
  // others on the same number show below with Add Someone. × clears the patient, and Book
  // waits again. Opened from Book on a patient, that patient starts locked.
  const [patientChoice, setPatientChoice] = useState<string | null>(
    rescheduling ? null : (patientId ?? null),
  );
  const chosen = usePatient(patientChoice ?? undefined);
  const others = usePatientsOnPhone(
    hospitalId,
    chosen.data?.phone,
    patientChoice ?? "",
  );
  const [text, setText] = useState("");
  const query = parsePatientQuery(text);
  const search = usePatientSearch(
    hospitalId,
    patientChoice ? { kind: "empty" } : query,
  );
  const active =
    !patientChoice && (query.kind === "phone" || query.kind === "search");
  // While typing, earlier matches narrow at once; the server's answer then replaces them.
  const found = !active
    ? []
    : search.stale
      ? (search.data ?? []).filter((patient) =>
          matchesPatientQuery(query, patient),
        )
      : (search.data ?? []);
  const chosenPatient =
    booking?.patient_id ?? (chosen.data ? chosen.data.id : null);
  const choose = (id: string | null) => {
    setPatientChoice(id);
    setText("");
  };

  // Date range: today to the end of the booking window.
  const tz = hospital.data?.time_zone;
  const today = tz ? hospitalDay(tz) : undefined;
  const last =
    tz && hospital.data
      ? hospitalDay(tz, hospital.data.booking_window_days)
      : undefined;
  const days =
    tz && hospital.data
      ? bookingDays(t, tz, hospital.data.booking_window_days, i18n.language)
      : [];
  const openings = useDoctorOpenings(
    hospitalId,
    today,
    last,
    tz ? hospitalTime(tz) : "00:00",
    booking?.session_id,
  );

  // Doctor (designs 12c, 12): cards show each doctor's next opening; those with none are
  // greyed and listed last. Choosing one locks it into a single card (× changes it). The
  // booking's doctor when rescheduling, or a hospital's only doctor, starts locked.
  // undefined = not touched yet (use those defaults); null = cleared with ×.
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorChoice, setDoctorChoice] = useState<string | null | undefined>(
    undefined,
  );
  const doctorList = doctors.data ?? [];
  const chosenDoctor = walkInSessionId
    ? (walkIn?.doctor_id ?? null)
    : doctorChoice === undefined
      ? (booking?.doctor_id ??
        doctorId ??
        (doctorList.length === 1 ? doctorList[0].id : null))
      : doctorChoice;
  const doctor = doctorList.find((item) => item.id === chosenDoctor);
  const needle = doctorSearch.trim().toLowerCase();
  const nextOf = (id: string) => openings.data?.[id];
  const shownDoctors = (
    needle
      ? doctorList.filter((item) =>
          `${item.full_name} ${specialtyName(t, item) ?? ""}`
            .toLowerCase()
            .includes(needle),
        )
      : doctorList
  )
    .slice()
    .sort((a, b) => Number(!nextOf(a.id)) - Number(!nextOf(b.id)));
  const openingLine = (id: string) => {
    const next = nextOf(id);
    if (!next || !today) return null;
    const when = `${dayLabel(t, next.session_date, today, i18n.language).split(",")[0]} · ${t(`parts.${sessionPart(next)}`)}`;
    return next.left == null
      ? when
      : t("booking.nextOpening", { when, left: next.left });
  };

  // Date: opens on the chosen doctor's next opening, else today.
  // A follow-up opens 7 days after the visit (inside the booking window).
  const [dayChoice, setDayChoice] = useState<string | null>(() => {
    if (!followUpFrom) return null;
    const date = new Date(`${followUpFrom}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 7);
    return date.toISOString().slice(0, 10);
  });
  const clampedChoice =
    dayChoice && last && dayChoice > last ? last : dayChoice;
  const day =
    clampedChoice ??
    (chosenDoctor ? nextOf(chosenDoctor)?.session_date : undefined) ??
    today;
  const chooseDoctor = (id: string | null) => {
    setDoctorChoice(id);
    setDayChoice(null);
    setSessionChoice(null);
    setDoctorSearch("");
  };

  // Sessions open for booking that day: not cancelled or ended, not over yet, and not
  // the one being moved from.
  const sessions = useDoctorSessions(chosenDoctor ?? undefined, day, day);
  const now = tz ? hospitalTime(tz) : "00:00";
  const open = (sessions.data ?? []).filter(
    (session) =>
      session.status !== "cancelled" &&
      session.status !== "ended" &&
      !(
        session.session_date === today && session.end_time.slice(0, 5) <= now
      ) &&
      session.id !== booking?.session_id,
  );
  const isFull = (session: (typeof open)[number]) =>
    session.token_limit != null && session.booked >= session.token_limit;
  const [sessionChoice, setSessionChoice] = useState<string | null>(null);
  const chosenSession =
    open.find((session) => session.id === sessionChoice && !isFull(session)) ??
    null;

  // One request id per patient + session, kept across retries of that attempt.
  const request = useRef<{ key: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  // 12e: Reschedule asks first, showing what moves (plan 20).
  const [confirmOpen, setConfirmOpen] = useState(false);

  const targetSession = walkInSessionId
    ? walkIn
      ? { id: walkIn.id }
      : null
    : chosenSession;
  const submit = async () => {
    if (!chosenPatient || !targetSession) return;
    const key = `${chosenPatient}|${targetSession.id}`;
    if (request.current?.key !== key)
      request.current = { key, id: randomUUID() };
    setBusy(true);
    setError(null);
    setDuplicateId(null);
    try {
      const row = booking
        ? await rescheduleAppointment(
            booking.id,
            targetSession.id,
            request.current.id,
          )
        : await bookAppointment(
            targetSession.id,
            chosenPatient,
            request.current.id,
            Boolean(walkInSessionId),
            followUpOf,
          );
      await refresh(chosenPatient);
      router.replace(`${root}/${row.id}?booked=1` as Href);
    } catch (caught) {
      const code = caught instanceof AppError ? caught.code : "unknown";
      if (code === "session_full") {
        setError(t("booking.justFilled"));
        setSessionChoice(null);
        void sessions.refetch();
        if (walkInSessionId) void todayBoard.refetch();
      } else if (code === "duplicate_booking") {
        setError(t("booking.alreadyBooked"));
        setDuplicateId(
          await findActiveBooking(targetSession.id, chosenPatient).catch(
            () => null,
          ),
        );
      } else {
        setError(errorMessage(caught, t));
      }
    } finally {
      setBusy(false);
    }
  };

  const newBookingPath = walkInSessionId
    ? (walkInPath ?? `/today/walk-in?session=${walkInSessionId}`)
    : root === "/bookings"
      ? "/bookings/new"
      : root === "/patients/booking"
        ? "/patients/book"
        : root.replace(/\/booking$/, "/new");
  const phone = query.kind === "phone" ? query.value : null;

  return (
    <InnerScreen
      title={
        rescheduling
          ? t("booking.reschedule")
          : walkInSessionId
            ? t("walkIn.title")
            : t("booking.newBooking")
      }
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={rescheduling ? () => setConfirmOpen(true) : submit}
          isDisabled={!chosenPatient || !targetSession || busy}
        >
          {busy ? (
            <ButtonSpinner />
          ) : (
            <ButtonIcon
              as={
                rescheduling
                  ? CalendarSync
                  : walkInSessionId
                    ? ClipboardCheck
                    : CalendarPlus
              }
            />
          )}
          <ButtonText>
            {rescheduling
              ? t("booking.reschedule")
              : walkInSessionId
                ? t("walkIn.bookAndCheckIn")
                : t("booking.book")}
          </ButtonText>
        </Button>
      }
    >
      {booking ? (
        <>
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
                {t("booking.releaseBody")}
              </Text>
            </View>
          </View>
          <Section title={t("booking.currentBooking")}>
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
              <View className="flex-row items-start gap-2.5">
                <Icon
                  as={Clock}
                  size="md"
                  className="mt-0.5 text-muted-foreground"
                />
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
        <View className="gap-2">
          <ChoiceHeader
            title={t("booking.patient")}
            chosen={Boolean(chosen.data)}
          />
          {patientChoice && chosen.data ? (
            <>
              <ChosenCard
                key={chosen.data.id}
                title={chosen.data.full_name}
                caption={patientLine(t, chosen.data)}
                leading={
                  <PatientIcon
                    group={patientGroup(chosen.data.gender, ageOf(chosen.data))}
                  />
                }
                onClear={() => choose(null)}
                clearLabel={t("booking.changePatient")}
              >
                <Text variant="caption" className="text-muted-foreground">
                  {formatPhone(chosen.data.phone)}
                </Text>
              </ChosenCard>
              {/* The others on the number as figure tiles (first name, age; one tap switches),
                  then + Add; the row stays, with only + Add, when no one else is on it (design 12). */}
              <Text variant="caption" className="mt-1 text-muted-foreground">
                {others.data && others.data.length > 0
                  ? t("booking.othersOn", {
                      phone: formatPhone(chosen.data.phone),
                    })
                  : t("booking.noOthersOn", {
                      phone: formatPhone(chosen.data.phone),
                    })}
              </Text>
              <FamilyRow
                others={others.data ?? []}
                onPick={(patient) => choose(patient.id)}
                onAdd={() =>
                  router.push(
                    `/patients/new?phone=${chosen.data?.phone}&then=${encodeURIComponent(newBookingPath)}` as Href,
                  )
                }
              />
            </>
          ) : patientChoice && chosen.isPending ? (
            <Skeleton className="h-[92px] rounded-xl" />
          ) : (
            <>
              <Input>
                {/* While a search runs the magnifier becomes a spinner in the same slot. */}
                {active && search.isFetching ? (
                  <View className="h-5 w-5 items-center justify-center">
                    <ActivityIndicator
                      size="small"
                      color={muted}
                      accessibilityLabel={t("patients.searching")}
                    />
                  </View>
                ) : (
                  <InputIcon as={Search} />
                )}
                <InputField
                  value={text}
                  onChangeText={setText}
                  placeholder={t("patients.search")}
                  accessibilityLabel={t("patients.search")}
                  autoCorrect={false}
                  autoComplete="off"
                />
                {text ? (
                  <InputSlot
                    onPress={() => setText("")}
                    accessibilityRole="button"
                    accessibilityLabel={t("patients.clearSearch")}
                  >
                    <Icon
                      as={CircleX}
                      size="md"
                      className="text-muted-foreground"
                    />
                  </InputSlot>
                ) : null}
              </Input>
              {active ? (
                search.isPending && !search.data ? (
                  <Skeleton className="h-[92px] rounded-xl" />
                ) : found.length === 0 ? (
                  <>
                    <Text variant="caption" className="text-muted-foreground">
                      {phone
                        ? t("patients.noOneOn", { phone: formatPhone(phone) })
                        : t("patients.noMatch")}
                    </Text>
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
                        <ButtonText>{t("patients.newPatient")}</ButtonText>
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Text variant="caption" className="text-muted-foreground">
                      {t("booking.matchingTap", {
                        query:
                          query.kind === "search"
                            ? query.value
                            : formatPhone(phone ?? ""),
                      })}
                    </Text>
                    {found.map((patient) => (
                      <Fold key={patient.id}>
                        <OptionCard
                          title={patient.full_name}
                          caption={patientLine(t, patient)}
                          titleLines={2}
                          selected={false}
                          onPress={() => choose(patient.id)}
                          leading={
                            <PatientIcon
                              group={patientGroup(
                                patient.gender,
                                ageOf(patient),
                              )}
                            />
                          }
                        >
                          <Text
                            variant="caption"
                            className="text-muted-foreground"
                          >
                            {formatPhone(patient.phone)}
                          </Text>
                        </OptionCard>
                      </Fold>
                    ))}
                  </>
                )
              ) : (
                <Text variant="caption" className="text-muted-foreground">
                  {query.kind === "short"
                    ? t("patients.keepTyping")
                    : t("booking.choosePatient")}
                </Text>
              )}
            </>
          )}
        </View>
      )}

      {walkInSessionId ? (
        <WalkInSession session={walkIn} loading={todayBoard.isLoading} />
      ) : null}

      {walkInSessionId ? null : (
        <View className="gap-2">
          <ChoiceHeader title={t("booking.doctor")} chosen={Boolean(doctor)} />
          {doctor ? (
            <ChosenCard
              key={doctor.id}
              title={doctor.full_name}
              caption={doctorCaption(t, doctor)}
              leading={
                <SpecialtyTile specialty={doctor.specialty_code ?? ""} />
              }
              onClear={
                rescheduling || doctorList.length > 1
                  ? () => chooseDoctor(null)
                  : undefined
              }
              clearLabel={t("booking.changeDoctor")}
            >
              <OpeningLine
                text={openingLine(doctor.id)}
                days={hospital.data?.booking_window_days ?? 0}
              />
            </ChosenCard>
          ) : (
            <>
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
                <Skeleton className="h-[92px] rounded-xl" />
              ) : shownDoctors.length === 0 ? (
                <Text variant="caption" className="text-muted-foreground">
                  {t("booking.noDoctors")}
                </Text>
              ) : (
                shownDoctors.map((item) => (
                  <Fold key={item.id}>
                    <OptionCard
                      title={item.full_name}
                      caption={doctorCaption(t, item)}
                      selected={false}
                      className={
                        openings.data && !nextOf(item.id)
                          ? "opacity-60"
                          : undefined
                      }
                      onPress={() => chooseDoctor(item.id)}
                      leading={
                        <SpecialtyTile specialty={item.specialty_code ?? ""} />
                      }
                    >
                      {openings.data ? (
                        <OpeningLine
                          text={openingLine(item.id)}
                          days={hospital.data?.booking_window_days ?? 0}
                        />
                      ) : null}
                    </OptionCard>
                  </Fold>
                ))
              )}
            </>
          )}
        </View>
      )}

      {!walkInSessionId && chosenDoctor && day && today && last ? (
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
                <DateTimePickerTrigger
                  variant="icon"
                  accessibilityLabel={t("booking.date")}
                  hitSlop={HIT_SLOP}
                >
                  <DateTimePickerIcon
                    as={CalendarDays}
                    className="text-foreground"
                  />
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
                const nextOpen = open
                  .slice(index + 1)
                  .find((later) => !isFull(later));
                return (
                  <SessionOption
                    key={session.id}
                    session={session}
                    selected={session.id === chosenSession?.id}
                    nextOpen={
                      nextOpen ? t(`parts.${sessionPart(nextOpen)}`) : undefined
                    }
                    onPress={() => setSessionChoice(session.id)}
                  />
                );
              })
            )}
          </Section>
        </>
      ) : null}

      {doctor?.consultation_fee != null ? (
        <FeeCard fee={doctor.consultation_fee} />
      ) : null}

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
      {booking && chosenSession && today ? (
        <ConfirmSheet
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title={t("booking.rescheduleConfirm", {
            name: booking.patient.full_name.split(/\s+/)[0],
            day: dayLabel(t, chosenSession.session_date, today, i18n.language),
          })}
          rows={[
            {
              leading: (
                <TokenStub value={booking.token} notchClassName="bg-tint-2" />
              ),
              title: sessionLine(t, booking.session, today, i18n.language),
              caption: booking.doctor.full_name,
              trailing: (
                <Badge variant="neutral">
                  <BadgeIcon as={CalendarSync} />
                  <BadgeText>{t("booking.moved")}</BadgeText>
                </Badge>
              ),
            },
            {
              leading: (
                <TokenStub
                  value={chosenSession.next_token}
                  notchClassName="bg-tint-2"
                />
              ),
              title: sessionLine(
                t,
                { ...chosenSession, block: null },
                today,
                i18n.language,
              ),
              caption: t("booking.newToken"),
              trailing: (
                <Badge variant="mint">
                  <BadgeText>{t("booking.newBadge")}</BadgeText>
                </Badge>
              ),
            },
          ]}
          error={error}
          action={{
            label: t("booking.reschedule"),
            icon: CalendarSync,
            busy,
            // Success leaves for the slip; a failure keeps the sheet open with the error.
            onPress: () => void submit(),
          }}
          cancel={{
            label: t("confirm.notYet"),
            onPress: () => setConfirmOpen(false),
          }}
        />
      ) : null}
    </InnerScreen>
  );
}

function doctorCaption(
  t: ReturnType<typeof useTranslation>["t"],
  doctor: BookableDoctor,
) {
  return [
    specialtyName(t, doctor),
    doctor.chamber ? t("doctor.chamber", { chamber: doctor.chamber }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

// A doctor's next opening: mint (available) with a calendar, or muted when none.
function OpeningLine({ text, days }: { text: string | null; days: number }) {
  const { t } = useTranslation();
  return (
    <View className="mt-1 flex-row items-center gap-1.5">
      <Icon
        as={Calendar}
        size="xs"
        className={text ? "text-mint-foreground" : "text-muted-foreground"}
      />
      <Text
        variant="caption"
        className={text ? "text-mint-foreground" : "text-muted-foreground"}
      >
        {text ?? t("booking.noOpenings", { n: days })}
      </Text>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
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
          <Text variant="label">
            {t("booking.opd", { fee: formatFee(fee) })}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {t("booking.paidAtDesk")}
          </Text>
        </View>
      </Card>
    </View>
  );
}
