import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { Check, CircleAlert, Lock, Mail, Phone, User, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { Text } from "@/components/ui/text";
import { updateMyProfile, useMyProfile } from "@/hooks/use-account";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { errorMessage } from "@/lib/error-message";
import { toLatinDigits } from "@/lib/format-date";
import { useAuthStore } from "@/stores/auth-store";

const digits = (value: string) => toLatinDigits(value).replace(/\D/g, "");

// Mirrors member_update_self: a name (1–120), an optional 10-digit mobile.
const schema = z.object({
  name: z.string().trim().min(1, "staff.nameRequired").max(120, "errors.too_long"),
  phone: z
    .string()
    .transform(digits)
    .refine((phone) => phone === "" || /^[6-9][0-9]{9}$/.test(phone), "errors.invalid_phone"),
});
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

// 26b Edit Profile (plan 26): name, locked email, mobile. Saving the name also renames
// the person's doctor record (server side).
export default function EditProfile() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const profile = useMyProfile(member?.member_id);
  if (!profile.data || !member) {
    return (
      <InnerScreen title={t("profile.title")}>
        {profile.error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(profile.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => profile.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }
  return <ProfileForm hospitalId={member.hospital_id} memberId={member.member_id} name={profile.data.full_name} phone={profile.data.phone ?? ""} />;
}

function ProfileForm({ hospitalId, memberId, name, phone }: { hospitalId: string; memberId: string; name: string; phone: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const email = useAuthStore((state) => state.session?.user.email) ?? "";
  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(schema), defaultValues: { name, phone } });

  const submit = handleSubmit(async (form) => {
    try {
      await updateMyProfile(hospitalId, { full_name: form.name, phone: form.phone });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-profile", memberId] }),
        queryClient.invalidateQueries({ queryKey: ["memberships"] }),
        queryClient.invalidateQueries({ queryKey: ["doctor"] }),
      ]);
      toast(t("profile.saved"));
      router.back();
    } catch (error) {
      setError("root", { message: errorMessage(error, t) });
    }
  });

  return (
    <InnerScreen
      title={t("profile.title")}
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
        <Text variant="label" nativeID="profile-name">
          {t("profile.name")}
        </Text>
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.name)} isDisabled={isSubmitting}>
              <InputIcon as={User} />
              <InputField
                accessibilityLabelledBy="profile-name"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("phone")}
              />
            </Input>
          )}
        />
        <FieldError text={errors.name?.message ? t(errors.name.message, { field: t("fields.name") }) : undefined} />
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="profile-email">
          {t("profile.email")}
        </Text>
        <Input variant="locked" isReadOnly>
          <InputIcon as={Mail} />
          <InputField tone="locked" accessibilityLabelledBy="profile-email" value={email} editable={false} />
          <InputIcon as={Lock} className="h-[18px] w-[18px]" />
        </Input>
        <Text variant="caption" className="text-muted-foreground">
          {t("doctor.emailLater")}
        </Text>
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="profile-phone">
          {t("profile.mobile")}
        </Text>
        <Controller
          control={control}
          name="phone"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.phone)} isDisabled={isSubmitting}>
              <InputIcon as={Phone} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="profile-phone"
                value={value}
                onChangeText={(text) => onChange(digits(text))}
                onBlur={onBlur}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={10}
                returnKeyType="done"
              />
            </Input>
          )}
        />
        <Text variant="caption" className="text-muted-foreground">
          {t("profile.mobileHint")}
        </Text>
        <FieldError message={errors.phone?.message} />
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
