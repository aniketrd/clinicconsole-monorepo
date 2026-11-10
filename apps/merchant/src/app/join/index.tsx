import { zodResolver } from "@hookform/resolvers/zod";
import { router, type Href } from "expo-router";
import { useRef, useState, type ComponentProps, type ComponentRef, type Ref } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { BadgeCheck, CircleAlert, IdCard, KeyRound, Mail } from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { Text } from "@/components/ui/text";
import { AppError } from "@/lib/app-error";
import { errorMessage } from "@/lib/error-message";
import { cleanInviteCode, formatHospitalCode, formatInviteCode } from "@/lib/invite-code";
import { callRpc } from "@/lib/rpc";
import { useFormattedField, type CaretTarget } from "@/hooks/use-formatted-field";
import { useJoinStore, type CheckedInvite } from "@/stores/join-store";

const schema = z.object({
  email: z.string().trim().toLowerCase().min(1, "signIn.emailRequired").pipe(z.email("errors.invalid_email")),
  hospitalId: z.string().regex(/^[A-Z]{3}-[A-Z]{2}-[0-9]{4}$/, "join.hospitalIdRequired"),
  code: z.string().refine((value) => cleanInviteCode(value).length === 8, "join.codeRequired"),
});

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

type CheckResult = Omit<CheckedInvite, "code"> & { ok: boolean; error?: string };

// 05a Join with Invite Code: email, Hospital ID and code are checked together
// while signed out; the account is made or signed in on 05b.
export default function JoinWithCode() {
  const { t } = useTranslation();
  const setInvite = useJoinStore((state) => state.setInvite);
  const [failure, setFailure] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", hospitalId: "", code: "" },
  });

  const submit = handleSubmit(async ({ email, hospitalId, code }) => {
    setFailure(null);
    try {
      const result = (await callRpc("invite_check", {
        p_email: email,
        p_hospital_code: hospitalId,
        p_code: cleanInviteCode(code),
      })) as unknown as CheckResult;
      if (!result.ok) throw new AppError(result.error ?? "invite_invalid");
      setInvite({ ...result, code: cleanInviteCode(code) });
      router.push("/join/accept" as Href);
    } catch (error) {
      setFailure(errorMessage(error, t));
    }
  });

  return (
    <AuthScreen
      title={t("join.title")}
      subtitle={t("join.subtitle")}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/sign-in" as Href))}
    >
      <View className="gap-3.5">
        <View className="gap-2">
          <Text variant="label" nativeID="join-email">
            {t("join.email")}
          </Text>
          <Controller
            control={control}
            name="email"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input isInvalid={Boolean(errors.email)} isDisabled={isSubmitting}>
                <InputIcon as={Mail} />
                <InputField
                  ref={ref}
                  accessibilityLabelledBy="join-email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="username"
                  keyboardType="email-address"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => setFocus("hospitalId")}
                />
              </Input>
            )}
          />
          <FieldError message={errors.email?.message} />
        </View>

        <View className="gap-2">
          <Text variant="label" nativeID="join-hospital">
            {t("join.hospitalId")}
          </Text>
          <Controller
            control={control}
            name="hospitalId"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input isInvalid={Boolean(errors.hospitalId)} isDisabled={isSubmitting}>
                <InputIcon as={IdCard} />
                <FormattedField
                  inputRef={ref}
                  accessibilityLabelledBy="join-hospital"
                  value={value}
                  onChange={onChange}
                  format={formatHospitalCode}
                  onBlur={onBlur}
                  placeholder={t("join.hospitalIdPlaceholder")}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  autoComplete="off"
                  maxLength={11}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => setFocus("code")}
                />
              </Input>
            )}
          />
          <FieldError message={errors.hospitalId?.message} />
        </View>

        <View className="gap-2">
          <Text variant="label" nativeID="join-code">
            {t("join.inviteCode")}
          </Text>
          <Controller
            control={control}
            name="code"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input isInvalid={Boolean(errors.code)} isDisabled={isSubmitting}>
                <InputIcon as={KeyRound} />
                <FormattedField
                  inputRef={ref}
                  accessibilityLabelledBy="join-code"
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
        </View>
      </View>

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{failure}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}

      <Button variant="primary" size="auth" onPress={() => submit()} isDisabled={isSubmitting}>
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={BadgeCheck} />}
        <ButtonText>{t("join.verify")}</ButtonText>
      </Button>
      <Text variant="body" className="text-center text-muted-foreground">
        {t("join.expiredHint")}
      </Text>
    </AuthScreen>
  );
}

type FormattedFieldProps = Omit<ComponentProps<typeof InputField>, "value" | "onChangeText" | "selection"> & {
  inputRef: Ref<ComponentRef<typeof InputField>>;
  value: string;
  onChange: (value: string) => void;
  format: (text: string) => string;
};

// An InputField that re-formats as the person types and keeps the caret in place.
function FormattedField({ inputRef, value, onChange, format, ...rest }: FormattedFieldProps) {
  const input = useRef<CaretTarget | null>(null);
  const onChangeText = useFormattedField(value, onChange, format, input);
  return (
    <InputField
      {...rest}
      ref={(node) => {
        input.current = node as CaretTarget | null;
        if (typeof inputRef === "function") inputRef(node);
      }}
      value={value}
      onChangeText={onChangeText}
    />
  );
}
