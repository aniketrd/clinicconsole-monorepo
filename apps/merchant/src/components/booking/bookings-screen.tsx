import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View } from "react-native";

import { bookingDays, sessionPart } from "@/components/booking/booking-format";
import { BookingRow } from "@/components/booking/booking-row";
import { CalendarPlus, CircleX, Search } from "@/components/icons";
import { matchesPatientQuery, parsePatientQuery } from "@/components/patient/patient-format";
import { AppHeader } from "@/components/ui/app-header";
import { Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, ChipRow } from "@/components/ui/chip";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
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
import { useTabResets } from "@/stores/tab-resets";

// One flat list (plan 24): every row carries its session, so it names its doctor.
type Item = { key: string; row: DayBooking; session: DayBookingSession };

// Status chips (plan 31), in the booking badges' tones. Rescheduled rows show under All only.
type StatusKey = "all" | "booked" | "checkedIn" | "withDoctor" | "done" | "cancelled" | "missed";
const STATUS_GROUPS: { key: Exclude<StatusKey, "all">; statuses: string[]; tone: "neutral" | "butter" | "mint" | "rose" }[] = [
  { key: "booked", statuses: ["booked"], tone: "neutral" },
  { key: "checkedIn", statuses: ["checked_in", "skipped"], tone: "butter" },
  { key: "withDoctor", statuses: ["in_consultation"], tone: "neutral" },
  { key: "done", statuses: ["completed"], tone: "mint" },
  { key: "cancelled", statuses: ["cancelled"], tone: "rose" },
  { key: "missed", statuses: ["no_show", "not_seen"], tone: "neutral" },
];

// 28 Bookings, a FlashList (plans 17, 24): a day's bookings as one flat list, by session
// start time then token; each row names its doctor and session. Date chips, the patient
// search (name, phone or Patient ID, filtered on the phone), doctor chips with counts;
// rows open Booking (10); + opens New Booking (12). Every booking change in the hospital
// arrives on the today topic and refetches.
export function BookingsScreen() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const hospital = useHospitalSchedule(hospitalId);
  const tz = hospital.data?.time_zone;
  const today = tz ? hospitalDay(tz) : undefined;
  // ?date=YYYY-MM-DD opens on that day.
  const params = useLocalSearchParams<{ date?: string }>();
  // A Bookings tab press (a newer reset) shows today again (plan 24).
  const resets = useTabResets((state) => state.resets.bookings ?? 0);
  const [dayChoice, setDayChoiceAt] = useState<{ day: string; at: number } | null>(
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? { day: params.date, at: resets } : null,
  );
  const setDayChoice = (key: string) => setDayChoiceAt({ day: key, at: resets });
  const day = dayChoice && dayChoice.at === resets ? dayChoice.day : today;
  const bookings = useDayBookings(hospitalId, day);
  const [text, setText] = useState("");
  const [doctorFilter, setDoctorFilter] = useState<string | null>(null);
  // The status chip resets to All statuses on another day or a tab press.
  const statusScope = `${resets}|${day}`;
  const [statusChoice, setStatusChoice] = useState<{ key: StatusKey; scope: string } | null>(null);
  const statusFilter: StatusKey = statusChoice && statusChoice.scope === statusScope ? statusChoice.key : "all";
  const setStatusFilter = (key: StatusKey) => setStatusChoice({ key, scope: statusScope });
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

  // Doctor and search first; the status chips count what's left, then filter it.
  const matched: Item[] = [];
  const ordered = [...sessions].sort((a, b) => a.start_time.localeCompare(b.start_time));
  for (const session of ordered) {
    if (doctorFilter && session.doctor_id !== doctorFilter) continue;
    for (const row of session.appointments) {
      if (matchesPatientQuery(query, row.patient) || soundAlike.has(row.patient.id)) matched.push({ key: row.id, row, session });
    }
  }
  const inGroup = (key: StatusKey) => (item: Item) =>
    key === "all" || Boolean(STATUS_GROUPS.find((group) => group.key === key)?.statuses.includes(item.row.status));
  const statusCount = (key: StatusKey) => matched.filter(inGroup(key)).length;
  const items = matched.filter(inGroup(statusFilter));

  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <View className="pb-2">
        <BookingRow
          row={item.row}
          onPress={() => router.push(`/bookings/${item.row.id}` as Href)}
          doctor={{
            name: item.session.doctor.full_name,
            part: sessionPart(item.session),
          }}
        />
      </View>
    ),
    [],
  );

  // Doctor chips (none when the day has one doctor), then status chips (plan 31); both
  // scroll with the list. Only statuses with bookings show; the chosen one always shows.
  const header =
    doctors.size > 1 || sessions.length ? (
      <View className="gap-2 pb-4">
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
        {sessions.length ? (
          <ChipRow>
            <Chip
              label={t("booking.statusFilter.all")}
              count={statusCount("all")}
              selected={statusFilter === "all"}
              onPress={() => setStatusFilter("all")}
            />
            {STATUS_GROUPS.filter((group) => group.key === statusFilter || statusCount(group.key) > 0).map((group) => (
              <Chip
                key={group.key}
                label={t(`booking.statusFilter.${group.key}`)}
                count={statusCount(group.key)}
                countTone={group.tone}
                selected={statusFilter === group.key}
                onPress={() => setStatusFilter(group.key)}
              />
            ))}
          </ChipRow>
        ) : null}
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
      {sessions.length && (filtering || statusFilter !== "all") ? t("patients.noMatch") : t("booking.noBookings")}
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
            }}
            scrollTo={day}
            scrollNonce={resets}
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
