import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { CircleAlert, Info, Mail, Send, User, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { RoleOptions } from "@/components/staff/role-options";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeText, NoticeTitle } from "@/components/ui/notice";
import type { StaffRole } from "@/components/ui/person-icon";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useShareInvite } from "@/hooks/use-share-invite";
import { invitesQuery, useRefreshStaff } from "@/hooks/use-staff";
import { AppError } from "@/lib/app-error";
import { errorMessage } from "@/lib/error-message";
import { callRpc } from "@/lib/rpc";

const schema = z.object({
  name: z.string().trim().min(1, "staff.nameRequired").max(120, "errors.too_long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "signIn.emailRequired")
    .pipe(z.email("errors.invalid_email")),
  role: z.enum(["doctor", "staff", "admin", "display"]),
});

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

// Errors that belong to the email field rather than the whole form.
const EMAIL_ERRORS = new Set(["already_member", "invite_exists", "invalid_email"]);

// 24 Add Staff: name, email, role → invite → share sheet → the invite (25b).
export default function AddStaff() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const queryClient = useQueryClient();
  const refresh = useRefreshStaff(hospitalId);
  const share = useShareInvite();

  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", role: "doctor" },
  });

  const submit = handleSubmit(async ({ name, email, role }) => {
    if (!hospitalId) return;
    try {
      const invite = await callRpc("invite_create", {
        p_hospital: hospitalId,
        p_full_name: name,
        p_email: email,
        p_role: role,
      });
      await refresh();
      const fresh = (await queryClient.fetchQuery(invitesQuery(hospitalId))).find((row) => row.id === invite.id);
      if (fresh) await share(fresh);
      router.replace(`/staff/invite/${invite.id}` as Href);
    } catch (error) {
      const code = error instanceof AppError ? error.code : "unknown";
      if (EMAIL_ERRORS.has(code)) setError("email", { message: `errors.${code}` });
      else setError("root", { message: errorMessage(error, t) });
    }
  });

  const role = useWatch({ control, name: "role" });

  return (
    <InnerScreen
      title={t("staff.addStaff")}
      primary={
        <Button variant="primary" size="dock" onPress={() => submit()} isDisabled={isSubmitting || !hospitalId}>
          {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={Send} />}
          <ButtonText>{t("staff.sendInvite")}</ButtonText>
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
        <Text variant="label" nativeID="staff-name">
          {t("staff.name")}
        </Text>
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.name)} isDisabled={isSubmitting}>
              <InputIcon as={User} />
              <InputField
                accessibilityLabelledBy="staff-name"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("email")}
              />
            </Input>
          )}
        />
        <FieldError message={errors.name?.message} />
      </View>

      <View className="gap-2">
        <Text variant="label" nativeID="staff-email">
          {t("staff.email")}
        </Text>
        <Controller
          control={control}
          name="email"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.email)} isDisabled={isSubmitting}>
              <InputIcon as={Mail} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="staff-email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                keyboardType="email-address"
                returnKeyType="done"
              />
            </Input>
          )}
        />
        <FieldError message={errors.email?.message} />
      </View>

      <Controller
        control={control}
        name="role"
        render={({ field: { value, onChange } }) => (
          <RoleOptions heading="label" value={value as StaffRole} onChange={onChange} disabled={isSubmitting} />
        )}
      />

      {role === "doctor" ? (
        <Notice variant="info">
          <NoticeIcon as={Info} />
          <NoticeBody>
            <NoticeText>{t("staff.doctorNotice")}</NoticeText>
          </NoticeBody>
        </Notice>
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
