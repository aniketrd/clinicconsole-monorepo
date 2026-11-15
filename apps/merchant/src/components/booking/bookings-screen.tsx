import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View } from "react-native";

import { bookingDays, sessionPart } from "@/components/booking/booking-format";
import { BookingRow } from "@/components/booking/booking-row";
import { timeRange } from "@/components/doctor/doctor-format";
import { CalendarPlus, ChevronDown, CircleX, Search } from "@/components/icons";
import { matchesPatientQuery, parsePatientQuery } from "@/components/patient/patient-format";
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
import { useSoundAlikeIds } from "@/hooks/use-patients";
import { hospitalDay, useHospitalSchedule } from "@/hooks/use-doctor";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useTokenColors } from "@/hooks/use-token-colors";
import { errorMessage } from "@/lib/error-message";
import { todayTopic } from "@/lib/topics";

const FIRST_ROWS = 5;

// The day flattened for FlashList: a session's header, its rows, then "Show all N".
// Each kind recycles from its own pool (getItemType).
type Item =
  | { type: "session"; key: string; session: DayBookingSession; first: boolean }
  | { type: "row"; key: string; row: DayBooking }
  | { type: "more"; key: string; sessionId: string; total: number };

// 28 Bookings, a FlashList (plan 17): a day's bookings by session, in token order. Date
// chips, the patient search (name, phone or Patient ID, filtered on the phone), doctor
// chips with counts; rows open the slip (13); + opens New Booking (12). Every booking
// change in the hospital arrives on the today topic and refetches.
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
  const pull = usePullRefresh(bookings.refetch);

  useLiveUpdates(hospitalId ? todayTopic(hospitalId) : null, [["bookings", hospitalId]]);

  const days = tz && hospital.data ? bookingDays(t, tz, hospital.data.booking_window_days, i18n.language) : [];
  const sessions = bookings.data ?? [];
  const query = parsePatientQuery(text);
  const soundAlike = useSoundAlikeIds(hospitalId, query);
  const filtering = query.kind === "phone" || query.kind === "search";

  const doctors = new Map<string, { name: string; count: number }>();
  for (const session of sessions) {
    const entry = doctors.get(session.doctor_id) ?? { name: session.doctor.full_name, count: 0 };
    entry.count += session.booked;
    doctors.set(session.doctor_id, entry);
  }
  const total = sessions.reduce((sum, session) => sum + session.booked, 0);

  const items: Item[] = [];
  for (const session of sessions) {
    if (doctorFilter && session.doctor_id !== doctorFilter) continue;
    const rows = session.appointments.filter(
      (row) => matchesPatientQuery(query, row.patient) || soundAlike.has(row.patient.id),
    );
    if (rows.length === 0) continue;
    items.push({ type: "session", key: `s-${session.id}`, session, first: items.length === 0 });
    const open = filtering || expanded.includes(session.id);
    for (const row of open ? rows : rows.slice(0, FIRST_ROWS)) items.push({ type: "row", key: row.id, row });
    if (!open && rows.length > FIRST_ROWS) {
      items.push({ type: "more", key: `m-${session.id}`, sessionId: session.id, total: rows.length });
    }
  }

  const renderItem = useCallback(
    ({ item }: { item: Item }) =>
      item.type === "session" ? (
        <SessionHeader session={item.session} first={item.first} />
      ) : item.type === "row" ? (
        <View className="pb-2">
          <BookingRow row={item.row} onPress={() => router.push(`/bookings/${item.row.id}` as Href)} />
        </View>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="self-center"
          onPress={() => setExpanded((list) => [...list, item.sessionId])}
        >
          <ButtonText>{t("booking.showAll", { n: item.total })}</ButtonText>
          <ButtonIcon as={ChevronDown} />
        </Button>
      ),
    [t],
  );

  // Doctor filter chips scroll with the list; none when the day has one doctor.
  const header =
    doctors.size > 1 ? (
    <View className="pb-4">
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
    </View>
    ) : null;

  const empty = bookings.isPending ? (
    <View className="gap-2">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className="h-[76px] rounded-2xl" />
      ))}
    </View>
  ) : bookings.isError && !bookings.data ? (
    <Card className="items-start gap-3">
      <Text variant="body">{errorMessage(bookings.error, t)}</Text>
      <Button variant="tonal" size="sm" onPress={() => void bookings.refetch()}>
        <ButtonText>{t("common.retry")}</ButtonText>
      </Button>
    </Card>
  ) : (
    <Text variant="body" className="py-6 text-center text-muted-foreground">
      {sessions.length && filtering ? t("patients.noMatch") : t("booking.noBookings")}
    </Text>
  );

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
      {/* Dates and search stay put above the list, as designed (28). */}
      <View className="gap-4 px-4 pb-3 pt-2">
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
            autoCorrect={false}
            autoComplete="off"
          />
          {text ? (
            <InputSlot onPress={() => setText("")} accessibilityRole="button" accessibilityLabel={t("patients.clearSearch")}>
              <Icon as={CircleX} size="md" className="text-muted-foreground" />
            </InputSlot>
          ) : null}
        </Input>
      </View>
      <FlashList
        data={bookings.isPending || (bookings.isError && !bookings.data) ? [] : items}
        keyExtractor={(item) => item.key}
        getItemType={(item) => item.type}
        renderItem={renderItem}
        extraData={i18n.language}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        maintainVisibleContentPosition={{ disabled: true }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 112 }}
        refreshControl={
          <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={strong} />
        }
      />
      <Fab icon={CalendarPlus} label={t("booking.book")} accessibilityLabel={t("booking.newBooking")} onPress={() => router.push("/bookings/new" as Href)} />
    </View>
  );
}

// A session's heading in the list: doctor tile, name, part and times, "x/limit booked".
function SessionHeader({ session, first }: { session: DayBookingSession; first: boolean }) {
  const { t } = useTranslation();
  const count =
    session.token_limit == null
      ? t("booking.bookedCount", { booked: session.booked })
      : t("booking.bookedOf", { booked: session.booked, limit: session.token_limit });
  return (
    <View className={`flex-row items-center gap-3 pb-2 ${first ? "" : "pt-4"}`}>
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
  );
}
