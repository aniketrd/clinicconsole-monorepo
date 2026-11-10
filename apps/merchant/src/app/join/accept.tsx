import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { z } from "zod";

import {
  CircleAlert,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  LogIn,
  Mail,
  Monitor,
  ShieldCheck,
  Stethoscope,
  User,
  UserCheck,
  type LucideIcon,
} from "@/components/icons";
import { HintLine } from "@/components/staff/hint-line";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Icon } from "@/components/ui/icon";
import { InfoList } from "@/components/ui/info-list";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { authErrorKey } from "@/lib/auth-error";
import { rememberDevice, signOutAndClear } from "@/lib/clear-local-data";
import { errorMessage } from "@/lib/error-message";
import { strongPassword } from "@/lib/password";
import { callRpc } from "@/lib/rpc";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";
import { useJoinStore } from "@/stores/join-store";

const ROLE_BADGES: Record<string, { variant: "sky" | "mint" | "lilac" | "neutral"; icon: LucideIcon }> = {
  doctor: { variant: "sky", icon: Stethoscope },
  staff: { variant: "mint", icon: IdCard },
  admin: { variant: "lilac", icon: ShieldCheck },
  display: { variant: "neutral", icon: Monitor },
};

// One form for both: a new account needs a new password twice (05b); an
// existing account needs its password (05b2).
const schema = z
  .object({ existing: z.boolean(), password: z.string(), confirm: z.string() })
  .superRefine(({ existing, password, confirm }, ctx) => {
    const issue = (path: "password" | "confirm", message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (existing) {
      if (!password) issue("password", "signIn.passwordRequired");
      return;
    }
    if (!strongPassword(password)) issue("password", "register.passwordRule");
    else if (password !== confirm) issue("confirm", "join.passwordMismatch");
  });

type Form = z.infer<typeof schema>;

type AcceptResult = { ok: boolean; error?: string; hospital_id?: string };

// 05b / 05b2 Accept and Join: the invite, then create the account or sign in,
// then accept. The hospital comes from the invite, so there is no picker.
export default function AcceptInvite() {
  const { t } = useTranslation();
  const invite = useJoinStore((state) => state.invite);
  const setInvite = useJoinStore((state) => state.setInvite);
  const setHospitalId = useHospitalStore((state) => state.setHospitalId);
  const sessionEmail = useAuthStore((state) => state.session?.user.email?.toLowerCase());
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // Set once joined, so clearing the invite doesn't send this screen back to 05a.
  const [joined, setJoined] = useState(false);

  const {
    control,
    handleSubmit,
    setFocus,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { existing: invite?.has_account ?? false, password: "", confirm: "" },
  });

  const existing = useWatch({ control, name: "existing" });

  // The checked invite lives in memory only; after a restart, start again.
  if (!invite) return joined ? null : <Redirect href={"/join" as Href} />;

  const badge = ROLE_BADGES[invite.role] ?? ROLE_BADGES.staff;

  const submit = handleSubmit(async ({ existing: hasAccount, password }) => {
    setFailure(null);
    // Someone else signed in on this phone signs out first.
    if (sessionEmail && sessionEmail !== invite.email) await signOutAndClear();
    if (sessionEmail !== invite.email) {
      await rememberDevice(true);
      if (hasAccount) {
        const { error } = await supabase.auth.signInWithPassword({ email: invite.email, password });
        if (error) return setFailure(t(authErrorKey(error)));
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: invite.email,
          password,
          options: { data: { full_name: invite.full_name } },
        });
        if (error?.code === "user_already_exists" || error?.code === "email_exists") {
          setValue("existing", true);
          setValue("password", "");
          return;
        }
        if (error) return setFailure(t(authErrorKey(error)));
        if (!data.session) return setFailure(t("signIn.emailNotConfirmed"));
      }
    }

    try {
      const result = (await callRpc("invite_accept", { p_code: invite.code })) as unknown as AcceptResult;
      if (!result.ok || !result.hospital_id) {
        await signOutAndClear();
        return setFailure(t(`errors.${result.error ?? "invite_invalid"}`));
      }
      setHospitalId(result.hospital_id);
      await queryClient.invalidateQueries({ queryKey: ["memberships"] });
      setJoined(true);
      router.replace("/" as Href);
      setInvite(null);
    } catch (error) {
      await signOutAndClear();
      setFailure(errorMessage(error, t));
    }
  });

  const passwordField = (name: "password" | "confirm", label: string, icon: LucideIcon, last: boolean) => (
    <View className="gap-2">
      <Text variant="label" nativeID={`join-${name}`}>
        {label}
      </Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { ref, value, onChange, onBlur } }) => (
          <Input isInvalid={Boolean(errors[name])} isDisabled={isSubmitting} className={name === "password" ? "pr-1" : undefined}>
            <InputIcon as={icon} />
            <InputField
              ref={ref}
              accessibilityLabelledBy={`join-${name}`}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={existing ? "current-password" : "new-password"}
              textContentType={existing ? "password" : "newPassword"}
              returnKeyType={last ? "go" : "next"}
              submitBehavior={last ? undefined : "submit"}
              onSubmitEditing={() => (last ? submit() : setFocus("confirm"))}
            />
            {name === "password" ? (
              <InputSlot>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t(showPassword ? "signIn.hidePassword" : "signIn.showPassword")}
                  hitSlop={HIT_SLOP}
                  onPress={() => setShowPassword((shown) => !shown)}
                  className="h-11 w-11 items-center justify-center"
                >
                  <Icon as={showPassword ? EyeOff : Eye} size="lg" className="text-muted-foreground" />
                </Pressable>
              </InputSlot>
            ) : null}
          </Input>
        )}
      />
      <FieldError message={errors[name]?.message} />
    </View>
  );

  return (
    <AuthScreen title={t("join.acceptTitle")} onBack={() => router.back()}>
      <Card variant="tint" className="gap-2.5 p-[18px]">
        <Text variant="caption" className="text-muted-foreground">
          {t("join.invitedToJoin")}
        </Text>
        <Text variant="inner-title" numberOfLines={3}>
          {invite.hospital_name}
        </Text>
        <Text variant="caption" className="-mt-1.5 text-muted-foreground">
          {invite.hospital_city}
        </Text>
        <View className="mt-1 flex-row">
          <Badge variant={badge.variant}>
            <BadgeIcon as={badge.icon} />
            <BadgeText>{t(`enums.member_role.${invite.role}`)}</BadgeText>
          </Badge>
        </View>
        {invite.invited_by ? (
          <View className="flex-row items-start gap-1.5">
            <Icon as={UserCheck} size="sm" className="mt-0.5 text-strong" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {t("join.invitedBy")}{" "}
              <Text variant="badge" className="text-foreground">
                {invite.invited_by}
              </Text>
            </Text>
          </View>
        ) : null}
      </Card>

      <InfoList
        title={t("join.you")}
        rows={[
          { key: "name", icon: User, text: invite.full_name },
          { key: "email", icon: Mail, text: invite.email },
        ]}
      />

      {existing ? (
        <View className="gap-3.5">
          <HintLine>{t("join.hasAccount")}</HintLine>
          {passwordField("password", t("join.password"), Lock, true)}
          <View className="flex-row justify-end">
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push("/coming-soon" as Href)}
              className="min-h-11 justify-center active:opacity-60"
            >
              <Text variant="label" className="text-strong">
                {t("signIn.forgot")}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View className="gap-3.5">
          <Text variant="section" accessibilityRole="header">
            {t("join.password")}
          </Text>
          {passwordField("password", t("join.newPassword"), Lock, false)}
          <View className="-mt-1.5">
            <HintLine>{t("join.passwordHint")}</HintLine>
          </View>
          {passwordField("confirm", t("join.confirmPassword"), ShieldCheck, true)}
        </View>
      )}

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{failure}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}

      <Button variant="primary" size="auth" onPress={() => submit()} isDisabled={isSubmitting}>
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={existing ? LogIn : UserCheck} />}
        <ButtonText>{t(existing ? "join.signInAndJoin" : "join.accept")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}
