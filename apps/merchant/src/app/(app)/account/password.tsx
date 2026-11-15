import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { z } from "zod";

import { Check, CircleAlert, KeyRound, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { Text } from "@/components/ui/text";
import { useDoneToast } from "@/hooks/use-done-toast";
import { authErrorKey } from "@/lib/auth-error";
import { strongPassword } from "@/lib/password";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";

// The auth config's rule: at least 8 characters, letters and digits.
const schema = z
  .object({ current: z.string(), next: z.string(), confirm: z.string() })
  .superRefine(({ current, next, confirm }, ctx) => {
    if (!current) ctx.addIssue({ code: "custom", path: ["current"], message: "password.currentRequired" });
    if (!strongPassword(next)) ctx.addIssue({ code: "custom", path: ["next"], message: "register.passwordRule" });
    else if (next !== confirm) ctx.addIssue({ code: "custom", path: ["confirm"], message: "join.passwordMismatch" });
  });
type Form = z.infer<typeof schema>;

// 26c Change Password (plan 26). The current password is checked by signing in with it
// ("Secure password change" is off, so updateUser needs no nonce), then it is replaced.
export default function ChangePassword() {
  const { t } = useTranslation();
  const toast = useDoneToast();
  const email = useAuthStore((state) => state.session?.user.email) ?? "";
  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { current: "", next: "", confirm: "" } });

  const submit = handleSubmit(async (form) => {
    const check = await supabase.auth.signInWithPassword({ email, password: form.current });
    if (check.error) {
      if (check.error.code === "invalid_credentials") setError("current", { message: "password.wrongCurrent" });
      else setError("root", { message: t(authErrorKey(check.error)) });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: form.next });
    if (error) {
      setError("root", { message: t(authErrorKey(error)) });
      return;
    }
    toast(t("password.changed"));
    router.back();
  });

  const field = (name: FieldPath<Form>, label: string, next: FieldPath<Form> | null, hint?: string) => (
    <View className="gap-2">
      <Text variant="label" nativeID={`password-${name}`}>
        {label}
      </Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { ref, value, onChange, onBlur } }) => (
          <Input isInvalid={Boolean(errors[name])} isDisabled={isSubmitting}>
            <InputIcon as={KeyRound} />
            <InputField
              ref={ref}
              accessibilityLabelledBy={`password-${name}`}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={name === "current" ? "current-password" : "new-password"}
              textContentType={name === "current" ? "password" : "newPassword"}
              returnKeyType={next ? "next" : "go"}
              submitBehavior={next ? "submit" : undefined}
              onSubmitEditing={() => (next ? setFocus(next) : submit())}
            />
          </Input>
        )}
      />
      {hint ? (
        <Text variant="caption" className="text-muted-foreground">
          {hint}
        </Text>
      ) : null}
      <FieldError message={errors[name]?.message} />
    </View>
  );

  return (
    <InnerScreen
      title={t("password.title")}
      primary={
        <Button variant="primary" size="dock" onPress={() => submit()} isDisabled={isSubmitting}>
          {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{t("password.change")}</ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()} isDisabled={isSubmitting}>
          <ButtonIcon as={X} />
          <ButtonText>{t("password.cancel")}</ButtonText>
        </Button>
      }
    >
      {field("current", t("password.current"), "next")}
      {field("next", t("password.new"), "confirm", t("join.passwordHint"))}
      {field("confirm", t("password.confirm"), null)}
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
