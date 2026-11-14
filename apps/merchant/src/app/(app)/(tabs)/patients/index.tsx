import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, ScrollView, View } from "react-native";

import { dayMonth } from "@/components/doctor/doctor-format";
import { CircleX, Info, Search, UserPlus } from "@/components/icons";
import { formatPatientId, formatPhone, parsePatientQuery } from "@/components/patient/patient-format";
import { PatientRow } from "@/components/patient/patient-row";
import { AppHeader } from "@/components/ui/app-header";
import { Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { usePatientCount, usePatientSearch, usePatientsAZ, type Patient } from "@/hooks/use-patients";
import { useTokenColors } from "@/hooks/use-token-colors";
import { errorMessage } from "@/lib/error-message";

const openPatient = (id: string) => router.push(`/patients/${id}` as Href);
const newPatient = (phone?: string) =>
  router.push((phone ? `/patients/new?phone=${phone}` : "/patients/new") as Href);
// New Booking (12) with this patient chosen (plan 16).
const book = (id: string) => router.push(`/patients/book?patient=${id}` as Href);

// 11 Patients: the first 20 A–Z; a phone number lists everyone on it (11b) or offers a
// new patient (11c); a Patient ID finds that one patient. Names are never searched.
export default function PatientsScreen() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  // ?q= starts with a search, e.g. a phone from another screen.
  const params = useLocalSearchParams<{ q?: string }>();
  const [text, setText] = useState(params.q ?? "");
  const query = parsePatientQuery(text);
  const searching = query.kind === "phone" || query.kind === "id";

  const count = usePatientCount(hospitalId);
  const az = usePatientsAZ(hospitalId);
  const search = usePatientSearch(hospitalId, query);
  const [strong] = useTokenColors(["--color-strong"]);

  const current = searching ? search : az;
  const refresh = () => {
    void Promise.all([count.refetch(), current.refetch()]);
  };

  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="tab"
        hospitalName={member?.hospital_name}
        title={t("tabs.patients")}
        aside={count.data != null ? t("patients.registered", { n: count.data.toLocaleString("en-IN") }) : undefined}
        userName={member?.hospital_name}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-28 pt-2"
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={current.isRefetching} onRefresh={refresh} tintColor={strong} />}
      >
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
            returnKeyType="search"
          />
          {text ? (
            <InputSlot onPress={() => setText("")} accessibilityRole="button" accessibilityLabel={t("patients.clearSearch")}>
              <Icon as={CircleX} size="md" className="text-muted-foreground" />
            </InputSlot>
          ) : null}
        </Input>

        {current.isError && !current.data ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(current.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => current.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : query.kind === "invalid" ? (
          <Text variant="caption" className="px-1 text-muted-foreground">
            {t("patients.incomplete")}
          </Text>
        ) : searching ? (
          <Results
            loading={search.isPending}
            patients={search.data ?? []}
            phone={query.kind === "phone" ? query.value : null}
            id={query.kind === "id" ? query.value : null}
            locale={i18n.language}
          />
        ) : (
          <AToZ loading={az.isPending} patients={az.data ?? []} />
        )}
      </ScrollView>
      <Fab icon={UserPlus} accessibilityLabel={t("patients.newPatient")} onPress={() => newPatient()} />
    </View>
  );
}

function RowsSkeleton() {
  return (
    <View className="gap-2">
      {[0, 1, 2, 3].map((key) => (
        <Skeleton key={key} className="h-[92px] rounded-2xl" />
      ))}
    </View>
  );
}

function SectionHead({ title, aside }: { title: string; aside?: string }) {
  return (
    <View className="min-h-7 flex-row items-center justify-between gap-3">
      <Text variant="section" accessibilityRole="header" className="flex-1" numberOfLines={1}>
        {title}
      </Text>
      {aside ? (
        <Text variant="caption" className="text-muted-foreground">
          {aside}
        </Text>
      ) : null}
    </View>
  );
}

function AToZ({ loading, patients }: { loading: boolean; patients: Patient[] }) {
  const { t } = useTranslation();
  if (loading) return <RowsSkeleton />;
  if (patients.length === 0) {
    return (
      <Text variant="body" className="py-6 text-center text-muted-foreground">
        {t("patients.noPatients")}
      </Text>
    );
  }
  return (
    <View className="gap-2">
      <SectionHead title={t("patients.azTitle")} aside={t("patients.first20")} />
      {patients.map((patient) => (
        <PatientRow
          key={patient.id}
          patient={patient}
          caption={formatPhone(patient.phone)}
          onPress={() => openPatient(patient.id)}
          onBook={() => book(patient.id)}
        />
      ))}
      <Text variant="caption" className="px-4 pt-2 text-center text-muted-foreground">
        {t("patients.searchHint")}
      </Text>
    </View>
  );
}

type ResultsProps = {
  loading: boolean;
  patients: (Patient & { last_visit: string | null })[];
  phone: string | null;
  id: string | null;
  locale: string;
};

function Results({ loading, patients, phone, id, locale }: ResultsProps) {
  const { t } = useTranslation();
  if (loading) return <RowsSkeleton />;

  if (patients.length === 0) {
    return phone ? (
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
      <Notice variant="info">
        <NoticeIcon as={Info} className="text-strong" />
        <NoticeBody>
          <NoticeTitle>{t("patients.noId", { id: formatPatientId(id ?? "") })}</NoticeTitle>
          <NoticeText>{t("patients.noIdBody")}</NoticeText>
        </NoticeBody>
      </Notice>
    );
  }

  const lastVisit = (day: string | null) =>
    day ? t("patients.lastVisit", { date: dayMonth(day, locale) }) : t("patients.noVisits");

  return (
    <View className="gap-2">
      {phone ? (
        <SectionHead
          title={t("patients.onPhone", { phone: formatPhone(phone) })}
          aside={patients.length === 1 ? t("patients.onePerson") : t("patients.people", { n: patients.length })}
        />
      ) : null}
      {patients.map((patient) => (
        <PatientRow
          key={patient.id}
          patient={patient}
          caption={lastVisit(patient.last_visit)}
          onPress={() => openPatient(patient.id)}
          onBook={() => book(patient.id)}
        />
      ))}
      {phone ? <AddButton label={t("patients.addOnNumber")} onPress={() => newPatient(phone)} /> : null}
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
