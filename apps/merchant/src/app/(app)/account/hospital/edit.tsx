import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Controller, useForm, type Control, type FieldPath } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View, type TextInputProps } from "react-native";
import { z } from "zod";

import {
  Building,
  Check,
  CircleAlert,
  Clock,
  FileBadge,
  Hospital,
  Landmark,
  Lock,
  MapPin,
  Phone,
  RectangleEllipsis,
  X,
  type LucideIcon,
} from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { SheetSelect } from "@/components/ui/sheet-select";
import { Text } from "@/components/ui/text";
import { updateHospital, useHospitalProfile, type HospitalProfile } from "@/hooks/use-account";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { errorMessage } from "@/lib/error-message";
import { hospitalProfileKey, membershipsKey } from "@/lib/data-keys";
import { toLatinDigits } from "@/lib/format-date";

const digits = (value: string) => toLatinDigits(value).replace(/\D/g, "");
const TYPES = ["clinic", "hospital", "nursing_home"] as const;

// Mirrors hospital_update: name, city and phone are required; the rest are optional.
const schema = z.object({
  name: z.string().trim().min(2, "register.hospitalNameRequired").max(120, "errors.too_long"),
  type: z.enum(TYPES).nullable(),
  addressLine: z.string().trim().max(300, "errors.too_long"),
  city: z.string().trim().min(1, "register.cityRequired").max(200, "errors.too_long"),
  pin: z
    .string()
    .transform(digits)
    .refine((pin) => pin === "" || /^[0-9]{6}$/.test(pin), "errors.invalid_pin"),
  phone: z
    .string()
    .transform(digits)
    .refine((phone) => /^[6-9][0-9]{9}$/.test(phone), "errors.invalid_phone"),
  hfr: z.string().trim().max(40, "errors.too_long"),
  cea: z.string().trim().max(60, "errors.too_long"),
});
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;
type TextName = Exclude<FieldPath<FormIn>, "type">;

// 27b Edit Hospital (plan 26, owners and admins). Time zone is locked.
export default function EditHospital() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalProfile(member?.hospital_id);
  if (!hospital.data) {
    return (
      <InnerScreen title={t("editHospital.title")}>
        {hospital.error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(hospital.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => hospital.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }
  return <HospitalForm hospital={hospital.data} />;
}

function HospitalForm({ hospital }: { hospital: HospitalProfile }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: hospital.name,
      type: hospital.type,
      addressLine: hospital.address_line ?? "",
      city: hospital.city,
      pin: hospital.pin ?? "",
      phone: hospital.phone,
      hfr: hospital.hfr_id ?? "",
      cea: hospital.cea_reg_no ?? "",
    },
  });

  const submit = handleSubmit(async (form) => {
    try {
      await updateHospital(hospital.id, {
        name: form.name,
        type: form.type,
        address_line: form.addressLine || null,
        city: form.city,
        pin: form.pin || null,
        phone: form.phone,
        hfr_id: form.hfr || null,
        cea_reg_no: form.cea || null,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: hospitalProfileKey(hospital.id) }),
        queryClient.invalidateQueries({ queryKey: membershipsKey() }),
      ]);
      toast(t("editHospital.saved"));
      router.back();
    } catch (error) {
      setError("root", { message: errorMessage(error, t) });
    }
  });

  const common = { control, disabled: isSubmitting };
  const error = (name: TextName, field: string) =>
    errors[name]?.message ? t(errors[name]?.message as string, { field: t(field) }) : undefined;

  return (
    <InnerScreen
      title={t("editHospital.title")}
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
      <Field {...common} name="name" label={t("editHospital.name")} icon={Hospital} error={error("name", "fields.name")} autoCapitalize="words" />
      <View className="gap-2">
        <Text variant="label">{t("editHospital.type")}</Text>
        <Controller
          control={control}
          name="type"
          render={({ field: { value, onChange } }) => (
            <SheetSelect
              title={t("editHospital.type")}
              options={TYPES.map((type) => ({ value: type, label: t(`enums.hospital_type.${type}`) }))}
              value={value}
              onChange={onChange}
              icon={Building}
              placeholder={t("editHospital.type")}
              disabled={isSubmitting}
            />
          )}
        />
      </View>
      <Field {...common} name="addressLine" label={t("editHospital.address")} icon={MapPin} error={error("addressLine", "fields.address_line")} />
      <View className="flex-row gap-3">
        <Field {...common} name="city" label={t("editHospital.city")} icon={Landmark} error={error("city", "fields.city")} autoCapitalize="words" />
        <Field {...common} name="pin" label={t("editHospital.pin")} icon={RectangleEllipsis} error={error("pin", "fields.pin")} keyboardType="number-pad" maxLength={6} />
      </View>
      <Field {...common} name="phone" label={t("editHospital.phone")} icon={Phone} error={error("phone", "fields.phone")} keyboardType="phone-pad" maxLength={10} />
      <View className="gap-2">
        <Text variant="label" nativeID="hospital-tz">
          {t("editHospital.timeZone")}
        </Text>
        <Input variant="locked" isReadOnly>
          <InputIcon as={Clock} />
          <InputField tone="locked" accessibilityLabelledBy="hospital-tz" value={hospital.time_zone} editable={false} />
          <InputIcon as={Lock} className="h-[18px] w-[18px]" />
        </Input>
      </View>
      <Field
        {...common}
        name="hfr"
        label={t("editHospital.hfr")}
        icon={FileBadge}
        error={error("hfr", "fields.hfr_id")}
        hint={t("editHospital.optional")}
        autoCapitalize="characters"
      />
      <Field
        {...common}
        name="cea"
        label={t("editHospital.cea")}
        icon={FileBadge}
        error={error("cea", "fields.cea_reg_no")}
        hint={t("editHospital.optional")}
        autoCapitalize="characters"
      />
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

type FieldProps = {
  control: Control<FormIn, unknown, FormOut>;
  name: TextName;
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: string;
  disabled: boolean;
} & Pick<TextInputProps, "keyboardType" | "maxLength" | "autoCapitalize">;

function Field({ control, name, label, icon, error, hint, disabled, ...input }: FieldProps) {
  const id = `hospital-${name}`;
  return (
    <View className="min-w-0 flex-1 gap-2">
      <Text variant="label" nativeID={id}>
        {label}
      </Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <Input isInvalid={Boolean(error)} isDisabled={disabled}>
            <InputIcon as={icon} />
            <InputField accessibilityLabelledBy={id} value={value} onChangeText={onChange} onBlur={onBlur} returnKeyType="next" {...input} />
          </Input>
        )}
      />
      {hint ? (
        <Text variant="caption" className="text-muted-foreground">
          {hint}
        </Text>
      ) : null}
      <FieldError text={error} />
    </View>
  );
}
