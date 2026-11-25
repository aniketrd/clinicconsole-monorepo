import { Redirect, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import {
  Calendar,
  Check,
  Clock,
  Stethoscope,
  CircleCheck,
  ClipboardCheck,
  Info,
  Lock,
  Mail,
  Megaphone,
  Pencil,
  Phone,
  TriangleAlert,
  UserPlus,
  UserRound,
  X,
} from "@/components/icons";
import { BookingRow } from "@/components/booking/booking-row";
import { PatientRow } from "@/components/patient/patient-row";
import { AppSplash, SPLASH_FADE_MS, SPLASH_MIN_MS } from "@/components/system/app-splash";
import { AppHeader } from "@/components/ui/app-header";
import { Badge, BadgeIcon, BadgeText, RoleBadge } from "@/components/ui/badge";
import { BottomDock, Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { SectionHeading, SheetTitle } from "@/components/ui/section-heading";
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from "@/components/ui/checkbox";
import { Chip, ChipRow } from "@/components/ui/chip";
import { ContactFooter } from "@/components/ui/contact-footer";
import { DateChipStrip } from "@/components/ui/date-chip-strip";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { InfoList } from "@/components/ui/info-list";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { LogoMark, Wordmark } from "@/components/ui/logo";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import { HospitalOption, OptionCard } from "@/components/ui/option-card";
import { PatientIcon, RoleTile, SessionTile, SpecialtyTile } from "@/components/ui/person-icon";
import { QueueRow } from "@/components/ui/queue-row";
import { RadioList } from "@/components/ui/radio-list";
import { SearchField } from "@/components/ui/search-field";
import { Segmented } from "@/components/ui/segmented";
import { SessionCard } from "@/components/ui/session-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { DayChips } from "@/components/ui/day-chips";
import { DaySessionCard, DaySessionTimes } from "@/components/ui/day-session-card";
import { SheetSelect } from "@/components/ui/sheet-select";
import { WeekdayDots } from "@/components/ui/weekday-dots";
import { DateTimePicker, DateTimePickerIcon, DateTimePickerInput, DateTimePickerTrigger } from "@/components/ui/date-time-picker";
import { Steps } from "@/components/ui/steps";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { formatDate } from "@/lib/format-date";
import type { TypeVariant } from "@/lib/script";
import { LANGUAGE_NAMES, LANGUAGES, useLanguageStore } from "@/stores/language-store";

// Sample copy for the gallery only (DESIGN.md 3a samples); screens use the
// locale files. Hindi and Marathi are drafts until the native review.
const SAMPLES = {
  en: {
    title: "Today",
    inner: "New Booking",
    section: "Patient",
    patient: "Ramesh Patil",
    meta: "54 M · ID K7M2-X9QA",
    body: "Every patient is an atithi.",
    label: "Mobile number",
    book: "Book · ₹500",
    checkIn: "Check In",
    walkIn: "Walk In",
    add: "Add Session",
    cancel: "Cancel Booking",
    waiting: "Waiting",
    phone: "Phone number or Patient ID",
    notify: "Notify patient",
    notifyHelp: "Share the slip after booking",
    released: "Token 19 will be released",
    releasedDetail: "The patient can book again for another day.",
    doctor: "Dr. Rajesh Varma",
  },
  hi: {
    title: "आज",
    inner: "नई बुकिंग",
    section: "मरीज़",
    patient: "रमेश पाटील",
    meta: "54 वर्ष · पुरुष · ID K7M2-X9QA",
    body: "हर मरीज़ एक अतिथि है।",
    label: "मोबाइल नंबर",
    book: "बुक करें · ₹500",
    checkIn: "चेक इन करें",
    walkIn: "वॉक इन",
    add: "सत्र जोड़ें",
    cancel: "बुकिंग रद्द करें",
    waiting: "प्रतीक्षा में",
    phone: "फ़ोन नंबर या मरीज़ ID",
    notify: "मरीज़ को बताएँ",
    notifyHelp: "बुकिंग के बाद पर्ची भेजें",
    released: "टोकन १९ छोड़ दिया जाएगा",
    releasedDetail: "मरीज़ किसी और दिन फिर से बुक कर सकते हैं।",
    doctor: "डॉ. राजेश वर्मा",
  },
  mr: {
    title: "आज",
    inner: "नवीन बुकिंग",
    section: "रुग्ण",
    patient: "रमेश पाटील",
    meta: "54 वर्षे · पुरुष · ID K7M2-X9QA",
    body: "प्रत्येक रुग्ण हा अतिथी आहे.",
    label: "मोबाईल नंबर",
    book: "बुक करा · ₹500",
    checkIn: "चेक इन करा",
    walkIn: "वॉक इन",
    add: "सत्र जोडा",
    cancel: "बुकिंग रद्द करा",
    waiting: "प्रतीक्षेत",
    phone: "फोन नंबर किंवा रुग्ण ID",
    notify: "रुग्णाला कळवा",
    notifyHelp: "बुकिंगनंतर पावती पाठवा",
    released: "टोकन १९ सोडले जाईल",
    releasedDetail: "रुग्ण दुसऱ्या दिवसासाठी पुन्हा बुक करू शकतात.",
    doctor: "डॉ. राजेश वर्मा",
  },
} as const;


const SWATCHES = [
  ["bg-background", "bg"],
  ["bg-card", "card"],
  ["bg-foreground", "ink"],
  ["bg-muted-foreground", "muted"],
  ["bg-primary", "primary"],
  ["bg-strong", "strong"],
  ["bg-tint", "tint"],
  ["bg-tint-2", "tint-2"],
  ["bg-tonal", "tonal"],
  ["bg-field", "field"],
  ["bg-selected-fill", "selected"],
  ["bg-switch-off", "switch-off"],
  ["bg-mint", "mint"],
  ["bg-butter", "butter"],
  ["bg-neutral", "neutral"],
  ["bg-rose", "rose"],
  ["bg-sky", "sky"],
  ["bg-lilac", "lilac"],
  ["bg-live-edge", "live-edge"],
  ["bg-paused-edge", "paused-edge"],
  ["bg-upcoming-edge", "upcoming"],
  ["bg-booked-seg", "booked-seg"],
  ["bg-avatar", "avatar"],
  ["bg-border", "border"],
] as const;

const TYPE_STYLES: TypeVariant[] = [
  "page-title",
  "inner-title",
  "section",
  "button",
  "row-title",
  "body",
  "label",
  "caption",
  "badge",
];

type GalleryPatient = {
  patient: {
    full_name: string;
    gender: "male" | "female" | "other";
    patient_code: string;
    dob: string | null;
    age_years: number | null;
    age_recorded_on: string | null;
  };
  caption?: string;
};

const DEMO_PATIENTS: GalleryPatient[] = [
  {
    patient: { full_name: "Ramesh Patil", gender: "male", patient_code: "K7M2X9QA", dob: null, age_years: 54, age_recorded_on: null },
    caption: "98220 44109",
  },
];

// Worst realistic values within the schema (full_name up to 120 characters, age 0–130).
const WORST_PATIENTS: GalleryPatient[] = [
  {
    patient: {
      full_name: "Venkata Satyanarayana Lakshminarasimha Subrahmanya Sharma Chakravarthula",
      gender: "male",
      patient_code: "WWWWMMMM",
      dob: null,
      age_years: 104,
      age_recorded_on: null,
    },
    caption: "Last visit 28 Sept",
  },
  {
    patient: { full_name: "Jo", gender: "other", patient_code: "K7M2X9QA", dob: null, age_years: 0, age_recorded_on: null },
  },
  {
    patient: {
      full_name: "सौ. रुक्मिणीबाई ज्ञानेश्वर देशपांडे-कुलकर्णी",
      gender: "female",
      patient_code: "M3T9L2QR",
      dob: "1953-02-28",
      age_years: null,
      age_recorded_on: null,
    },
    caption: "पिछली विज़िट 12 अक्टू॰",
  },
];

type GalleryBooking = Parameters<typeof BookingRow>[0]["row"];
const galleryPatient = (full_name: string, gender: "male" | "female" | "other", age: number) => ({
  id: full_name,
  full_name,
  gender,
  dob: null,
  age_years: age,
  age_recorded_on: null,
  phone: "9822044109",
  patient_code: "K7M2X9QA",
  preferred_language: "en",
});
const DEMO_BOOKINGS: GalleryBooking[] = [
  { id: "b1", token: 14, status: "in_consultation", priority_at: null, patient: galleryPatient("Ramesh Patil", "male", 54) },
];
// Worst case: a 3-digit token, the longest realistic name, priority, every status width.
const WORST_BOOKINGS: GalleryBooking[] = [
  {
    id: "w1",
    token: 128,
    status: "checked_in",
    priority_at: "2026-11-14T09:00:00Z",
    patient: galleryPatient("Venkata Satyanarayana Lakshminarasimha Subrahmanya Sharma Chakravarthula", "male", 104),
  },
  { id: "w2", token: 7, status: "rescheduled", priority_at: null, patient: galleryPatient("Jo", "other", 0) },
  { id: "w3", token: 99, status: "not_seen", priority_at: "2026-11-14T09:00:00Z", patient: galleryPatient("सौ. रुक्मिणीबाई ज्ञानेश्वर देशपांडे-कुलकर्णी", "female", 73) },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  // ?section=Buttons shows one section, so each can be screenshotted.
  const { section } = useLocalSearchParams<{ section?: string }>();
  if (section && section !== title) return null;
  return (
    <View className="gap-3">
      <Heading size="md" variant="section">
        {title}
      </Heading>
      {children}
    </View>
  );
}

export default function DesignSystemGallery() {
  const { t, i18n } = useTranslation();
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const [chip, setChip] = useState("all");
  const [option, setOption] = useState("man");
  const [day, setDay] = useState("today");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [limit, setLimit] = useState(35);
  const [start, setStart] = useState(() => new Date(2026, 10, 9, 9, 0));
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5, 6]);
  const [specialty, setSpecialty] = useState("pediatrics");
  const [change, setChange] = useState("cancel");
  const [notify, setNotify] = useState(true);
  const [owner, setOwner] = useState(false);
  const [remember, setRemember] = useState(true);
  const [query, setQuery] = useState("Meera");
  // Replays the start-up splash over the gallery: intro, then the fade.
  const [splash, setSplash] = useState<"off" | "on" | "leaving">("off");
  useEffect(() => {
    if (splash === "off") return;
    const timer = setTimeout(
      () => setSplash(splash === "on" ? "leaving" : "off"),
      splash === "on" ? SPLASH_MIN_MS : SPLASH_FADE_MS,
    );
    return () => clearTimeout(timer);
  }, [splash]);
  // ?lang=hi switches the app language, for screenshots without tapping.
  // ?data=worst swaps the patient rows for worst-case data (break-ui, plan 15).
  const { lang, data } = useLocalSearchParams<{ lang?: string; data?: string }>();
  useEffect(() => {
    const match = LANGUAGES.find((value) => value === lang);
    if (match) setLanguage(match);
  }, [lang, setLanguage]);

  if (!__DEV__) return <Redirect href="/" />;

  const s = SAMPLES[language];
  const now = new Date();
  const days = [0, 1, 2, 3, 7].map((offset) => {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const [weekday, rest] = formatDate(date, i18n.language).split(", ");
    return {
      key: offset === 0 ? "today" : String(offset),
      top: offset === 0 ? t("tabs.today") : weekday,
      middle: rest,
      bottom: offset === 0 ? weekday : offset === 7 ? "+7" : undefined,
    };
  });

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <AppHeader variant="tab" hospitalName="CareWell Health Centre" title={s.title} aside={formatDate(now, i18n.language)} userName="CareWell" />
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-8 px-4 pb-48 pt-2"
          keyboardShouldPersistTaps="handled"
        >
          <Segmented
            options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
            value={language}
            onChange={setLanguage}
          />

          <Section title="Splash">
            <Button variant="tonal" onPress={() => setSplash("on")}>
              <ButtonText>Replay splash</ButtonText>
            </Button>
          </Section>

          <Section title="Headers">
            <View className="-mx-4 gap-2 overflow-hidden">
              <AppHeader variant="auth" topInset={false} onBack={() => {}} />
              <AppHeader variant="inner" topInset={false} hospitalName="CareWell Health Centre" title={`${s.inner} · ${t("token.label")} 19`} onBack={() => {}} userName="CareWell" />
            </View>
            <View className="flex-row items-center gap-3">
              <LogoMark size="lg" />
              <Wordmark />
            </View>
          </Section>

          <Section title="Colour">
            <View className="flex-row flex-wrap gap-2">
              {SWATCHES.map(([color, name]) => (
                <View key={name} className="w-[22%] gap-1">
                  <View className={`h-11 rounded-md shadow-rest ${color}`} />
                  <Text variant="caption" className="text-muted-foreground">
                    {name}
                  </Text>
                </View>
              ))}
            </View>
          </Section>

          <Section title="Type">
            {TYPE_STYLES.map((variant) => (
              <View key={variant} className="flex-row items-baseline gap-3">
                <Text variant="caption" className="w-20 text-muted-foreground">
                  {variant}
                </Text>
                <Text variant={variant} className="flex-1" numberOfLines={1}>
                  {variant === "page-title" ? s.title : variant === "inner-title" ? s.inner : variant === "section" ? s.section : variant === "row-title" ? s.patient : variant === "caption" ? s.meta : variant === "badge" ? s.waiting : variant === "label" ? s.label : variant === "button" ? s.book : s.body}
                </Text>
              </View>
            ))}
          </Section>

          <Section title="Buttons">
            <Button variant="primary">
              <ButtonIcon as={Calendar} />
              <ButtonText>{s.book}</ButtonText>
            </Button>
            <View className="flex-row gap-2">
              <Button variant="tonal" className="flex-1">
                <ButtonIcon as={UserPlus} />
                <ButtonText>{s.walkIn}</ButtonText>
              </Button>
              <Button variant="tonal" className="flex-1">
                <ButtonIcon as={ClipboardCheck} />
                <ButtonText>{s.checkIn}</ButtonText>
              </Button>
            </View>
            <Button variant="destructive">
              <ButtonText>{s.cancel}</ButtonText>
            </Button>
            <Button variant="add">
              <ButtonText>{s.add}</ButtonText>
            </Button>
            <View className="flex-row flex-wrap items-center gap-2">
              <Button variant="add" size="sm">
                <ButtonIcon as={ClipboardCheck} />
                <ButtonText>{s.checkIn}</ButtonText>
              </Button>
              <Button variant="ghost" size="sm">
                <ButtonText>{t("common.contactUs")}</ButtonText>
              </Button>
              <Button variant="primary" size="sm" isDisabled>
                <ButtonText>{s.checkIn}</ButtonText>
              </Button>
            </View>
          </Section>

          <Section title="Badges">
            <View className="flex-row flex-wrap gap-2">
              <Badge variant="mint" dot><BadgeText>{t("enums.session_status.live")}</BadgeText></Badge>
              <Badge variant="butter" dot><BadgeText>{t("enums.session_status.paused")}</BadgeText></Badge>
              <Badge variant="neutral" dot><BadgeText>{t("enums.session_status.scheduled")}</BadgeText></Badge>
              <Badge variant="rose"><BadgeText>{t("enums.appointment_status.cancelled")}</BadgeText></Badge>
              <Badge variant="mint"><BadgeText>{t("enums.appointment_status.checked_in")}</BadgeText></Badge>
              <Badge variant="peach"><BadgeText>{t("enums.member_role.owner")}</BadgeText></Badge>
              <Badge variant="sky"><BadgeText>{t("enums.member_role.doctor")}</BadgeText></Badge>
              <Badge variant="lilac"><BadgeText>{t("enums.member_role.admin")}</BadgeText></Badge>
            </View>
          </Section>

          <Section title="Chips">
            <ChipRow>
              {([["all", "All", 3, undefined], ["live", t("enums.session_status.live"), 1, "mint"], ["paused", t("enums.session_status.paused"), 1, "butter"], ["upcoming", t("enums.session_status.scheduled"), 1, "neutral"]] as const).map(([key, label, count, tone]) => (
                <Chip key={key} label={label} count={count} countTone={tone} selected={chip === key} onPress={() => setChip(key)} />
              ))}
            </ChipRow>
            <Segmented
              options={[
                { value: "male", label: t("enums.gender.male") },
                { value: "female", label: t("enums.gender.female") },
              ]}
              value={gender}
              onChange={setGender}
            />
            <Segmented
              shape="pill"
              className="self-end"
              options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
              value={language}
              onChange={setLanguage}
            />
          </Section>

          <Section title="Inputs">
            <View className="gap-2">
              <Text variant="label">{s.label}</Text>
              <Input>
                <InputIcon as={UserRound} />
                <InputField placeholder={s.phone} keyboardType="phone-pad" />
              </Input>
            </View>
            <Card className="gap-2">
              <Text variant="label">{s.label}</Text>
              <Input variant="field">
                <InputIcon as={Lock} />
                <InputField placeholder="••••••••" secureTextEntry />
                <InputSlot accessibilityLabel="Show password">
                  <InputIcon as={Info} />
                </InputSlot>
              </Input>
            </Card>
            <Input isInvalid>
              <InputField defaultValue="98765" />
            </Input>
            {[remember, !remember].map((checked, index) => (
              <Checkbox key={index} value={`remember-${index}`} isChecked={checked} onChange={() => setRemember(!remember)}>
                <CheckboxIndicator>
                  <CheckboxIcon as={Check} />
                </CheckboxIndicator>
                <CheckboxLabel>{t("signIn.remember")}</CheckboxLabel>
              </Checkbox>
            ))}
            <Stepper value={limit} onChange={setLimit} min={1} decrementLabel="−" incrementLabel="+" />
            <Card>
              <SwitchRow label={s.notify} helper={s.notifyHelp} value={notify} onValueChange={setNotify} />
              <SwitchRow label={t("enums.member_role.owner")} value={owner} onValueChange={setOwner} />
            </Card>
          </Section>

          <Section title="Search">
            <SearchField value="" onChangeText={() => {}} placeholder={t("patients.search")} />
            <SearchField value={query} onChangeText={setQuery} placeholder={t("patients.search")} />
            <SearchField value="98" onChangeText={() => {}} placeholder={t("patients.search")} loading />
            <SearchField value="" onChangeText={() => {}} placeholder={t("staff.search")} />
          </Section>

          <Section title="Pickers">
            <View className="gap-2">
              <Text variant="label">Start</Text>
              <DateTimePicker mode="time" value={start} onChange={(d) => d && setStart(d)} format="HH:mm" minuteInterval={5} sheetTitle="Start time" is24Hour>
                <DateTimePickerTrigger>
                  <DateTimePickerIcon as={Clock} />
                  <DateTimePickerInput />
                </DateTimePickerTrigger>
              </DateTimePicker>
            </View>
            <DayChips value={weekdays} onChange={setWeekdays} labels={t("weekdays.short", { returnObjects: true }) as string[]} />
            <WeekdayDots
              days={weekdays}
              letters={t("weekdays.letter", { returnObjects: true }) as string[]}
              names={t("weekdays.short", { returnObjects: true }) as string[]}
            />
            <SheetSelect
              title={t("fields.specialty")}
              icon={Stethoscope}
              value={specialty}
              onChange={setSpecialty}
              options={["general_medicine", "pediatrics", "orthopedics", "other"].map((code) => ({ value: code, label: t(`specialties.${code}`) }))}
            />
          </Section>

          <Section title="Day sessions">
            <DaySessionCard
              part="morning"
              title={t("parts.morning")}
              times={<DaySessionTimes range="09:00 – 13:00" open />}
              count="12/35"
              open
              action={
                <Button variant="tonal" size="sm">
                  <ButtonIcon as={X} />
                  <ButtonText>{t("changeDay.close")}</ButtonText>
                </Button>
              }
            >
              <RadioList
                label={t("parts.morning")}
                value={change}
                onChange={setChange}
                options={[
                  { value: "none", label: t("changeDay.optNone") },
                  { value: "cancel", label: t("changeDay.optCancel") },
                  { value: "time", label: t("changeDay.optTime") },
                ]}
              />
            </DaySessionCard>
            <DaySessionCard
              part="evening"
              tile
              title={t("parts.evening")}
              times={<DaySessionTimes range="18:00 – 20:30" old="17:00" />}
              count="5/25"
              caption={t("changeDay.changedBefore")}
              onPress={() => {}}
              accessibilityHint={t("changeDay.tapToChange")}
            />
          </Section>

          <Section title="Notices">
            <Notice variant="warning">
              <NoticeIcon as={TriangleAlert} />
              <NoticeBody>
                <NoticeTitle>{s.released}</NoticeTitle>
                <NoticeText>{s.releasedDetail}</NoticeText>
              </NoticeBody>
            </Notice>
            <Notice variant="success">
              <NoticeIcon as={CircleCheck} />
              <NoticeBody>
                <NoticeTitle>{t("enums.verification_status.verified")}</NoticeTitle>
              </NoticeBody>
            </Notice>
            <Notice variant="info">
              <NoticeIcon as={Info} />
              <NoticeBody>
                <NoticeTitle>{s.body}</NoticeTitle>
              </NoticeBody>
            </Notice>
          </Section>

          <Section title="Tokens">
            <View className="flex-row flex-wrap items-center gap-3">
              <TokenStub value={14} now notchClassName="bg-background" />
              <TokenStub value={15} notchClassName="bg-background" />
              <TokenStub value={7} notchClassName="bg-background" />
            </View>
            <View className="items-center">
              <TokenStub value={19} size="hero" notchClassName="bg-background" />
            </View>
          </Section>

          <Section title="People and tiles">
            <View className="flex-row flex-wrap gap-3">
              <PatientIcon group="man" />
              <PatientIcon group="woman" />
              <PatientIcon group="child" />
              <PatientIcon group="senior" />
              <PatientIcon group="man" size="lg" />
            </View>
            {(data === "worst" ? WORST_PATIENTS : DEMO_PATIENTS).map((row) => (
              <PatientRow key={row.patient.patient_code} {...row} onPress={() => {}} onBook={() => {}} />
            ))}
            <View className="flex-row flex-wrap gap-3">
              <SpecialtyTile specialty="general_medicine" />
              <SpecialtyTile specialty="pediatrics" />
              <SpecialtyTile specialty="orthopedics" />
              <SpecialtyTile specialty="cardiology" />
              <SessionTile part="morning" />
              <SessionTile part="afternoon" />
              <SessionTile part="evening" />
            </View>
            <View className="flex-row flex-wrap items-center gap-3">
              <RoleTile role="doctor" size="row" />
              <RoleTile role="staff" size="row" />
              <RoleTile role="admin" size="row" />
              <RoleTile role="display" size="row" />
              <SpecialtyTile specialty="pediatrics" size="hero" />
            </View>
          </Section>

          <Section title="Booking rows">
            {(data === "worst" ? WORST_BOOKINGS : DEMO_BOOKINGS).map((row) => (
              <BookingRow key={row.id} row={row} onPress={() => {}} />
            ))}
          </Section>

          <Section title="Option cards">
            {(["man", "woman", "senior"] as const).map((group) => (
              <OptionCard key={group} title={s.patient} caption={s.meta} selected={option === group} onPress={() => setOption(group)} leading={<PatientIcon group={group} />} />
            ))}
            <HospitalOption name="Apex Superspeciality Hospital" city="Mumbai" role="doctor" selected={option === "apex"} onPress={() => setOption("apex")} />
            <HospitalOption name="Shri Sant Dnyaneshwar Multispeciality Hospital and Research Centre" city="Pimpri-Chinchwad" role="owner" selected={option === "long"} onPress={() => setOption("long")} />
          </Section>

          <Section title="Registration">
            {[0, 1, 2].map((step) => (
              <Steps key={step} labels={[t("register.stepOwner"), t("register.stepHospital"), t("register.stepTeam")]} current={step} />
            ))}
            <InfoList
              title={t("register.owner")}
              completed
              rows={[
                { key: "name", icon: UserRound, text: "Dr. Rajesh Varma" },
                { key: "email", icon: Mail, text: "r.varma@carewell.in" },
                { key: "phone", icon: Phone, text: "+91 98220 12345" },
              ]}
            />
          </Section>

          <Section title="Dates">
            <DateChipStrip days={days} value={day} onChange={setDay} />
          </Section>

          <Section title="Queue">
            <QueueRow token={14} now name={s.patient} meta={s.meta} />
            <QueueRow
              token={15}
              name={s.patient}
              meta={s.meta}
              trailing={
                <Button variant="add" size="sm">
                  <ButtonText>{s.checkIn}</ButtonText>
                </Button>
              }
            />
            <QueueRow
              token={16}
              name={s.patient}
              meta={s.meta}
              trailing={
                <Badge variant="mint">
                  <BadgeText>{t("enums.appointment_status.checked_in")}</BadgeText>
                </Badge>
              }
            />
          </Section>

          <Section title="Session card">
            {(["live", "paused", "upcoming", "ended"] as const).map((status) => (
              <SessionCard
                key={status}
                status={status}
                statusLabel={t(`enums.session_status.${status === "upcoming" ? "scheduled" : status}`)}
                specialty={status === "live" ? "general_medicine" : status === "paused" ? "pediatrics" : "orthopedics"}
                specialtyLabel={t(`specialties.${status === "live" ? "general_medicine" : status === "paused" ? "pediatrics" : "orthopedics"}`)}
                doctorName={s.doctor}
                time="09:00 – 13:00"
                chamber="101"
                counts={status === "upcoming" ? { done: 0, waiting: 0, booked: 14, limit: 25 } : status === "ended" ? { done: 30, waiting: 0, booked: 0, limit: null } : { done: 12, waiting: 8, booked: 4, limit: 35 }}
                countLabels={{ done: t("session.done"), waiting: t("session.waiting"), booked: t("session.booked") }}
              />
            ))}
          </Section>

          <Section title="Section headings and role badges (plan 26)">
            <SectionHeading section="nextInLine" title={t("session.nextInLine")} right={<Text variant="caption" className="text-muted-foreground">{t("board.inOrder")}</Text>} />
            <SheetTitle sheet="checkout" title={t("checkout.sheetTitle", { token: "3" })} />
            <View className="flex-row flex-wrap gap-1.5">
              {(["owner", "admin", "doctor", "staff", "display"] as const).map((role) => (
                <RoleBadge key={role} role={role} label={t(`enums.member_role.${role}`)} />
              ))}
            </View>
          </Section>

          <Section title="Confirm sheet">
            <ConfirmSheetDemo />
          </Section>

          <Section title="Loading">
            <Skeleton className="h-16 rounded-xl" />
          </Section>

          <ContactFooter onPress={() => {}} />
          <View className="flex-row items-center gap-2">
            <Icon as={Info} size="sm" className="text-muted-foreground" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              The dock and + button below are pinned the way inner and tab screens use them.
            </Text>
          </View>
        </ScrollView>
        <BottomDock
          aboveTabBar={false}
          primary={
            <Button variant="primary">
              <ButtonIcon as={Calendar} />
              <ButtonText>{s.book}</ButtonText>
            </Button>
          }
        />
        <View className="absolute bottom-60 right-0">
          <Fab label="Add" accessibilityLabel={s.inner} onPress={() => {}} />
        </View>
        {splash === "off" ? null : <AppSplash leaving={splash === "leaving"} onShown={() => {}} />}
      </View>
    </>
  );
}

