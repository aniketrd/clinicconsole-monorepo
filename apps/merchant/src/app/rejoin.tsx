import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { BadgeCheck, KeyRound, LogOut, Mail, User } from "@/components/icons";
import { FormattedField } from "@/components/join/formatted-field";
import { InviteCard } from "@/components/join/invite-card";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { InfoList } from "@/components/ui/info-list";
import { Input, InputIcon } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { signOutAndClear } from "@/lib/clear-local-data";
import { errorMessage } from "@/lib/error-message";
import { cleanInviteCode, formatInviteCode } from "@/lib/invite-code";
import { callRpc } from "@/lib/rpc";
import { membershipsKey } from "@/lib/data-keys";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";

const schema = z.object({
  code: z.string().refine((value) => cleanInviteCode(value).length === 8, "join.codeRequired"),
});

type AcceptResult = { ok: boolean; error?: string; hospital_id?: string };

// 02d Rejoin Hospital: removed earlier, invited again. The code is typed here and
// accepted straight away; invite_accept reactivates the old staff record. Plan 09b.
export default function Rejoin() {
  const { t } = useTranslation();
  const { state, memberships, rejoinInvites } = useCurrentMember();
  const email = useAuthStore((s) => s.session?.user.email);
  const setHospitalId = useHospitalStore((s) => s.setHospitalId);
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  // Set once rejoined, so the state change doesn't bounce this screen first.
  const [joined, setJoined] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
  });

  if (!joined && state !== "rejoin" && state !== "loading") return <Redirect href={"/" as Href} />;

  const fullName = memberships.find((m) => m.member_status === "deactivated")?.full_name;
  const busy = isSubmitting || signingOut;

  const submit = handleSubmit(async ({ code }) => {
    try {
      const result = (await callRpc("invite_accept", { p_code: cleanInviteCode(code) })) as unknown as AcceptResult;
      if (!result.ok || !result.hospital_id) {
        setError("code", { message: `errors.${result.error ?? "invite_invalid"}` });
        return;
      }
      setHospitalId(result.hospital_id);
      await queryClient.invalidateQueries({ queryKey: membershipsKey() });
      setJoined(true);
      router.replace("/" as Href);
    } catch (error) {
      setError("code", { message: errorMessage(error, t) });
    }
  });

  const signOut = async () => {
    setSigningOut(true);
    await signOutAndClear();
    router.replace("/" as Href);
  };

  return (
    <AuthScreen title={t("rejoin.title")}>
      {rejoinInvites.map((invite) => (
        <InviteCard
          key={invite.invite_id}
          caption={t("rejoin.invitedBack")}
          hospitalName={invite.hospital_name}
          hospitalCity={invite.hospital_city}
          role={invite.role}
          invitedBy={invite.invited_by}
          expiresAt={invite.expires_at}
        />
      ))}

      <InfoList
        section="you"
        title={t("join.you")}
        rows={[
          ...(fullName ? [{ key: "name", icon: User, text: fullName }] : []),
          ...(email ? [{ key: "email", icon: Mail, text: email }] : []),
        ]}
      />

      <View className="gap-2">
        <Text variant="label" nativeID="rejoin-code">
          {t("join.inviteCode")}
        </Text>
        <Controller
          control={control}
          name="code"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.code)} isDisabled={busy}>
              <InputIcon as={KeyRound} />
              <FormattedField
                inputRef={ref}
                accessibilityLabelledBy="rejoin-code"
                value={value}
                onChange={onChange}
                format={formatInviteCode}
                onBlur={onBlur}
                placeholder={t("join.codePlaceholder")}
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                maxLength={9}
                className="tracking-[3px]"
                returnKeyType="go"
                onSubmitEditing={() => submit()}
              />
            </Input>
          )}
        />
        <FieldError message={errors.code?.message} />
        <Text variant="caption" className="text-muted-foreground">
          {t("rejoin.codeHint")}
        </Text>
      </View>

      <Button variant="primary" size="auth" onPress={() => submit()} isDisabled={busy}>
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={BadgeCheck} />}
        <ButtonText>{t("rejoin.submit")}</ButtonText>
      </Button>
      <Button variant="tonal" size="auth" onPress={signOut} isDisabled={busy}>
        {signingOut ? <ButtonSpinner /> : <ButtonIcon as={LogOut} />}
        <ButtonText>{t("common.signOut")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}
