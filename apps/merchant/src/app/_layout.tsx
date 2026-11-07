import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Uniwind } from "uniwind";

import { AppSplash, SPLASH_FADE_MS, SPLASH_MIN_MS } from "@/components/system/app-splash";
import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import { useAppReady } from "@/hooks/use-app-ready";
import { useTokenColors } from "@/hooks/use-token-colors";
import "@/lib/i18n";
import { persistOptions, queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/stores/auth-store";
import "@/global.css";

SplashScreen.preventAutoHideAsync();
// Setu Light only for now; set before the first render so a dark device
// never shows a frame without tokens.
Uniwind.setTheme("light");

// Native splash → AppSplash (same first frame) → first route. Routes mount
// under the splash as soon as the session is read, so the first screen is
// already drawn when the splash fades.
function AppStart() {
  const authReady = useAuthStore((state) => state.ready);
  const appReady = useAppReady();
  const [introDone, setIntroDone] = useState(false);
  const [gone, setGone] = useState(false);
  const leaving = introDone && appReady;

  useEffect(() => {
    const timer = setTimeout(() => setIntroDone(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setGone(true), SPLASH_FADE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <>
      {authReady ? <Stack screenOptions={{ headerShown: false }} /> : null}
      {gone ? null : <AppSplash leaving={leaving} onShown={() => SplashScreen.hide()} />}
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    "PlusJakartaSans-Regular": require("@/assets/fonts/PlusJakartaSans-Regular.ttf"),
    "PlusJakartaSans-Italic": require("@/assets/fonts/PlusJakartaSans-Italic.ttf"),
    "PlusJakartaSans-Medium": require("@/assets/fonts/PlusJakartaSans-Medium.ttf"),
    "PlusJakartaSans-SemiBold": require("@/assets/fonts/PlusJakartaSans-SemiBold.ttf"),
    "PlusJakartaSans-Bold": require("@/assets/fonts/PlusJakartaSans-Bold.ttf"),
    "PlusJakartaSans-ExtraBold": require("@/assets/fonts/PlusJakartaSans-ExtraBold.ttf"),
    "NotoSansDevanagari-Regular": require("@/assets/fonts/NotoSansDevanagari-Regular.ttf"),
    "NotoSansDevanagari-Medium": require("@/assets/fonts/NotoSansDevanagari-Medium.ttf"),
    "NotoSansDevanagari-SemiBold": require("@/assets/fonts/NotoSansDevanagari-SemiBold.ttf"),
    "NotoSansDevanagari-Bold": require("@/assets/fonts/NotoSansDevanagari-Bold.ttf"),
    "NotoSansDevanagari-ExtraBold": require("@/assets/fonts/NotoSansDevanagari-ExtraBold.ttf"),
  });
  const [background, card, text, border, primary] = useTokenColors([
    "--color-background",
    "--color-card",
    "--color-foreground",
    "--color-border",
    "--color-strong",
  ]);

  const fontsDone = loaded || Boolean(error);

  // Fonts failing to load must not trap the app: an error counts as done.
  // Until then the native splash stays up.
  if (!fontsDone) {
    return null;
  }

  const base = DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: background ?? base.colors.background,
      card: card ?? base.colors.card,
      text: text ?? base.colors.text,
      border: border ?? base.colors.border,
      primary: primary ?? base.colors.primary,
    },
  };

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <ThemeProvider value={theme}>
        <GluestackUIProvider mode="light">
          <AppStart />
        </GluestackUIProvider>
      </ThemeProvider>
    </PersistQueryClientProvider>
  );
}
