import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, RefreshControl, View } from "react-native";

import { dayMonth } from "@/components/doctor/doctor-format";
import { CircleX, Info, Search, UserPlus } from "@/components/icons";
import { formatPhone, matchesPatientQuery, parsePatientQuery } from "@/components/patient/patient-format";
import { PatientRow } from "@/components/patient/patient-row";
import { AppHeader } from "@/components/ui/app-header";
import { Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { PAGE_SIZE, usePatientCount, usePatientSearch, usePatientsAZ, type FoundPatient, type Patient } from "@/hooks/use-patients";
import { useTokenColors } from "@/hooks/use-token-colors";
import { errorMessage } from "@/lib/error-message";

const openPatient = (id: string) => router.push(`/patients/${id}` as Href);
const newPatient = (phone?: string) =>
  router.push((phone ? `/patients/new?phone=${phone}` : "/patients/new") as Href);
// New Booking (12) with this patient chosen (plan 16).
const book = (id: string) => router.push(`/patients/book?patient=${id}` as Href);

// Gaps between rows, as the old stack's gap-2.
const RowGap = () => <View className="h-2" />;

// 11 Patients, a FlashList (plan 17). An empty box lists everyone A–Z, a page at a time.
// Typing searches names (anywhere in them, sound-alike across scripts), phone starts and
// Patient ID starts (up to 20); a complete phone lists everyone on it (11b) or offers a
// new patient (11c).
export default function PatientsScreen() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  // ?q= starts with a search, e.g. a phone from another screen.
  const params = useLocalSearchParams<{ q?: string }>();
  const [text, setText] = useState(params.q ?? "");
  const query = parsePatientQuery(text);
  const searching = query.kind === "phone" || query.kind === "search";

  const count = usePatientCount(hospitalId);
  const az = usePatientsAZ(hospitalId);
  const search = usePatientSearch(hospitalId, query);
  const [strong, muted] = useTokenColors(["--color-strong", "--color-muted-foreground"]);

  const phone = query.kind === "phone" ? query.value : null;
  // While typing, the rows already on screen narrow at once by the same rules (name,
  // phone start, Patient ID start); the server's answer then fills in the rest, sound-alike
  // names included. Nothing stale, nothing jumps. Skeletons only on the first load.
  const azRows = az.data?.pages.flat();
  const waiting = searching && (search.data === undefined || search.stale);
  const rows: (Patient | FoundPatient)[] = !searching
    ? (azRows ?? [])
    : waiting
      ? (search.data ?? azRows ?? []).filter((patient) => matchesPatientQuery(query, patient))
      : (search.data ?? []);
  const loading = rows.length === 0 && (searching ? search.isPending : az.isPending);
  const failed = searching ? search.isError && !search.data : az.isError && !az.data;

  const refresh = useCallback(
    () => Promise.all([count.refetch(), searching ? search.refetch() : az.refetch()]),
    [count, searching, search, az],
  );
  const pull = usePullRefresh(refresh);

  // FlashList: renderItem is memoized, and what it reads outside `data` (the phone
  // searched, the language) goes in extraData so recycled rows redraw.
  const renderItem = useCallback(
    ({ item }: { item: Patient | FoundPatient }) => (
      <PatientRow
        patient={item}
        caption={
          phone && "last_visit" in item
            ? item.last_visit
              ? t("patients.lastVisit", { date: dayMonth(item.last_visit, i18n.language) })
              : t("patients.noVisits")
            : formatPhone(item.phone)
        }
        onPress={() => openPatient(item.id)}
        onBook={() => book(item.id)}
      />
    ),
    [phone, t, i18n.language],
  );

  // Above the list: 11b's "On {phone}" for a complete phone, else one quiet line saying
  // what the list holds, "A–Z" or "Matching “pat”". The count
  // lives only in the header.
  const header = (
    <View className="pb-2">
      {!failed && rows.length > 0 ? (
        phone ? (
          <SectionHeading section="family" title={t("patients.onPhone", { phone: formatPhone(phone) })} />
        ) : (
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {searching && query.kind === "search"
              ? t("patients.matchingSorted", { query: query.value })
              : t("patients.sortedByName")}
          </Text>
        )
      ) : null}
    </View>
  );

  const empty = loading ? (
    <View className="gap-2">
      {[0, 1, 2, 3].map((key) => (
        <Skeleton key={key} className="h-[92px] rounded-2xl" />
      ))}
    </View>
  ) : failed ? (
    <Card className="items-start gap-3">
      <Text variant="body">{errorMessage(searching ? search.error : az.error, t)}</Text>
      <Button variant="tonal" size="sm" onPress={() => void refresh()}>
        <ButtonText>{t("common.retry")}</ButtonText>
      </Button>
    </Card>
  ) : phone ? (
    <View className="gap-2">
      <Notice variant="info">
        <NoticeIcon as={Info} className="text-strong" />
        <NoticeBody>
          <NoticeTitle>{t("patients.noOneOn", { phone: formatPhone(phone) })}</NoticeTitle>
          <NoticeText>{t("patients.noOneBody")}</NoticeText>
        </NoticeBody>
      </Notice>
      <AddButton label={t("patients.newPatient")} onPress={() => newPatient(phone)} />
    </View>
  ) : (
    <Text variant="body" className="py-6 text-center text-muted-foreground">
      {searching ? t("patients.noMatch") : t("patients.noPatients")}
    </Text>
  );

  const footer =
    phone && rows.length > 0 ? (
      <View className="pt-2">
        <AddButton label={t("patients.addOnNumber")} onPress={() => newPatient(phone)} />
      </View>
    ) : !phone && searching && rows.length >= PAGE_SIZE ? (
      <Text variant="caption" className="pt-3 text-center text-muted-foreground">
        {t("patients.firstMatches", { n: PAGE_SIZE })}
      </Text>
    ) : !searching && az.isFetchingNextPage ? (
      <ActivityIndicator className="py-4" color={muted} />
    ) : null;

  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="tab"
        hospitalName={member?.hospital_name}
        title={t("tabs.patients")}
        // One number in one place: the total, or "6 of 26" while searching.
        aside={
          count.data == null
            ? undefined
            : searching && !failed
              ? t("patients.ofTotal", {
                  n: rows.length >= PAGE_SIZE && !phone ? `${PAGE_SIZE}+` : rows.length,
                  total: count.data.toLocaleString("en-IN"),
                })
              : t("patients.registered", { n: count.data.toLocaleString("en-IN") })
        }
        userName={member?.hospital_name}
      />
      {/* The search box stays put above the list, so it never scrolls away. */}
      <View className="px-4 pb-3 pt-2">
        <Input>
          {/* While a search runs the magnifier becomes a spinner in the same slot, so nothing moves. */}
          {searching && waiting ? (
            <View className="h-5 w-5 items-center justify-center">
              <ActivityIndicator size="small" color={muted} accessibilityLabel={t("patients.searching")} />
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
            returnKeyType="search"
          />
          {text ? (
            <InputSlot onPress={() => setText("")} accessibilityRole="button" accessibilityLabel={t("patients.clearSearch")}>
              <Icon as={CircleX} size="md" className="text-muted-foreground" />
            </InputSlot>
          ) : null}
        </Input>
      </View>
      <View className="flex-1">
        <FlashList
          data={loading || failed ? [] : rows}
          keyExtractor={(patient) => patient.id}
          renderItem={renderItem}
          extraData={`${phone ?? ""}|${i18n.language}`}
          ItemSeparatorComponent={RowGap}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={footer}
          onEndReached={() => {
            if (!searching && az.hasNextPage && !az.isFetchingNextPage) void az.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          // Results replace one another; holding the old scroll anchor would scroll the
          // list away as it shrinks (plan 17).
          maintainVisibleContentPosition={{ disabled: true }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 112 }}
          refreshControl={
            <RefreshControl
              refreshing={pull.refreshing}
              onRefresh={pull.onRefresh}
              tintColor={strong}
            />
          }
        />
      </View>
      <Fab icon={UserPlus} label={t("common.add")} accessibilityLabel={t("patients.newPatient")} onPress={() => newPatient()} />
    </View>
  );
}

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Button variant="add" size="dock" onPress={onPress}>
      <ButtonIcon as={UserPlus} />
      <ButtonText>{label}</ButtonText>
    </Button>
  );
}
