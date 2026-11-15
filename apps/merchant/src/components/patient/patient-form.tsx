import { zodResolver } from "@hookform/resolvers/zod";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch, type FieldError as FormFieldError } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { dayMonth } from "@/components/doctor/doctor-format";
import {
  Cake,
  Calendar,
  Check,
  ChevronRight,
  CircleAlert,
  Info,
  Landmark,
  MapPin,
  Phone,
  RectangleEllipsis,
  TriangleAlert,
  User,
  UsersRound,
  X,
} from "@/components/icons";
import {
  ageOf,
  ageGender,
  BLOOD_GROUPS,
  bloodLabel,
  cleanPhoneInput,
  formatPatientId,
  formatPhone,
  GUARDIAN_RELATIONS,
  isMinor,
  patientGroup,
} from "@/components/patient/patient-format";
import { InnerScreen } from "@/components/staff/inner-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DateTimePicker,
  DateTimePickerIcon,
  DateTimePickerInput,
  DateTimePickerTrigger,
} from "@/components/ui/date-time-picker";
import { FieldError } from "@/components/ui/field-error";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import { PatientIcon } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Segmented } from "@/components/ui/segmented";
import { Chip } from "@/components/ui/chip";
import { SectionHeading, type SectionKey } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { savePatient, useRefreshPatients, type Patient, type PossibleDuplicate } from "@/hooks/use-patients";
import { toLatinDigits } from "@/lib/format-date";
import { errorMessage } from "@/lib/error-message";

const PHONE = /^[6-9][0-9]{9}$/;

// Field rules mirror the server's (patient_create / patient_update); messages are
// translation keys. The guardian is needed under 18.
const schema = z
  .object({
    fullName: z.string().trim().min(1, "patients.nameRequired").max(120, "errors.too_long"),
    phone: z.string().regex(PHONE, "patients.phoneInvalid"),
    gender: z.enum(["male", "female", "other", ""]),
    age: z.string(),
    dob: z.string(),
    address: z.string().trim().min(1, "patients.addressRequired").max(300, "errors.too_long"),
    city: z.string().trim().min(1, "patients.cityRequired").max(200, "errors.too_long"),
    pin: z.string().regex(/^[0-9]{6}$/, "patients.pinInvalid"),
    guardianName: z.string().trim().max(120, "errors.too_long"),
    guardianRelation: z.string(),
    bloodGroup: z.string(),
    emergencyName: z.string().trim().max(120, "errors.too_long"),
    emergencyPhone: z.string().refine((value) => value === "" || PHONE.test(value), "patients.phoneInvalid"),
  })
  .superRefine((value, ctx) => {
    if (!value.gender) ctx.addIssue({ code: "custom", path: ["gender"], message: "patients.genderRequired" });
    if (!value.dob) {
      if (value.age === "") ctx.addIssue({ code: "custom", path: ["age"], message: "patients.ageRequired" });
      else if (Number(value.age) > 130) ctx.addIssue({ code: "custom", path: ["age"], message: "patients.ageInvalid" });
    }
    if (isMinor(formAge(value))) {
      if (!value.guardianName) ctx.addIssue({ code: "custom", path: ["guardianName"], message: "patients.guardianNameRequired" });
      if (!value.guardianRelation) {
        ctx.addIssue({ code: "custom", path: ["guardianRelation"], message: "patients.relationRequired" });
      }
    }
  });

type Form = z.infer<typeof schema>;

// The age the form describes: from the date of birth when picked, else the typed age.
function formAge(form: { age: string; dob: string }) {
  if (form.dob) return ageOf({ dob: form.dob, age_years: null, age_recorded_on: null });
  return form.age === "" ? null : Number(form.age);
}

const toIsoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

type PatientFormProps = {
  // Edit Patient (19c) when given; New Patient (19b) otherwise.
  patient?: Patient;
  // From a search (11b/11c): the phone is filled in.
  initialPhone?: string;
  // New Booking's path: after saving, go back there with this patient chosen (plan 16).
  then?: string;
};

