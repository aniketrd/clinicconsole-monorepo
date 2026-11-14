import * as Clipboard from "expo-clipboard";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";

import { dayDate, dayMonth, hhmm } from "@/components/doctor/doctor-format";
import {
  Cake,
  CalendarPlus,
  CalendarSync,
  Check,
  ChevronRight,
  CircleX,
  Copy,
  Droplet,
  MapPin,
  Phone,
  Siren,
  TimerOff,
  UserPlus,
  UserX,
  type LucideIcon,
} from "@/components/icons";
import { ageOf, bloodLabel, formatPhone, patientGroup, patientLine } from "@/components/patient/patient-format";
import { PatientRow } from "@/components/patient/patient-row";
import { StatusScreen } from "@/components/system/status-screen";
import { InnerScreen } from "@/components/staff/inner-screen";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PatientIcon } from "@/components/ui/person-icon";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalDay, useHospitalSchedule } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import {
  usePatient,
  usePatientsOnPhone,
  usePatientVisits,
  type Patient,
  type PatientVisit,
} from "@/hooks/use-patients";
import { errorMessage } from "@/lib/error-message";
import { formatDate } from "@/lib/format-date";

// Booking (12) is a later plan.
const book = () => router.push("/coming-soon" as Href);

// 19 Patient: the card (phone and details) opens Edit Patient (19c), then Visits,
// Others on this number, and Book.
export function PatientView({ patientId }: { patientId: string }) {
  const { t } = useTranslation();
  const patient = usePatient(patientId);

  if (patient.error && !patient.data) {
    return (
      <StatusScreen
        title={t("patients.notAvailable")}
        body={errorMessage(patient.error, t)}
        actionLabel={t("common.back")}
        onAction={() => router.back()}
      />
    );
  }

  return (
    <InnerScreen
      title={t("patients.patientTitle")}
      primary={
        <Button variant="primary" size="dock" onPress={book}>
          <ButtonIcon as={CalendarPlus} />
          <ButtonText>{t("patients.book")}</ButtonText>
        </Button>
      }
    >
      {patient.data ? <PatientCard patient={patient.data} /> : <Skeleton className="h-[300px] rounded-2xl" />}
      <Visits patientId={patientId} />
      {patient.data ? <Others patient={patient.data} /> : null}
    </InnerScreen>
  );
}

