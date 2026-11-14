import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, ScrollView, View } from "react-native";

import { bookingDays, sessionPart } from "@/components/booking/booking-format";
import { BookingRow } from "@/components/booking/booking-row";
import { timeRange } from "@/components/doctor/doctor-format";
import { ChevronDown, CircleX, Search } from "@/components/icons";
import { parsePatientQuery } from "@/components/patient/patient-format";
import { AppHeader } from "@/components/ui/app-header";
import { Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, ChipRow } from "@/components/ui/chip";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { SpecialtyTile } from "@/components/ui/person-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useDayBookings, type DayBooking, type DayBookingSession } from "@/hooks/use-booking";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, useHospitalSchedule } from "@/hooks/use-doctor";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { useTokenColors } from "@/hooks/use-token-colors";
import { errorMessage } from "@/lib/error-message";
import { todayTopic } from "@/lib/topics";

const FIRST_ROWS = 5;

// 28 Bookings: a day's bookings by session, in token order. Date chips, the patient
// search, doctor chips with counts; rows open the slip (13); + opens New Booking (12).
// Every booking change in the hospital arrives on the today topic and refetches.
export function BookingsScreen() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const hospital = useHospitalSchedule(hospitalId);
  const tz = hospital.data?.time_zone;
  const today = tz ? hospitalDay(tz) : undefined;
  // ?date=YYYY-MM-DD opens on that day.
  const params = useLocalSearchParams<{ date?: string }>();
  const [dayChoice, setDayChoice] = useState<string | null>(
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : null,
  );
  const day = dayChoice ?? today;
  const bookings = useDayBookings(hospitalId, day);
  const [text, setText] = useState("");
  const [doctorFilter, setDoctorFilter] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [strong] = useTokenColors(["--color-strong"]);

  useLiveUpdates(hospitalId ? todayTopic(hospitalId) : null, [["bookings", hospitalId]]);

  const days = tz && hospital.data ? bookingDays(t, tz, hospital.data.booking_window_days, i18n.language) : [];
  const sessions = bookings.data ?? [];

  // The search narrows to one patient by phone or Patient ID once complete.
  const query = parsePatientQuery(text);
  const matches = (row: DayBooking) =>
    query.kind === "phone"
      ? row.patient.phone === query.value
      : query.kind === "id"
        ? row.patient.patient_code === query.value
        : true;

  const doctors = new Map<string, { name: string; count: number }>();
  for (const session of sessions) {
    const entry = doctors.get(session.doctor_id) ?? { name: session.doctor.full_name, count: 0 };
    entry.count += session.booked;
    doctors.set(session.doctor_id, entry);
  }
  const total = sessions.reduce((sum, session) => sum + session.booked, 0);

  const shown = sessions
    .filter((session) => !doctorFilter || session.doctor_id === doctorFilter)
    .map((session) => ({ ...session, rows: session.appointments.filter(matches) }))
    .filter((session) => session.rows.length > 0);

  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="tab"
        hospitalName={member?.hospital_name}
        title={t("tabs.bookings")}
        aside={
          bookings.data
            ? day === today
              ? t("booking.bookingsToday", { n: total })
              : t("booking.bookingsOn", { n: total })
            : undefined
        }
        userName={member?.hospital_name}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-28 pt-2"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={bookings.isRefetching} onRefresh={() => void bookings.refetch()} tintColor={strong} />
        }
      >
        {day ? (
          <DateChipStrip
            days={days}
            value={day}
            onChange={(key) => {
              setDayChoice(key);
              setDoctorFilter(null);
              setExpanded([]);
            }}
            scrollTo={day}
          />
        ) : null}

        <Input>
          <InputIcon as={Search} />
          <InputField
            value={text}
            onChangeText={setText}
            placeholder={t("patients.search")}
            accessibilityLabel={t("patients.search")}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
          />
          {text ? (
            <InputSlot onPress={() => setText("")} accessibilityRole="button" accessibilityLabel={t("patients.clearSearch")}>
              <Icon as={CircleX} size="md" className="text-muted-foreground" />
            </InputSlot>
          ) : null}
        </Input>

        {doctors.size > 1 ? (
          <ChipRow>
            <Chip label={t("booking.allDoctors")} selected={!doctorFilter} onPress={() => setDoctorFilter(null)} />
            {[...doctors.entries()].map(([id, doctor]) => (
              <Chip
                key={id}
                label={doctor.name}
                count={doctor.count}
                selected={doctorFilter === id}
                onPress={() => setDoctorFilter(id)}
              />
            ))}
          </ChipRow>
        ) : null}

        {bookings.isPending ? (
          <View className="gap-2">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-[76px] rounded-2xl" />
            ))}
          </View>
        ) : bookings.isError && !bookings.data ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(bookings.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => bookings.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : shown.length === 0 ? (
          <Text variant="body" className="py-6 text-center text-muted-foreground">
            {sessions.length && text ? t("patients.incomplete") : t("booking.noBookings")}
          </Text>
        ) : (
          shown.map((session) => (
            <SessionGroup
              key={session.id}
              session={session}
              rows={session.rows}
              expanded={expanded.includes(session.id) || query.kind === "phone" || query.kind === "id"}
              onExpand={() => setExpanded((list) => [...list, session.id])}
            />
          ))
        )}
      </ScrollView>
      <Fab accessibilityLabel={t("booking.newBooking")} onPress={() => router.push("/bookings/new" as Href)} />
    </View>
  );
}

function SessionGroup({
  session,
  rows,
  expanded,
  onExpand,
}: {
  session: DayBookingSession;
  rows: DayBooking[];
  expanded: boolean;
  onExpand: () => void;
}) {
  const { t } = useTranslation();
  const visible = expanded ? rows : rows.slice(0, FIRST_ROWS);
  const count =
    session.token_limit == null
      ? t("booking.bookedCount", { booked: session.booked })
      : t("booking.bookedOf", { booked: session.booked, limit: session.token_limit });
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-3">
        <SpecialtyTile specialty={session.doctor.specialty_code ?? ""} size="sm" />
        <View className="flex-1">
          <Text variant="row-title" numberOfLines={1}>
            {session.doctor.full_name}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {`${t(`parts.${sessionPart(session)}`)} · ${timeRange(session.start_time, session.end_time)}`}
          </Text>
        </View>
        <Text variant="caption" className="text-muted-foreground">
          {count}
        </Text>
      </View>
      {visible.map((row) => (
        <BookingRow key={row.id} row={row} onPress={() => router.push(`/bookings/${row.id}` as Href)} />
      ))}
      {visible.length < rows.length ? (
        <Button variant="ghost" size="sm" className="self-center" onPress={onExpand}>
          <ButtonText>{t("booking.showAll", { n: rows.length })}</ButtonText>
          <ButtonIcon as={ChevronDown} />
        </Button>
      ) : null}
    </View>
  );
}

