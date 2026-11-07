import Constants from "expo-constants";
import { Image } from "expo-image";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
  type CSSAnimationKeyframes,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Defs,
  LinearGradient,
  Mask,
  Path,
  RadialGradient,
  Rect,
  Stop,
  type PathProps,
} from "react-native-svg";

import { Text } from "@/components/ui/text";
import { Wordmark } from "@/components/ui/logo";
import { useHydrated } from "@/hooks/use-hydrated";
import { useTokenColors } from "@/hooks/use-token-colors";

// Splash 01b, breathing watermark (design/merchant-mobile/03 Splash). The logo
// is on screen from the first frame, LOGO_LIFT above the centre, exactly where
// the iOS native splash draws it (its image is padded below the logo). Android
// 12+ can only centre a square icon, so there the logo glides up from the
// centre as the text comes in. The heartbeat runs every 1.4s; the background beats twice and
// rests. Everything here is a predetermined loop, so it runs as Reanimated CSS
// animations on the UI thread and stays smooth while the app loads.

const MARK = require("@/assets/images/arogyasetu-mark.webp");
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const BEAT = 1400;
const BEAT_START = 700;
const LOGO = 132;
// Matches the padding in assets/images/splash-icon-ios.png; puts the logo at
// the mockup's ~35% on a 390x844 phone.
const LOGO_LIFT = 128;
const WATERMARK = 620;
// The design's loader path, in a 200x44 box.
const TRACE =
  "M0 22 H70 L78 22 L83 14 L88 22 L92 22 L98 3 L104 41 L109 22 L115 22 L121 17 L127 22 H200";

// The splash stays at least this long: the second background beat settles
// at about 2.7s. The fade-out follows.
export const SPLASH_MIN_MS = 2700;
export const SPLASH_FADE_MS = 200;

// Reanimated reads CSS animations from `style`, including SVG props such as
// strokeDashoffset, but its Path types don't declare `style`.
const AnimatedPath = Animated.createAnimatedComponent(
  Path,
) as unknown as ComponentType<PathProps & { style?: object }>;