function PatientCard({ patient }: { patient: Patient }) {
  const { t, i18n } = useTranslation();
  const toast = useDoneToast();
  const age = ageOf(patient);
  const blood = patient.blood_group && patient.blood_group !== "not_known" ? patient.blood_group : null;

  const details: { key: string; icon: LucideIcon; label: string; value: string }[] = [
    {
      key: "address",
      icon: MapPin,
      label: t("patients.address"),
      value: `${patient.address_line}, ${patient.city} ${patient.pin}`,
    },
    patient.dob
      ? { key: "dob", icon: Cake, label: t("patients.dob"), value: dayMonthYear(patient.dob, i18n.language) }
      : { key: "age", icon: Cake, label: t("patients.age"), value: t("patients.years", { n: age ?? 0 }) },
  ];
  if (patient.emergency_name || patient.emergency_phone) {
    details.push({
      key: "emergency",
      icon: Siren,
      label: t("patients.emergency"),
      value: [patient.emergency_name, patient.emergency_phone ? formatPhone(patient.emergency_phone) : null]
        .filter(Boolean)
        .join(" · "),
    });
  }

  const copy = async () => {
    await Clipboard.setStringAsync(patient.phone);
    toast(t("patients.copied"));
  };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t("patients.editPatient")}, ${patient.full_name}`}
      onPress={() => router.push(`/patients/${patient.id}/edit` as Href)}
      pressedScale={0.98}
      className="w-full gap-3.5 rounded-2xl bg-card p-4 shadow-card"
    >
      <View className="flex-row items-start gap-3.5">
        <PatientIcon group={patientGroup(patient.gender, age)} size="lg" />
        <View className="flex-1 gap-0.5">
          <Text variant="inner-title">{patient.full_name}</Text>
          <Text variant="caption" className="text-muted-foreground">
            {patientLine(t, patient)}
          </Text>
          {blood ? (
            <View className="mt-2 flex-row">
              <Badge variant="neutral">
                <BadgeIcon as={Droplet} />
                <BadgeText>{t("patients.blood", { group: bloodLabel(t, blood) })}</BadgeText>
              </Badge>
            </View>
          ) : null}
        </View>
        <Icon as={ChevronRight} size="lg" className="mt-5 text-muted-foreground" />
      </View>

      <View className="flex-row items-center gap-2.5 rounded-md bg-field py-2 pl-3.5 pr-2">
        <Icon as={Phone} size="md" className="text-muted-foreground" />
        <Text variant="body" className="flex-1">{`+91 ${formatPhone(patient.phone)}`}</Text>
        <Button variant="surface" size="icon" onPress={copy} accessibilityLabel={t("patients.copyPhone")}>
          <ButtonIcon as={Copy} />
        </Button>
        <Button
          variant="surface"
          size="icon"
          onPress={() => Linking.openURL(`tel:${patient.phone}`)}
          accessibilityLabel={t("patients.callPatient")}
        >
          <ButtonIcon as={Phone} />
        </Button>
      </View>

      <View className="px-0.5">
        {details.map((row, index) => (
          <View key={row.key} className={`flex-row items-start gap-3 ${index > 0 ? "mt-3 border-t-[1.5px] border-border pt-3" : ""}`}>
            <Icon as={row.icon} size="lg" className="mt-0.5 text-strong" />
            <View className="flex-1">
              <Text variant="caption" className="text-muted-foreground">
                {row.label}
              </Text>
              <Text variant="body">{row.value}</Text>
            </View>
          </View>
        ))}
      </View>
    </PressableScale>
  );
}

// "14 Mar 1972"
function dayMonthYear(day: string, locale: string) {
  return `${dayMonth(day, locale)} ${day.slice(0, 4)}`;
}

function Visits({ patientId }: { patientId: string }) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalSchedule(member?.hospital_id);
  const visits = usePatientVisits(patientId);
  const today = hospital.data ? hospitalDay(hospital.data.time_zone) : null;

  return (
    <View className="gap-2">
      <Text variant="section" accessibilityRole="header">
        {t("patients.visits")}
      </Text>
      {visits.isPending ? (
        <Skeleton className="h-[76px] rounded-2xl" />
      ) : visits.isError ? (
        <Card className="items-start gap-3">
          <Text variant="body">{errorMessage(visits.error, t)}</Text>
          <Button variant="tonal" size="sm" onPress={() => visits.refetch()}>
            <ButtonText>{t("common.retry")}</ButtonText>
          </Button>
        </Card>
      ) : visits.data.length === 0 ? (
        <Text variant="body" className="text-muted-foreground">
          {t("patients.noVisits")}
        </Text>
      ) : (
        visits.data.map((visit) => <VisitRow key={visit.id} visit={visit} today={today} locale={i18n.language} />)
      )}
    </View>
  );
}

function VisitRow({ visit, today, locale }: { visit: PatientVisit; today: string | null; locale: string }) {
  const { t } = useTranslation();
  const day = visit.session.session_date;
  const date =
    day === today
      ? `${t("patients.today")}, ${dayMonth(day, locale)}`
      : today && day < today
        ? dayMonth(day, locale)
        : formatDate(dayDate(day), locale);
  const partCode = visit.session.block?.name ?? visit.session.name;
  const part = partCode && ["morning", "afternoon", "evening"].includes(partCode) ? t(`parts.${partCode}`) : hhmm(visit.session.start_time);
  const doctor = [visit.doctor.full_name, visit.follow_up_of_id ? t("patients.followUp") : null].filter(Boolean).join(" · ");

  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-card px-3 py-2.5 shadow-card">
      <TokenStub value={visit.token} />
      <View className="flex-1 gap-0.5">
        <Text variant="label" numberOfLines={2}>{`${date} · ${part}`}</Text>
        <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
          {doctor}
        </Text>
      </View>
      {/* Badge aligns itself to the start; the row centres it, as designed. */}
      <View className="justify-center self-stretch">
        <VisitBadge status={visit.status} />
      </View>
    </View>
  );
}

// Status colours by meaning (badge/index.tsx): mint done, butter waiting, neutral
// upcoming or over, rose cancelled, peach with the doctor now.
function VisitBadge({ status }: { status: PatientVisit["status"] }) {
  const { t } = useTranslation();
  const label = t(`enums.appointment_status.${status}`);
  switch (status) {
    case "completed":
      return (
        <Badge variant="mint">
          <BadgeIcon as={Check} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "cancelled":
      return (
        <Badge variant="rose">
          <BadgeIcon as={CircleX} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "rescheduled":
      return (
        <Badge variant="neutral">
          <BadgeIcon as={CalendarSync} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "no_show":
      return (
        <Badge variant="neutral">
          <BadgeIcon as={UserX} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "not_seen":
      return (
        <Badge variant="neutral">
          <BadgeIcon as={TimerOff} />
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "checked_in":
    case "skipped":
      return (
        <Badge variant="butter" dot>
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    case "in_consultation":
      return (
        <Badge variant="peach" dot>
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" dot>
          <BadgeText>{label}</BadgeText>
        </Badge>
      );
  }
}

function Others({ patient }: { patient: Patient }) {
  const { t } = useTranslation();
  const others = usePatientsOnPhone(patient.hospital_id, patient.phone, patient.id);
  return (
    <View className="gap-2">
      {others.data && others.data.length > 0 ? (
        <>
          <Text variant="section" accessibilityRole="header">
            {t("patients.others")}
          </Text>
          {others.data.map((other) => (
            <PatientRow
              key={other.id}
              patient={other}
              onPress={() => router.push(`/patients/${other.id}` as Href)}
              onBook={book}
            />
          ))}
        </>
      ) : null}
      <Button
        variant="add"
        size="dock"
        hitSlop={HIT_SLOP}
        onPress={() => router.push(`/patients/new?phone=${patient.phone}` as Href)}
      >
        <ButtonIcon as={UserPlus} />
        <ButtonText>{t("patients.addOnNumber")}</ButtonText>
      </Button>
    </View>
  );
}
