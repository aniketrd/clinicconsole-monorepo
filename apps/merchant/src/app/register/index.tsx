import { zodResolver } from "@hookform/resolvers/zod";
import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { z } from "zod";

import { CircleAlert, Eye, EyeOff, IdCard, Lock, LogIn, Mail, UserPlus } from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { Steps } from "@/components/ui/steps";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { authErrorKey } from "@/lib/auth-error";
import { rememberDevice } from "@/lib/clear-local-data";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";

const HOSPITAL_STEP = "/register/hospital" as Href;
const COMING_SOON = "/coming-soon" as Href;

// Supabase's rule for this project: at least 8 characters, letters and digits.
const strongPassword = (value: string) => value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);

// Checked as one object so every field's message shows at once, whichever
// mode is on. Messages are translation keys.
const schema = z
  .object({ existing: z.boolean(), name: z.string(), email: z.string(), password: z.string() })
  .superRefine(({ existing, name, email, password }, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (!existing && !name.trim()) issue("name", "register.nameRequired");
    const trimmed = email.trim();
    if (!trimmed) issue("email", "signIn.emailRequired");
    else if (!z.email().safeParse(trimmed.toLowerCase()).success) issue("email", "errors.invalid_email");
    if (existing && !password) issue("password", "signIn.passwordRequired");
    if (!existing && !strongPassword(password)) issue("password", "register.passwordRule");
  });

type Form = z.infer<typeof schema>;

export default function RegisterOwner() {
  const { t } = useTranslation();
  const signedIn = useAuthStore((state) => Boolean(state.session));
  const [showPassword, setShowPassword] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { existing: false, name: "", email: "", password: "" },
  });
  const existing = useWatch({ control, name: "existing" });

  const submit = handleSubmit(async ({ existing: hasAccount, name, email, password }) => {
    setFailure(null);
    // An owner's session is always kept: registration can resume later.
    await rememberDevice(true);
    const address = email.trim().toLowerCase();
    if (hasAccount) {
      const { error } = await supabase.auth.signInWithPassword({ email: address, password });
      if (error) return setFailure(authErrorKey(error));
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (error) return setFailure(authErrorKey(error));
      // Only when the project still asks people to confirm their email.
      if (!data.session) return setFailure("signIn.emailNotConfirmed");
    }
    router.replace(HOSPITAL_STEP);
  });

  // Resuming: someone signed in with no hospital continues at step 2.
  if (signedIn && !isSubmitting) return <Redirect href={HOSPITAL_STEP} />;

  return (
    <AuthScreen
      title={t("register.title")}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/sign-in" as Href))}
    >
      <Steps
        labels={[t("register.stepOwner"), t("register.stepHospital"), t("register.stepTeam")]}
        current={0}
      />

      <Controller
        control={control}
        name="existing"
        render={({ field: { value, onChange } }) => (
          <Card className="px-[18px] py-2.5">
            <SwitchRow
              label={t("register.haveAccount")}
              value={value}
              disabled={isSubmitting}
              onValueChange={(next) => {
                onChange(next);
                setFailure(null);
                clearErrors();
              }}
            />
          </Card>
        )}
      />

      <View className="mt-1 gap-3.5">
        {existing ? null : (
          <View className="gap-2">
            <Text variant="label" nativeID="register-name">
              {t("register.name")}
            </Text>
            <Controller
              control={control}
              name="name"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input isInvalid={Boolean(errors.name)} isDisabled={isSubmitting}>
                  <InputIcon as={IdCard} />
                  <InputField
                    accessibilityLabelledBy="register-name"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    autoCapitalize="words"
                    autoComplete="name"
                    textContentType="name"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => setFocus("email")}
                  />
                </Input>
              )}
            />
            <FieldError message={errors.name?.message} />
          </View>
        )}

        <View className="gap-2">
          <Text variant="label" nativeID="register-email">
            {t("register.email")}
          </Text>
          <Controller
            control={control}
            name="email"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input isInvalid={Boolean(errors.email)} isDisabled={isSubmitting}>
                <InputIcon as={Mail} />
                <InputField
                  ref={ref}
                  accessibilityLabelledBy="register-email"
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
                  onSubmitEditing={() => setFocus("password")}
                />
              </Input>
            )}
          />
          <FieldError message={errors.email?.message} />
        </View>

        <View className="gap-2">
          <Text variant="label" nativeID="register-password">
            {t("register.password")}
          </Text>
          <Controller
            control={control}
            name="password"
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <Input isInvalid={Boolean(errors.password)} isDisabled={isSubmitting} className="pr-1">
                <InputIcon as={Lock} />
                <InputField
                  ref={ref}
                  accessibilityLabelledBy="register-password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={existing ? "current-password" : "new-password"}
                  textContentType={existing ? "password" : "newPassword"}
                  returnKeyType="go"
                  onSubmitEditing={() => submit()}
                />
                <InputSlot
                  accessibilityRole="button"
                  accessibilityLabel={t(showPassword ? "signIn.hidePassword" : "signIn.showPassword")}
                  onPress={() => setShowPassword((shown) => !shown)}
                >
                  <InputIcon as={showPassword ? EyeOff : Eye} className="text-foreground" />
                </InputSlot>
              </Input>
            )}
          />
          <FieldError message={errors.password?.message} />
        </View>

        {existing ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(COMING_SOON)}
            className="min-h-11 justify-center self-end active:opacity-60"
          >
            <Text variant="label" className="text-strong">
              {t("register.forgot")}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{t(failure)}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}

      <Button variant="primary" size="auth" onPress={() => submit()} isDisabled={isSubmitting}>
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={existing ? LogIn : UserPlus} />}
        <ButtonText>{t(existing ? "register.signInAsOwner" : "register.registerOwner")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}