// lub-dub: strong beat, softer echo, long rest.
const HEARTBEAT: CSSAnimationKeyframes = {
  "0%": { transform: [{ scale: 1 }] },
  "10%": { transform: [{ scale: 1.07 }] },
  "20%": { transform: [{ scale: 0.99 }] },
  "30%": { transform: [{ scale: 1.04 }] },
  "44%": { transform: [{ scale: 1 }] },
  "100%": { transform: [{ scale: 1 }] },
};
const GLOW_BEAT: CSSAnimationKeyframes = {
  "0%": { transform: [{ scale: 1 }] },
  "10%": { transform: [{ scale: 1.06 }] },
  "30%": { transform: [{ scale: 1.03 }] },
  "55%": { transform: [{ scale: 1 }] },
  "100%": { transform: [{ scale: 1 }] },
};
const WATERMARK_BEAT: CSSAnimationKeyframes = {
  "0%": { opacity: 0.06, transform: [{ scale: 1 }] },
  "10%": { opacity: 0.12, transform: [{ scale: 1.04 }] },
  "22%": { opacity: 0.08, transform: [{ scale: 1.01 }] },
  "32%": { opacity: 0.1, transform: [{ scale: 1.025 }] },
  "55%": { opacity: 0.06, transform: [{ scale: 1 }] },
  "100%": { opacity: 0.06, transform: [{ scale: 1 }] },
};
const RISE: CSSAnimationKeyframes = {
  from: { opacity: 0, transform: [{ translateY: 8 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};
const FADE_IN: CSSAnimationKeyframes = {
  from: { opacity: 0 },
  to: { opacity: 1 },
};
const GLIDE_UP: CSSAnimationKeyframes = {
  from: { transform: [{ translateY: LOGO_LIFT }] },
  to: { transform: [{ translateY: 0 }] },
};
const GLIDE = {
  animationName: GLIDE_UP,
  animationDuration: 300,
  animationFillMode: "both" as const,
  animationTimingFunction: EASE_OUT,
};

function beat(
  keyframes: CSSAnimationKeyframes,
  iterations: number | "infinite",
) {
  return {
    animationName: keyframes,
    animationDuration: BEAT,
    animationDelay: BEAT_START,
    animationIterationCount: iterations,
    animationTimingFunction: EASE_OUT,
  };
}

function entrance(delay: number) {
  return {
    animationName: RISE,
    animationDuration: 420,
    animationDelay: delay,
    animationFillMode: "both" as const,
    animationTimingFunction: EASE_OUT,
  };
}

// The watermark and the logo shadow aren't in the native splash, so they fade
// in rather than pop when this screen takes over.
const SETTLE_IN = {
  animationName: FADE_IN,
  animationDuration: 300,
  animationFillMode: "both" as const,
  animationTimingFunction: EASE_OUT,
};

type AppSplashProps = {
  leaving: boolean;
  // Called once, after the first layout, so the native splash can hide
  // behind an identical frame.
  onShown: () => void;
};

export function AppSplash({ leaving, onShown }: AppSplashProps) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [background, primary, loaderBase] = useTokenColors([
    "--color-background",
    "--color-primary",
    "--color-loader-base",
  ]);
  const hydrated = useHydrated();
  const bg = background ?? "#FFFAF4";
  const still = reducedMotion;

  // On web the server can't know the saved language or the screen, so it
  // draws only the background and the splash appears once hydrated.
  if (!hydrated) {
    return <View className="bg-background" style={StyleSheet.absoluteFill} />;
  }

  const cx = width / 2;
  // The logo's centre; the glow, watermark and brand block follow it.
  const cy = height / 2 - LOGO_LIFT;
  // CSS radial-gradient(circle ...) sizes to the farthest corner.
  const glowRadius = Math.hypot(cx, Math.max(cy, height - cy));
  const glide = Platform.OS === "android" && !still;
  const version = Constants.expoConfig?.version;

  return (
    <Animated.View
      onLayout={onShown}
      accessible
      accessibilityLabel={`ArogyaSetu STAFF. ${t("splash.tagline")}`}
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: bg,
          opacity: leaving ? 0 : 1,
          transitionProperty: "opacity",
          transitionDuration: SPLASH_FADE_MS,
          transitionTimingFunction: EASE_OUT,
        },
      ]}
    >
      {/* Warm glow at the logo, beating twice. */}
      <Animated.View
        style={[StyleSheet.absoluteFill, still ? null : beat(GLOW_BEAT, 2)]}
      >
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient
              id="glow"
              cx={cx}
              cy={cy}
              r={glowRadius}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor="#FFE6D2" stopOpacity={1} />
              <Stop offset="0.26" stopColor="#FFE6D2" stopOpacity={0.55} />
              <Stop offset="0.58" stopColor={bg} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#glow)" />
        </Svg>
      </Animated.View>

      {/* Breathing watermark: the mark, large and faint, its edges faded
          into the background. */}
      <Animated.View
        style={[
          {
            position: "absolute",
            left: cx - WATERMARK / 2,
            top: cy - WATERMARK / 2,
            width: WATERMARK,
            height: WATERMARK,
          },
          SETTLE_IN,
        ]}
      >
        <Animated.View
          needsOffscreenAlphaCompositing={Platform.OS === "android"}
          style={[
            { flex: 1, opacity: 0.06 },
            still ? null : beat(WATERMARK_BEAT, 2),
          ]}
        >
          {/* The 320px mark scaled to 620 is already as soft as the design's
              1.5px blur, so no blur is added. */}
          <Image
            source={MARK}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
          <Svg
            width={WATERMARK}
            height={WATERMARK}
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient
                id="fade"
                cx={WATERMARK / 2}
                cy={WATERMARK / 2}
                r={(WATERMARK / 2) * Math.SQRT2}
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0.3" stopColor={bg} stopOpacity={0} />
                <Stop offset="0.68" stopColor={bg} stopOpacity={1} />
              </RadialGradient>
            </Defs>
            <Rect width={WATERMARK} height={WATERMARK} fill="url(#fade)" />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Logo tile, exactly where the iOS native splash draws it. */}
      <Animated.View
        style={[
          {
            position: "absolute",
            left: cx - LOGO / 2,
            top: cy - LOGO / 2,
            width: LOGO,
            height: LOGO,
          },
          glide ? GLIDE : null,
        ]}
      >
        <Animated.View
          style={[{ flex: 1 }, still ? null : beat(HEARTBEAT, "infinite")]}
        >
          <Animated.View
            className="bg-tint"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: 34,
                boxShadow:
                  "0 10px 30px rgba(168,72,26,.16), 0 2px 6px rgba(43,26,16,.06)",
              },
              SETTLE_IN,
            ]}
          />
          <View
            className="flex-1 overflow-hidden bg-tint"
            style={{ borderRadius: 34 }}
          >
            <Image
              source={MARK}
              style={{ width: LOGO, height: LOGO }}
              contentFit="cover"
            />
          </View>
        </Animated.View>
      </Animated.View>

      {/* Brand and tagline, below the logo. */}
      <View
        className="absolute inset-x-4 items-center gap-2.5"
        style={{ top: cy + LOGO / 2 + 18 }}
      >
        <Animated.View style={still ? null : entrance(200)}>
          <Wordmark size="splash" />
        </Animated.View>
        <Animated.View
          style={[{ maxWidth: 280 }, still ? null : entrance(260)]}
        >
          <Text variant="tagline" className="text-center text-muted-foreground">
            {t("splash.tagline")}
          </Text>
        </Animated.View>
      </View>

      {/* Heart-trace loader and version. */}
      <Animated.View
        className="absolute inset-x-0 items-center gap-3"
        // The design's 44pt already clears the home indicator; the inset only
        // matters on taller ones.
        style={[{ bottom: Math.max(44, insets.bottom + 10) }, still ? null : entrance(360)]}
      >
        <Svg
          width={200}
          height={44}
          viewBox="0 0 200 44"
          accessibilityRole="progressbar"
          accessibilityLabel={t("splash.loading")}
        >
          <Defs>
            <LinearGradient
              id="edge"
              x1="0"
              y1="0"
              x2="200"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor="#fff" stopOpacity={0} />
              <Stop offset="0.2" stopColor="#fff" stopOpacity={1} />
              <Stop offset="0.8" stopColor="#fff" stopOpacity={1} />
              <Stop offset="1" stopColor="#fff" stopOpacity={0} />
            </LinearGradient>
            <Mask
              id="ends"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="200"
              height="44"
            >
              <Rect width={200} height={44} fill="url(#edge)" />
            </Mask>
          </Defs>
          <Path
            d={TRACE}
            mask="url(#ends)"
            fill="none"
            stroke={loaderBase ?? "#F1D6C3"}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Not on web: animating an SVG strokeDashoffset there crashed
              Safari's page process (found 2026-11-07); the resting line shows. */}
          {still || Platform.OS === "web" ? null : (
            <>
              {/* A wide faint stroke under the trace stands in for the
                  design's drop-shadow glow. */}
              <AnimatedPath
                d={TRACE}
                mask="url(#ends)"
                fill="none"
                stroke={primary ?? "#FFB27A"}
                strokeOpacity={0.3}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="80 200"
                style={TRACE_STYLE}
              />
              <AnimatedPath
                d={TRACE}
                mask="url(#ends)"
                fill="none"
                stroke={primary ?? "#FFB27A"}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="80 200"
                style={TRACE_STYLE}
              />
            </>
          )}
        </Svg>
        {version ? (
          <Text variant="caption" className="text-muted-foreground">
            v{version}
          </Text>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

// The trace sweeps once per heartbeat, starting a little before the beat.
const TRACE_STYLE = {
  strokeDashoffset: 280,
  animationName: {
    from: { strokeDashoffset: 280 },
    to: { strokeDashoffset: 0 },
  },
  animationDuration: BEAT,
  animationDelay: BEAT_START - 140,
  animationIterationCount: "infinite" as const,
  animationTimingFunction: "linear" as const,
};