// 08d and 08e: the Call Next confirm sheet with and without a note.
function ConfirmSheetDemo() {
  const { t } = useTranslation();
  // ?confirm=note or ?confirm=none opens it, so it can be screenshotted.
  const { confirm } = useLocalSearchParams<{ confirm?: string }>();
  const [open, setOpen] = useState<"note" | "none" | null>(
    confirm === "note" || confirm === "none" ? confirm : null,
  );
  const withNote = open === "note";
  return (
    <View className="gap-2">
      <Button variant="tonal" onPress={() => setOpen("note")}>
        <ButtonText>{t("confirm.doneAndCall", { next: 17 })}</ButtonText>
      </Button>
      <Button variant="tonal" onPress={() => setOpen("none")}>
        <ButtonText>{t("confirm.callWithoutNote", { next: 17 })}</ButtonText>
      </Button>
      <ConfirmSheet
        isOpen={open !== null}
        onClose={() => setOpen(null)}
        title={t("confirm.title", { now: 14, next: 17 })}
        warning={withNote ? undefined : { title: t("confirm.noNoteTitle", { name: "Ramesh" }), body: t("confirm.noNoteBody") }}
        rows={[
          {
            leading: <TokenStub value={14} now notchClassName="bg-tint-2" />,
            title: "Ramesh Patil",
            caption: t("confirm.markedDone"),
            trailing: (
              <Badge variant="mint">
                <BadgeIcon as={Check} />
                <BadgeText>{t("enums.appointment_status.completed")}</BadgeText>
              </Badge>
            ),
          },
          {
            leading: <TokenStub value={17} notchClassName="bg-tint-2" />,
            title: "Fatima Begum",
            caption: "68 F",
            trailing: (
              <Badge variant="peach">
                <BadgeText>{t("confirm.next")}</BadgeText>
              </Badge>
            ),
          },
        ]}
        extra={
          withNote ? (
            <Text variant="caption" className="text-mint-foreground">
              {t("confirm.noteAdded", { note: "Viral fever. Paracetamol 650…" })}
            </Text>
          ) : undefined
        }
        action={{
          label: withNote ? t("confirm.doneAndCall", { next: 17 }) : t("confirm.callWithoutNote", { next: 17 }),
          icon: Megaphone,
          onPress: () => setOpen(null),
        }}
        cancel={{ label: withNote ? t("confirm.notYet") : t("confirm.addNote"), icon: withNote ? undefined : Pencil, onPress: () => setOpen(null) }}
      />
    </View>
  );
}
