import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Controller, useForm, type Control, type FieldPath } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View, type TextInputProps } from "react-native";
import { z } from "zod";

import {
  ArrowRight,
  CircleAlert,
  Hospital,
  Info,
  Landmark,
  Mail,
  MapPin,
  Phone,
  RectangleEllipsis,
  UserRound,
  type LucideIcon,
} from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { InfoList } from "@/components/ui/info-list";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { HospitalOption } from "@/components/ui/option-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Steps } from "@/components/ui/steps";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useCurrentMember, type Membership } from "@/hooks/use-current-member";
import { signOutAndClear } from "@/lib/clear-local-data";
import { errorMessage } from "@/lib/error-message";
import { toLatinDigits } from "@/lib/format-date";
import { registerRequestId } from "@/lib/register-request";
import { callRpc } from "@/lib/rpc";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";

// Role badges as on 02b and 23: Owner peach, Doctor sky, Staff mint, Admin
// lilac, Display neutral.
const ROLE_LOOK = {
  owner: { badge: "peach", label: "register.roleOwner" },
  admin: { badge: "lilac", label: "register.roleAdmin" },
  doctor: { badge: "sky", label: "register.roleDoctor" },
  staff: { badge: "mint", label: "register.roleStaff" },
  display: { badge: "neutral", label: "register.roleDisplay" },
} as const;

const digits = (value: string) => toLatinDigits(value).replace(/\D/g, "");

// Mirrors create_hospital: name, city and phone are required; address, state
// and PIN are optional. Messages are translation keys.
const schema = z.object({
  name: z.string().trim().min(2, "register.hospitalNameRequired"),
  addressLine: z.string().trim(),
  city: z.string().trim().min(1, "register.cityRequired"),
  state: z.string().trim(),
  pin: z
    .string()
    .transform(digits)
    .refine((pin) => pin === "" || /^[0-9]{6}$/.test(pin), "errors.invalid_pin"),
  phone: z
    .string()
    .transform(digits)
    .refine((phone) => /^[6-9][0-9]{9}$/.test(phone), "errors.invalid_phone"),
  alsoDoctor: z.boolean(),
  inviteNow: z.boolean(),
});

type FormIn = z.input<typeof schema>;
type TextField = Exclude<FieldPath<FormIn>, "alsoDoctor" | "inviteNow">;

type FieldProps = {
  control: Control<FormIn>;
  name: TextField;
  label: string;
  icon: LucideIcon;
  error?: string;
  disabled: boolean;
  prefix?: string;
} & Pick<TextInputProps, "placeholder" | "keyboardType" | "autoComplete" | "textContentType" | "maxLength" | "autoCapitalize">;

function Field({ control, name, label, icon, error, disabled, prefix, ...input }: FieldProps) {
  const id = `register-${name}`;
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
            {prefix ? <Text variant="body">{prefix}</Text> : null}
            <InputField
              accessibilityLabelledBy={id}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              returnKeyType="next"
              {...input}
            />
          </Input>
        )}
      />
      <FieldError message={error} />
    </View>
  );
}