// 19b New Patient and 19c Edit Patient. Save asks the server, which answers saved,
// already registered (same phone and name), or possible duplicates (19d): similar
// names on the number, shown above Save, which then reads Save as New Patient.
export function PatientForm({ patient, initialPhone, then }: PatientFormProps) {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const refresh = useRefreshPatients(hospitalId);
  const toast = useDoneToast();
  // Possible duplicates, and the name and phone they were found for.
  const [check, setCheck] = useState<{ key: string; matches: PossibleDuplicate[] } | null>(null);

  const [ageFocused, setAgeFocused] = useState(false);

  const editing = Boolean(patient);
  const minorGuardian = patient && isMinor(ageOf(patient));

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: patient?.full_name ?? "",
      phone: patient?.phone ?? initialPhone ?? "",
      gender: patient?.gender ?? "",
      age: patient ? String(ageOf(patient) ?? "") : "",
      dob: patient?.dob ?? "",
      address: patient?.address_line ?? "",
      city: patient?.city ?? "",
      pin: patient?.pin ?? "",
      guardianName: minorGuardian ? (patient?.guardian_name ?? "") : "",
      guardianRelation: minorGuardian ? (patient?.guardian_relation ?? "") : "",
      bloodGroup: patient?.blood_group ?? "",
      emergencyName: patient?.emergency_name ?? "",
      emergencyPhone: patient?.emergency_phone ?? "",
    },
  });

  const [fullName, phone, age, dob, emergencyPhone] = useWatch({
    control,
    name: ["fullName", "phone", "age", "dob", "emergencyPhone"],
  });
  const minor = isMinor(formAge({ age, dob }));

  // A new name or phone is a new question for the duplicate check.
  const checkKey = `${fullName.trim()}|${phone}`;
  const matches = check?.key === checkKey ? check.matches : null;

  const submit = (confirmNew: boolean) =>
    handleSubmit(async (form) => {
      if (!hospitalId) return;
      const fields: Record<string, string | number | null> = {
        full_name: form.fullName.trim(),
        phone: form.phone,
        gender: form.gender,
        address_line: form.address.trim(),
        city: form.city.trim(),
        pin: form.pin,
        guardian_name: minor ? form.guardianName.trim() : null,
        guardian_relation: minor ? form.guardianRelation : null,
        blood_group: form.bloodGroup || null,
        emergency_name: form.emergencyName.trim() || null,
        emergency_phone: form.emergencyPhone || null,
        ...(form.dob ? { dob: form.dob, age_years: null } : { age_years: Number(form.age), dob: null }),
      };
      try {
        const result = await savePatient({ hospitalId, patientId: patient?.id, fields, confirmNew });
        if (result.kind === "duplicates") {
          setCheck({ key: `${form.fullName.trim()}|${form.phone}`, matches: result.matches });
          return;
        }
        await refresh(result.patient.id);
        if (editing) {
          toast(t("patients.saved"));
          router.back();
        } else {
          toast(result.kind === "existing" ? t("patients.alreadyRegistered") : t("patients.saved"));
          // Back to the New Booking already in this stack, with the patient (plan 23).
          if (then) router.dismissTo(`${then}${then.includes("?") ? "&" : "?"}patient=${result.patient.id}` as Href);
          else router.replace(`/patients/${result.patient.id}` as Href);
        }
      } catch (error) {
        setError("root", { message: errorMessage(error, t) });
      }
    })();

  const fieldText = (error: FormFieldError | undefined, field: string) =>
    error?.message ? t(error.message, { field: t(field) }) : undefined;
  // More than 10 digits is wrong at once; say so while typing rather than on Save.
  const tooLong = (value: string) => (value.length > 10 ? t("patients.phoneInvalid") : undefined);

  const asNew = Boolean(matches && matches.length > 0);

  return (
    <InnerScreen
      title={editing ? t("patients.editPatient") : t("patients.newPatient")}
      primary={
        <Button
          variant="primary"
          size="dock"
          onPress={() => submit(asNew)}
          isDisabled={isSubmitting || (editing && !isDirty)}
        >
          {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{asNew ? t("patients.saveAsNew") : t("patients.save")}</ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()} isDisabled={isSubmitting}>
          <ButtonIcon as={X} />
          <ButtonText>{t("patients.discard")}</ButtonText>
        </Button>
      }
    >
      {patient ? (
        <View className="flex-row items-center gap-3">
          <PatientIcon group={patientGroup(patient.gender, ageOf(patient))} />
          <View className="flex-1">
            <Text variant="row-title" numberOfLines={1}>
              {patient.full_name}
            </Text>
            <Text variant="caption" className="text-muted-foreground">
              {t("patients.changesLogged", { id: formatPatientId(patient.patient_code) })}
            </Text>
          </View>
        </View>
      ) : initialPhone && !asNew ? (
        <Notice variant="info">
          <NoticeIcon as={Info} className="text-strong" />
          <NoticeBody>
            <NoticeText>{t("patients.noMatchNotice", { phone: formatPhone(initialPhone) })}</NoticeText>
          </NoticeBody>
        </Notice>
      ) : null}

      <Section section="basicDetails" title={t("patients.basicDetails")} required>
        <Field label={t("patients.fullName")} error={fieldText(errors.fullName, "patients.fullName")}>
          <Controller
            control={control}
            name="fullName"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input variant="field" isInvalid={Boolean(errors.fullName)} isDisabled={isSubmitting}>
                <InputIcon as={User} />
                <InputField
                  ref={ref}
                  accessibilityLabel={t("patients.fullName")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => setFocus("phone")}
                />
              </Input>
            )}
          />
        </Field>
        <Field label={t("patients.phone")} error={tooLong(phone) ?? fieldText(errors.phone, "patients.phone")}>
          <Controller
            control={control}
            name="phone"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input variant="field" isInvalid={Boolean(errors.phone) || phone.length > 10} isDisabled={isSubmitting}>
                <InputIcon as={Phone} />
                <InputField
                  ref={ref}
                  accessibilityLabel={t("patients.phone")}
                  value={value}
                  onChangeText={(text) => onChange(cleanPhoneInput(text))}
                  onBlur={onBlur}
                  keyboardType="phone-pad"
                  placeholder={t("patients.phonePlaceholder")}
                />
              </Input>
            )}
          />
        </Field>
        <Field label={t("patients.gender")} error={fieldText(errors.gender, "patients.gender")}>
          <Controller
            control={control}
            name="gender"
            render={({ field: { value, onChange } }) => (
              <Segmented
                value={value}
                onChange={onChange}
                options={(["male", "female", "other"] as const).map((code) => ({
                  value: code,
                  label: t(`enums.gender.${code}`),
                }))}
              />
            )}
          />
        </Field>
        <Field label={t("patients.age")} aside={t("patients.orDob")} error={fieldText(errors.age, "patients.age")}>
          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Controller
                control={control}
                name="age"
                render={({ field: { ref, value, onChange, onBlur } }) => (
                  <Input variant="field" isInvalid={Boolean(errors.age)} isDisabled={isSubmitting}>
                    <InputIcon as={Cake} />
                    <InputField
                      ref={ref}
                      accessibilityLabel={t("patients.age")}
                      // "54 years" at rest (19b, 19c); just the digits while typing.
                      value={value && !ageFocused ? t("patients.years", { n: value }) : value}
                      onFocus={() => setAgeFocused(true)}
                      onChangeText={(text) => {
                        // Typing an age replaces the date of birth.
                        onChange(toLatinDigits(text).replace(/[^0-9]/g, "").slice(0, 3));
                        setValue("dob", "", { shouldDirty: true });
                      }}
                      onBlur={() => {
                        setAgeFocused(false);
                        onBlur();
                      }}
                      keyboardType="number-pad"
                      placeholder={t("patients.agePlaceholder")}
                    />
                  </Input>
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="dob"
                render={({ field: { value, onChange } }) => (
                  <DateTimePicker
                    mode="date"
                    value={value ? new Date(`${value}T12:00:00`) : undefined}
                    onChange={(date) => {
                      if (!date) return;
                      const day = toIsoDay(date);
                      onChange(day);
                      // The age follows the date of birth.
                      setValue("age", String(ageOf({ dob: day, age_years: null, age_recorded_on: null }) ?? ""), {
                        shouldDirty: true,
                        shouldValidate: Boolean(errors.age),
                      });
                    }}
                    maximumDate={new Date()}
                    sheetTitle={t("patients.dob")}
                    placeholder={t("patients.dob")}
                    disabled={isSubmitting}
                  >
                    <DateTimePickerTrigger variant="field">
                      <DateTimePickerIcon as={Calendar} />
                      <DateTimePickerInput value={value ? dayMonthYear(value, i18n.language) : ""} />
                    </DateTimePickerTrigger>
                  </DateTimePicker>
                )}
              />
            </View>
          </View>
        </Field>
      </Section>

      <Section section="address" title={t("patients.address")} required>
        <Field label={t("patients.address")} error={fieldText(errors.address, "patients.address")}>
          <Controller
            control={control}
            name="address"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input variant="field" isInvalid={Boolean(errors.address)} isDisabled={isSubmitting}>
                <InputIcon as={MapPin} />
                <InputField
                  ref={ref}
                  accessibilityLabel={t("patients.address")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={t("patients.addressPlaceholder")}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => setFocus("city")}
                />
              </Input>
            )}
          />
        </Field>
        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <Field label={t("patients.city")} error={fieldText(errors.city, "patients.city")}>
              <Controller
                control={control}
                name="city"
                render={({ field: { ref, value, onChange, onBlur } }) => (
                  <Input variant="field" isInvalid={Boolean(errors.city)} isDisabled={isSubmitting}>
                    <InputIcon as={Landmark} />
                    <InputField
                      ref={ref}
                      accessibilityLabel={t("patients.city")}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      autoCapitalize="words"
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => setFocus("pin")}
                    />
                  </Input>
                )}
              />
            </Field>
          </View>
          <View className="flex-1">
            <Field label={t("patients.pin")} error={fieldText(errors.pin, "patients.pin")}>
              <Controller
                control={control}
                name="pin"
                render={({ field: { ref, value, onChange, onBlur } }) => (
                  <Input variant="field" isInvalid={Boolean(errors.pin)} isDisabled={isSubmitting}>
                    <InputIcon as={RectangleEllipsis} />
                    <InputField
                      ref={ref}
                      accessibilityLabel={t("patients.pin")}
                      value={value}
                      onChangeText={(text) => onChange(toLatinDigits(text).replace(/[^0-9]/g, "").slice(0, 6))}
                      onBlur={onBlur}
                      keyboardType="number-pad"
                    />
                  </Input>
                )}
              />
            </Field>
          </View>
        </View>
      </Section>

      {minor ? (
        <Section section="guardian" title={t("patients.guardian")} required>
          <Field label={t("patients.name")} error={fieldText(errors.guardianName, "patients.guardian")}>
            <Controller
              control={control}
              name="guardianName"
              render={({ field: { ref, value, onChange, onBlur } }) => (
                <Input variant="field" isInvalid={Boolean(errors.guardianName)} isDisabled={isSubmitting}>
                  <InputIcon as={User} />
                  <InputField
                    ref={ref}
                    accessibilityLabel={t("patients.guardianPlaceholder")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    autoCapitalize="words"
                    placeholder={t("patients.guardianPlaceholder")}
                  />
                </Input>
              )}
            />
          </Field>
          <Field label={t("patients.relation")} error={fieldText(errors.guardianRelation, "patients.relation")}>
            <Controller
              control={control}
              name="guardianRelation"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row flex-wrap gap-2">
                  {GUARDIAN_RELATIONS.map((code) => (
                    <Chip
                      key={code}
                      label={t(`patients.relations.${code}`)}
                      selected={value === code}
                      onPress={() => onChange(code)}
                    />
                  ))}
                </View>
              )}
            />
          </Field>
        </Section>
      ) : (
        <Card className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-tonal">
            <Icon as={UsersRound} size="lg" className="text-muted-foreground" />
          </View>
          <View className="flex-1">
            <Text variant="label">{t("patients.guardian")}</Text>
            <Text variant="caption" className="text-muted-foreground">
              {t("patients.guardianNote")}
            </Text>
          </View>
        </Card>
      )}

      <Section section="medical" title={t("patients.medical")}>
        <Field label={t("patients.bloodGroup")}>
          <Controller
            control={control}
            name="bloodGroup"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {BLOOD_GROUPS.map((code) => (
                  <Chip
                    key={code}
                    label={bloodLabel(t, code)}
                    selected={value === code}
                    // Tapping the chosen group again clears it.
                    onPress={() => onChange(value === code ? "" : code)}
                  />
                ))}
              </View>
            )}
          />
        </Field>
      </Section>

      <Section section="emergencyContact" title={t("patients.emergency")}>
        <Field label={t("patients.name")} error={fieldText(errors.emergencyName, "patients.emergency")}>
          <Controller
            control={control}
            name="emergencyName"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input variant="field" isInvalid={Boolean(errors.emergencyName)} isDisabled={isSubmitting}>
                <InputIcon as={User} />
                <InputField
                  ref={ref}
                  accessibilityLabel={t("patients.contactPlaceholder")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  placeholder={t("patients.contactPlaceholder")}
                />
              </Input>
            )}
          />
        </Field>
        <Field label={t("patients.phone")} error={tooLong(emergencyPhone) ?? fieldText(errors.emergencyPhone, "patients.phone")}>
          <Controller
            control={control}
            name="emergencyPhone"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input variant="field" isInvalid={Boolean(errors.emergencyPhone) || emergencyPhone.length > 10} isDisabled={isSubmitting}>
                <InputIcon as={Phone} />
                <InputField
                  ref={ref}
                  accessibilityLabel={t("patients.emergency")}
                  value={value}
                  onChangeText={(text) => onChange(cleanPhoneInput(text))}
                  onBlur={onBlur}
                  keyboardType="phone-pad"
                  placeholder={t("patients.phonePlaceholder")}
                />
              </Input>
            )}
          />
        </Field>
      </Section>

      {asNew && matches ? (
        <Duplicates matches={matches} phone={phone} name={fullName.trim()} />
      ) : null}

      {errors.root?.message ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{errors.root.message}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}

