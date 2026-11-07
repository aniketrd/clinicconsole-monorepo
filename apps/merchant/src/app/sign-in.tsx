import { zodResolver } from "@hookform/resolvers/zod";
import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";
import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";

import {
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  Hospital,
  KeyRound,
  Lock,
  LogIn,
  Mail,
} from "@/components/icons";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from "@/components/ui/checkbox";
import { ContactFooter } from "@/components/ui/contact-footer";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { LogoMark, Wordmark } from "@/components/ui/logo";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { rememberDevice } from "@/lib/clear-local-data";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";
import { LANGUAGE_NAMES, LANGUAGES, useLanguageStore } from "@/stores/language-store";

// Messages are translation keys, translated where they are shown.
const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "signIn.emailRequired")
    .toLowerCase()
    .pipe(z.email("errors.invalid_email")),
  password: z.string().min(1, "signIn.passwordRequired"),
  remember: z.boolean(),
});

type Form = z.input<typeof schema>;

const COMING_SOON = "/coming-soon" as Href;

function authErrorKey(error: AuthError): string {
  if (isAuthRetryableFetchError(error)) return "errors.network";
  switch (error.code) {
    case "invalid_credentials":
      return "signIn.invalidCredentials";
    case "email_not_confirmed":
      return "signIn.emailNotConfirmed";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "errors.rate_limited";
    default:
      return "errors.unknown";
  }
}

function FieldError({ message }: { message?: string }) {
  const { t } = useTranslation();
  if (!message) return null;
  return (
    <View className="flex-row items-start gap-1.5">
      <Icon as={CircleAlert} size="sm" className="mt-px text-rose-foreground" />
      <Text variant="caption" className="flex-1 text-rose-foreground">
        {t(message)}
      </Text>
    </View>
  );
}

export default function SignIn() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const signedIn = useAuthStore((state) => Boolean(state.session));
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const [showPassword, setShowPassword] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // Fit steps (DESIGN.md): the full layout, then tighter gaps, then no quote.
  // Each height is measured in its own step; a language change re-measures,
  // since Devanagari runs taller. The logo never shrinks.
  const [viewport, setViewport] = useState(0);
  const [measured, setMeasured] = useState({ language, full: 0, compact: 0 });
  const compact = viewport > 0 && measured.language === language && measured.full > viewport;
  const hideQuote = compact && measured.compact > viewport;

  const {
    control,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Form, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", remember: true },
  });

  const submit = handleSubmit(async ({ email, password, remember }) => {
    setFailure(null);
    await rememberDevice(remember);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setFailure(authErrorKey(error));
      return;
    }
    router.replace("/");
  });

  // A session can arrive while this screen is open (dev tools, another tab).
  if (signedIn && !isSubmitting) return <Redirect href="/" />;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="grow px-4"
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + (compact ? 4 : 16) }}
      onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
      onContentSizeChange={(_, height) => {
        if (!compact) setMeasured({ language, full: height, compact: 0 });
        else if (!hideQuote) setMeasured((current) => ({ ...current, compact: height }));
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View className={`flex-row justify-end border-b-[1.5px] border-border/80 ${compact ? "py-2" : "py-3.5"}`}>
        <Segmented
          shape="pill"
          options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
          value={language}
          onChange={setLanguage}
        />
      </View>

      <View className={`items-center gap-2 ${compact ? "pt-3" : "pt-6"}`}>
        <LogoMark size="xl" />
        <View className={compact ? "mt-1" : "mt-2.5"}>
          <Wordmark size="auth" />
        </View>
        {hideQuote ? null : (
          <Text variant="tagline" className="max-w-[290px] text-center text-muted-foreground">
            {t("signIn.quote")}
          </Text>
        )}
      </View>

      <View className={`gap-2 ${compact ? "mt-4" : "mt-6"}`}>
        <Text variant="label" nativeID="sign-in-email">
          {t("signIn.email")}
        </Text>
        <Controller
          control={control}
          name="email"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.email)} isDisabled={isSubmitting}>
              <InputIcon as={Mail} />
              <InputField
                accessibilityLabelledBy="sign-in-email"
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

        <Text variant="label" nativeID="sign-in-password" className={compact ? "mt-1" : "mt-2"}>
          {t("signIn.password")}
        </Text>
        <Controller
          control={control}
          name="password"
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <Input isInvalid={Boolean(errors.password)} isDisabled={isSubmitting} className="pr-1">
              <InputIcon as={Lock} />
              <InputField
                ref={ref}
                accessibilityLabelledBy="sign-in-password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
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

        <View className={`${compact ? "" : "mt-1.5"} flex-row flex-wrap items-center justify-between gap-x-3`}>
          <Controller
            control={control}
            name="remember"
            render={({ field: { value, onChange } }) => (
              <Checkbox value="remember" isChecked={value} onChange={onChange} isDisabled={isSubmitting}>
                <CheckboxIndicator>
                  <CheckboxIcon as={Check} />
                </CheckboxIndicator>
                <CheckboxLabel>{t("signIn.remember")}</CheckboxLabel>
              </Checkbox>
            )}
          />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(COMING_SOON)}
            className="min-h-11 justify-center active:opacity-60"
          >
            <Text variant="label" className="text-strong">
              {t("signIn.forgot")}
            </Text>
          </Pressable>
        </View>
      </View>

      {failure ? (
        <Notice variant="error" className="mt-4">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{t(failure)}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}

      <Button
        variant="primary"
        size="auth"
        className={compact ? "mt-4" : "mt-6"}
        onPress={() => submit()}
        isDisabled={isSubmitting}
      >
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={LogIn} />}
        <ButtonText>{t("signIn.submit")}</ButtonText>
      </Button>

      <View className={`flex-row items-center gap-3 ${compact ? "mb-2 mt-3.5" : "mb-3.5 mt-[22px]"}`}>
        <View className="h-[1.5px] flex-1 bg-border" />
        <Text variant="caption" className="text-muted-foreground">
          {t("signIn.newHere")}
        </Text>
        <View className="h-[1.5px] flex-1 bg-border" />
      </View>

      <View className="gap-2.5">
        <Button variant="tonal" onPress={() => router.push(COMING_SOON)}>
          <ButtonIcon as={Hospital} />
          <ButtonText>{t("signIn.registerHospital")}</ButtonText>
        </Button>
        <Button variant="tonal" onPress={() => router.push(COMING_SOON)}>
          <ButtonIcon as={KeyRound} />
          <ButtonText>{t("signIn.joinWithCode")}</ButtonText>
        </Button>
      </View>

      <View className={`mt-auto ${compact ? "gap-1 pt-3" : "gap-2 pt-6"}`}>
        <View className="h-[1.5px] bg-border" />
        <ContactFooter onPress={() => router.push(COMING_SOON)} />
      </View>
    </ScrollView>
  );
}