export default function RegisterHospital() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.session?.user);
  const setHospitalId = useHospitalStore((state) => state.setHospitalId);
  const queryClient = useQueryClient();
  const { state, memberships } = useCurrentMember();
  const [failure, setFailure] = useState<string | null>(null);

  // Registering a second hospital comes in a later version (user, 9 Nov 2026):
  // people who already belong to one see it and a note instead of the form.
  const existing = memberships.filter(
    (membership) => membership.member_status === "active" && membership.hospital_status !== "closed",
  );
  const locked = state === "loading" || existing.length > 0;
  const [picked, setPicked] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const chosen = existing.find((membership) => membership.member_id === picked) ?? existing[0];

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      addressLine: "",
      city: "",
      state: "",
      pin: "",
      phone: "",
      alsoDoctor: false,
      inviteNow: true,
    },
  });

  const submit = handleSubmit(async (values) => {
    if (locked) return;
    setFailure(null);
    try {
      const hospital = await callRpc("create_hospital", {
        p_name: values.name,
        p_city: values.city,
        p_phone: values.phone,
        p_i_am_doctor: values.alsoDoctor,
        p_client_request_id: await registerRequestId(),
        p_address_line: values.addressLine || undefined,
        p_state: values.state || undefined,
        p_pin: values.pin || undefined,
      });
      setHospitalId(hospital.id);
      router.replace((values.inviteNow ? "/register/team" : "/register/done") as Href);
    } catch (error) {
      setFailure(errorMessage(error, t));
    }
  });

  // The account exists, so leaving registration signs out; signing in again
  // resumes here.
  const leave = async () => {
    await signOutAndClear();
    router.replace("/sign-in" as Href);
  };

  const open = async (membership: Membership) => {
    setOpening(true);
    setHospitalId(membership.hospital_id);
    await queryClient.invalidateQueries({ queryKey: ["memberships"] });
    router.replace("/" as Href);
  };

  const ownerName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
  const common = { control, disabled: isSubmitting };

  const header = (
    <>
      <Steps
        labels={[t("register.stepOwner"), t("register.stepHospital"), t("register.stepTeam")]}
        current={1}
      />

      <InfoList
        title={t("register.owner")}
        completed
        rows={[
          ...(ownerName ? [{ key: "name", icon: UserRound, text: ownerName }] : []),
          { key: "email", icon: Mail, text: user?.email ?? "" },
        ]}
      />
    </>
  );

  if (locked) {
    return (
      <AuthScreen title={t("register.title")} onBack={leave}>
        {header}
        {state === "loading" ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : (
          <>
            <View className="gap-2" accessibilityRole="radiogroup">
              <Text variant="section" accessibilityRole="header">
                {t("register.registeredHospitals")}
              </Text>
              {existing.map((membership) => (
                <HospitalOption
                  key={membership.member_id}
                  name={membership.hospital_name}
                  city={membership.hospital_city}
                  role={{
                    badge: ROLE_LOOK[membership.role].badge,
                    label: t(ROLE_LOOK[membership.role].label),
                  }}
                  selected={membership.member_id === chosen?.member_id}
                  onPress={() => setPicked(membership.member_id)}
                />
              ))}
            </View>

            <View className="flex-row items-start gap-2">
              <Icon as={Info} size="sm" className="mt-0.5 text-muted-foreground" />
              <Text variant="caption" className="flex-1 text-muted-foreground">
                {t("register.notInThisVersion")}
              </Text>
            </View>

            <Button
              variant="primary"
              size="auth"
              onPress={() => chosen && open(chosen)}
              isDisabled={!chosen || opening}
            >
              {opening ? <ButtonSpinner /> : <ButtonIcon as={ArrowRight} />}
              <ButtonText>{t("register.continue")}</ButtonText>
            </Button>
          </>
        )}
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t("register.title")} onBack={leave}>
      {header}

      <View className="gap-3.5">
        <Text variant="section" accessibilityRole="header">
          {t("register.hospital")}
        </Text>
        <Field
          {...common}
          name="name"
          label={t("register.name")}
          icon={Hospital}
          error={errors.name?.message}
          autoCapitalize="words"
          autoComplete="organization"
          textContentType="organizationName"
        />
        <Field
          {...common}
          name="addressLine"
          label={t("register.address")}
          icon={MapPin}
          placeholder={t("register.addressPlaceholder")}
          autoComplete="street-address"
          textContentType="streetAddressLine1"
        />
        <View className="flex-row gap-3">
          <Field
            {...common}
            name="city"
            label={t("register.city")}
            icon={Landmark}
            error={errors.city?.message}
            autoCapitalize="words"
            textContentType="addressCity"
          />
          <Field
            {...common}
            name="state"
            label={t("register.state")}
            icon={MapPin}
            autoCapitalize="words"
            textContentType="addressState"
          />
        </View>
        <Field
          {...common}
          name="pin"
          label={t("register.pin")}
          icon={RectangleEllipsis}
          error={errors.pin?.message}
          keyboardType="number-pad"
          autoComplete="postal-code"
          textContentType="postalCode"
          maxLength={6}
        />
        <Field
          {...common}
          name="phone"
          label={t("register.phone")}
          icon={Phone}
          prefix="+91"
          error={errors.phone?.message}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={11}
        />
      </View>

      <Card className="gap-0 px-[18px] py-1">
        <Controller
          control={control}
          name="alsoDoctor"
          render={({ field: { value, onChange } }) => (
            <SwitchRow
              label={t("register.alsoDoctor")}
              helper={t("register.alsoDoctorHint")}
              value={value}
              onValueChange={onChange}
              disabled={isSubmitting}
              className="min-h-[60px] py-3"
            />
          )}
        />
        <View className="h-[1.5px] bg-border" />
        <Controller
          control={control}
          name="inviteNow"
          render={({ field: { value, onChange } }) => (
            <SwitchRow
              label={t("register.inviteNow")}
              helper={t("register.inviteNowHint")}
              value={value}
              onValueChange={onChange}
              disabled={isSubmitting}
              className="min-h-[60px] py-3"
            />
          )}
        />
      </Card>

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{failure}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}

      <Button variant="primary" size="auth" onPress={() => submit()} isDisabled={isSubmitting}>
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={Hospital} />}
        <ButtonText>{t("register.registerHospital")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}