// "14 Mar 1972"
function dayMonthYear(day: string, locale: string) {
  return `${dayMonth(day, locale)} ${day.slice(0, 4)}`;
}

function Section({ title, section, required = false, children }: { title: string; section: SectionKey; required?: boolean; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <SectionHeading
        section={section}
        title={title}
        right={
          <Text variant="caption" className={required ? "text-strong" : "text-muted-foreground"}>
            {required ? t("patients.required") : t("patients.optional")}
          </Text>
        }
      />
      <Card className="gap-3.5">{children}</Card>
    </View>
  );
}

function Field({
  label,
  aside,
  error,
  children,
}: {
  label: string;
  aside?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="label">{label}</Text>
        {aside ? (
          <Text variant="caption" className="text-muted-foreground">
            {aside}
          </Text>
        ) : null}
      </View>
      {children}
      <FieldError text={error} />
    </View>
  );
}

// 19d: similar names on this number, from the server's duplicate check.
function Duplicates({ matches, phone, name }: { matches: PossibleDuplicate[]; phone: string; name: string }) {
  const { t, i18n } = useTranslation();
  return (
    <View accessibilityRole="alert" className="gap-3 rounded-[18px] bg-butter px-4 pb-4 pt-3.5">
      <View className="flex-row items-start gap-3">
        <Icon as={TriangleAlert} size="lg" className="mt-px text-butter-foreground" />
        <View className="flex-1">
          <Text variant="label" className="text-butter-foreground">
            {t("patients.duplicateTitle")}
          </Text>
          <Text variant="body" className="text-butter-foreground">
            {matches.length === 1
              ? t("patients.duplicateOne", { phone: formatPhone(phone), name })
              : t("patients.duplicateMany", { n: matches.length, phone: formatPhone(phone), name })}
          </Text>
        </View>
      </View>
      {matches.map((match) => (
        <PressableScale
          key={match.id}
          accessibilityRole="button"
          accessibilityLabel={match.full_name}
          onPress={() => router.push(`/patients/${match.id}` as Href)}
          pressedScale={0.98}
          className="w-full flex-row items-center gap-3 rounded-2xl bg-card py-3 pl-3.5 pr-3"
        >
          <PatientIcon group={patientGroup(match.gender, match.age)} />
          <View className="flex-1 gap-0.5">
            <Text variant="row-title" numberOfLines={2}>
              {match.full_name}
            </Text>
            <Text variant="caption" className="text-muted-foreground">
              {`${ageGender(t, match.gender, match.age)} · ${t("patients.idShort")} ${formatPatientId(match.patient_code)}`}
            </Text>
            <Text variant="caption" className="text-muted-foreground">
              {match.last_visit
                ? t("patients.lastVisit", { date: dayMonth(match.last_visit, i18n.language) })
                : t("patients.noVisits")}
            </Text>
          </View>
          <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
        </PressableScale>
      ))}
    </View>
  );
}
