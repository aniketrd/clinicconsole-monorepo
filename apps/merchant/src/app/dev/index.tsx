import { useQuery } from "@tanstack/react-query";
import { Link, Redirect, router, Stack, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { useOnline } from "@/hooks/use-online";
import { signOutAndClear } from "@/lib/clear-local-data";
import { errorMessage } from "@/lib/error-message";
import { callRpc } from "@/lib/rpc";
import { devTodayKey } from "@/lib/data-keys";
import { supabase } from "@/lib/supabase";
import { todayTopic } from "@/lib/topics";
import { LANGUAGES, useLanguageStore, type Language } from "@/stores/language-store";
import { useHospitalStore } from "@/stores/hospital-store";

// Tests the plumbing until plan 07 builds real sign-in. Holds no stored passwords.
export default function DevTools() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const { state, member, memberships } = useCurrentMember();
  const online = useOnline();
  const setHospitalId = useHospitalStore((store) => store.setHospitalId);
  const setLanguage = useLanguageStore((store) => store.setLanguage);
  const params = useLocalSearchParams<{
    email?: string;
    password?: string;
    lang?: Language;
    signOut?: string;
    // "1" opens the start gate; a path such as /register/hospital opens that screen.
    open?: string;
  }>();

  // Deep links drive the simulator, which has no tap automation here.
  useEffect(() => {
    if (!__DEV__) return;
    if (params.lang) setLanguage(params.lang);
    if (params.signOut) signOutAndClear();
    if (params.email && params.password) {
      supabase.auth
        .signInWithPassword({ email: params.email, password: params.password })
        .then(({ error }) => {
          setMessage(error ? error.message : "Signed in");
          if (!error && params.open) router.replace((params.open.startsWith("/") ? params.open : "/") as Href);
        });
    }
  }, [params.email, params.password, params.lang, params.signOut, params.open, setLanguage]);

  const hospitalId = member?.hospital_id ?? null;
  const today = useQuery({
    queryKey: devTodayKey(hospitalId),
    queryFn: () => callRpc("today_summary", { p_hospital: hospitalId as string }),
    enabled: Boolean(hospitalId) && member?.role !== "display",
  });
  useLiveUpdates(hospitalId && todayTopic(hospitalId));

  if (!__DEV__) return <Redirect href="/" />;

  const signIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "Signed in");
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-3 p-5"
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: "Developer tools" }} />
      <Text variant="body">
        State: {state}, {online ? "online" : "offline"}
      </Text>
      <Input>
        <InputField placeholder="Email" autoCapitalize="none" value={email} onChangeText={setEmail} />
      </Input>
      <Input>
        <InputField placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
      </Input>
      <Button variant="primary" size="auth" onPress={signIn}>
        <ButtonText>Sign in</ButtonText>
      </Button>
      {message ? <Text variant="caption">{message}</Text> : null}

      {memberships.map((membership) => (
        <Button
          key={membership.member_id}
          variant="tonal"
          onPress={() => setHospitalId(membership.hospital_id)}
        >
          <ButtonText>
            {membership.hospital_name} · {t(`enums.member_role.${membership.role}`)} ·{" "}
            {t(`enums.member_status.${membership.member_status}`)}
          </ButtonText>
        </Button>
      ))}

      <Text variant="caption">
        Today sessions: {today.data ? JSON.stringify(today.data).length : 0} bytes, refreshed{" "}
        {today.dataUpdatedAt ? new Date(today.dataUpdatedAt).toLocaleTimeString() : "never"}
      </Text>
      {today.error ? <Text variant="caption">{errorMessage(today.error, t)}</Text> : null}

      <View className="flex-row gap-2">
        {LANGUAGES.map((language) => (
          <Button key={language} variant="tonal" size="sm" onPress={() => setLanguage(language)}>
            <ButtonText>{language}</ButtonText>
          </Button>
        ))}
      </View>

      <Link href={"/" as Href}>
        <Text variant="body">Open app</Text>
      </Link>
      <Link href={"/dev/gallery" as Href}>
        <Text variant="body">Open design system gallery</Text>
      </Link>
      <Button variant="ghost" onPress={signOutAndClear}>
        <ButtonText>{t("common.signOut")}</ButtonText>
      </Button>
    </ScrollView>
  );
}
