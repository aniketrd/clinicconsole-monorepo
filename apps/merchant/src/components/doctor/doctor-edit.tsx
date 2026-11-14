import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm, useWatch, type FieldError as FormFieldError } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { Check, CircleAlert, DoorOpen, FileBadge, GraduationCap, IndianRupee, Lock, Mail, Stethoscope, User, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { SheetSelect } from "@/components/ui/sheet-select";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { useDoctor, useRefreshDoctor, useSpecialties } from "@/hooks/use-doctor";
import { useStaffMembers } from "@/hooks/use-staff";
import { errorMessage } from "@/lib/error-message";
import { callRpc } from "@/lib/rpc";
import { toLatinDigits } from "@/lib/format-date";
import { useAuthStore } from "@/stores/auth-store";

const schema = z
  .object({
    name: z.string().trim().min(1, "staff.nameRequired").max(120, "errors.too_long"),
    specialty: z.string().nullable(),
    specialtyOther: z.string().trim().max(80, "errors.too_long"),
    qualification: z.string().trim().max(200, "errors.too_long"),
    registration: z.string().trim().max(200, "errors.too_long"),
    chamber: z.string().trim().max(40, "errors.too_long"),
    // Whole rupees, optional (plan 16).
    fee: z.string().refine((value) => value === "" || Number(value) <= 100000, "errors.invalid_fee"),
  })
  .superRefine((value, ctx) => {
    if (value.specialty === "other" && !value.specialtyOther) {
      ctx.addIssue({ code: "custom", path: ["specialtyOther"], message: "doctor.specialtyNameRequired" });
    }
  });

type Form = z.infer<typeof schema>;
type Doctor = NonNullable<ReturnType<typeof useDoctor>["data"]>;

// 20b Edit Doctor (and the 20c specialty sheet). Loads the doctor, then the form.
export function DoctorEdit({ doctorId }: { doctorId: string }) {
  const { t } = useTranslation();
  const doctor = useDoctor(doctorId);
  if (!doctor.data) {
    return (
      <InnerScreen title={t("doctor.editTitle")}>
        {doctor.error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(doctor.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => doctor.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }
  return <DoctorForm doctor={doctor.data} />;
}

// The sign-in email: their own from the session, anyone else's from the staff list
// (owners and admins only; the app can't read other people's emails directly).
function useDoctorEmail(doctor: Doctor) {
  const { member } = useCurrentMember();
  const isSelf = Boolean(member && doctor.member_id === member.member_id);
  const ownEmail = useAuthStore((state) => state.session?.user.email);
  const staff = useStaffMembers(isSelf ? undefined : member?.hospital_id);
  if (isSelf) return ownEmail ?? "";
  return staff.data?.find((person) => person.member_id === doctor.member_id)?.email ?? "";
}

function DoctorForm({ doctor }: { doctor: Doctor }) {
  const { t } = useTranslation();
  const email = useDoctorEmail(doctor);
  const specialties = useSpecialties();
  const refresh = useRefreshDoctor(doctor.id);
  const toast = useDoneToast();

  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: doctor.full_name,
      specialty: doctor.specialty_code,
      specialtyOther: doctor.specialty_other ?? "",
      qualification: doctor.qualification ?? "",
      registration: doctor.registration_no ?? "",
      chamber: doctor.chamber ?? "",
      fee: doctor.consultation_fee == null ? "" : String(doctor.consultation_fee),
    },
  });
  const specialty = useWatch({ control, name: "specialty" });

  const submit = handleSubmit(async (form) => {
    try {
      await callRpc("doctor_update", {
        p_doctor: doctor.id,
        p_fields: {
          full_name: form.name,
          specialty_code: form.specialty,
          specialty_other: form.specialty === "other" ? form.specialtyOther : null,
          qualification: form.qualification || null,
          registration_no: form.registration || null,
          chamber: form.chamber || null,
          consultation_fee: form.fee === "" ? null : Number(form.fee),
        },
      });
      await refresh();
      toast(t("staff.saved"));
      router.back();
    } catch (error) {
      setError("root", { message: errorMessage(error, t) });
    }
  });

  // Field errors are translation keys; "too long" names its field.
  const fieldText = (error: FormFieldError | undefined, field: string) =>
    error?.message ? t(error.message, { field: t(field) }) : undefined;

  const options = (specialties.data ?? []).map((code) => ({ value: code, label: t(`specialties.${code}`) }));

  return (
    <InnerScreen
      title={t("doctor.editTitle")}
      primary={
        <Button variant="primary" size="dock" onPress={() => submit()} isDisabled={!isDirty || isSubmitting}>
          {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{t("staff.save")}</ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()} isDisabled={isSubmitting}>
          <ButtonIcon as={X} />
          <ButtonText>{t("staff.discard")}</ButtonText>
        </Button>
      }
    >
      <View className="gap-2">
        <Text variant="label" nativeID="doctor-name">
          {t("staff.name")}
        </Text>
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.name)} isDisabled={isSubmitting}>
              <InputIcon as={User} />
              <InputField
                accessibilityLabelledBy="doctor-name"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("qualification")}
              />
            </Input>
          )}
        />
        <FieldError text={fieldText(errors.name, "fields.name")} />
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="doctor-email">
          {t("staff.email")}
        </Text>
        <Input variant="locked" isReadOnly>
          <InputIcon as={Mail} />
          <InputField tone="locked" accessibilityLabelledBy="doctor-email" value={email} editable={false} />
          <InputIcon as={Lock} className="h-[18px] w-[18px]" />
        </Input>
        <Text variant="caption" className="text-muted-foreground">
          {t("doctor.emailLater")}
        </Text>
      </View>

      <View className="gap-2">
        <Text variant="label">{t("fields.specialty")}</Text>
        <Controller
          control={control}
          name="specialty"
          render={({ field: { value, onChange } }) => (
            <SheetSelect
              title={t("fields.specialty")}
              options={options}
              value={value}
              onChange={onChange}
              icon={Stethoscope}
              placeholder={t("doctor.chooseSpecialty")}
              disabled={isSubmitting || !specialties.data}
            />
          )}
        />
      </View>

      {specialty === "other" ? (
        <View className="gap-2">
          <Text variant="label" nativeID="doctor-specialty-other">
            {t("doctor.specialtyName")}
          </Text>
          <Controller
            control={control}
            name="specialtyOther"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input isInvalid={Boolean(errors.specialtyOther)} isDisabled={isSubmitting}>
                <InputIcon as={Stethoscope} />
                <InputField
                  ref={ref}
                  accessibilityLabelledBy="doctor-specialty-other"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                />
              </Input>
            )}
          />
          <FieldError text={fieldText(errors.specialtyOther, "doctor.specialtyName")} />
        </View>
      ) : null}

      <View className="gap-2">
        <Text variant="label" nativeID="doctor-qualification">
          {t("fields.qualification")}
        </Text>
        <Controller
          control={control}
          name="qualification"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.qualification)} isDisabled={isSubmitting}>
              <InputIcon as={GraduationCap} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="doctor-qualification"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("registration")}
              />
            </Input>
          )}
        />
        <FieldError text={fieldText(errors.qualification, "fields.qualification")} />
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="doctor-registration">
          {t("doctor.regNoLabel")}
        </Text>
        <Controller
          control={control}
          name="registration"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.registration)} isDisabled={isSubmitting}>
              <InputIcon as={FileBadge} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="doctor-registration"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("chamber")}
              />
            </Input>
          )}
        />
        <FieldError text={fieldText(errors.registration, "fields.registration_no")} />
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="doctor-chamber">
          {t("fields.chamber")}
        </Text>
        <Controller
          control={control}
          name="chamber"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.chamber)} isDisabled={isSubmitting}>
              <InputIcon as={DoorOpen} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="doctor-chamber"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("fee")}
              />
            </Input>
          )}
        />
        <FieldError text={fieldText(errors.chamber, "fields.chamber")} />
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="doctor-fee">
          {t("doctor.fee")}
        </Text>
        <Controller
          control={control}
          name="fee"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.fee)} isDisabled={isSubmitting}>
              <InputIcon as={IndianRupee} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="doctor-fee"
                value={value}
                onChangeText={(text) => onChange(toLatinDigits(text).replace(/[^0-9]/g, ""))}
                onBlur={onBlur}
                keyboardType="number-pad"
                returnKeyType="done"
              />
            </Input>
          )}
        />
        <Text variant="caption" className="text-muted-foreground">
          {t("doctor.feeHint")}
        </Text>
        <FieldError text={errors.fee?.message ? t(errors.fee.message) : undefined} />
      </View>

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
