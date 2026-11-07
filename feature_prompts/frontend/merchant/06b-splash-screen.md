# 06b · Splash screen

Status: done
Scope: frontend (merchant app)

## Goal

Opening the app shows the approved **01b breathing watermark** splash: the logo is on screen from the first frame and beats while the brand, tagline and heart-trace loader come in. After the two-beat intro, once the app knows where to go, it fades out to the right screen.

## Decisions

### Answers from the user (2026-11-06)

- **Design:** 01b breathing watermark (`design/merchant-mobile/03 Splash/01b_splash_watermark/`), not 01a.
- **Duration:** always the full two-beat intro. The background beats start at 0.7s and last 1.4s each, so the second beat settles at about **2.7s**. The splash stays at least that long, and longer if the app isn't ready yet. Then it fades out in 200ms.
- **Tagline:** "Every patient is an atithi." in italic English. In Hindi and Marathi it is translated and set upright in Noto Sans Devanagari: "हर मरीज़ एक अतिथि है।" / "प्रत्येक रुग्ण हा अतिथी आहे." (the design system's own samples).
- **Logo position (changed 2026-11-07 at the user's request):** the logo sits in the upper half, 128pt above the centre (the mockup's ~35% on a 390×844 phone).
  - **iOS:** `splash-icon-ios.png` is the tile padded with transparent space below it, so the native splash, which centres its image, shows the logo at the same spot and the hand-off stays seamless.
  - **Android 12+:** it forces a centred square icon, so there the logo glides up from the centre in 300ms.
  - This replaces the first decision to keep the logo at the centre.
- **Haptics on the beats:** discussed, not added. It needs `expo-haptics` and a physical device, and the animation guidance keeps haptics to user actions.

### From the docs (checked 2026-11-06)

- `expo-splash-screen` (SDK 58): `preventAutoHideAsync()` at module scope, then `SplashScreen.hide()` when the JS splash is on screen. Its fade (`setOptions`) is iOS-only, so it isn't used; the JS splash draws the same first frame, and the native one is hidden instantly behind it.
- **Expo Go shows the app icon, not the native splash** (since SDK 52). The native-to-JS hand-off can only be checked in a release build.
- Reanimated 4.7 CSS animations take percentage keyframes, `animationIterationCount`, `animationDelay` and `animationFillMode`, and animate `react-native-svg` props including `strokeDashoffset`. So the design's `@keyframes` port almost one-to-one, without per-frame JS.
- Android 12+ shows the splash icon inside a 192dp circle. A 132dp square tile (diagonal 187dp) fits whole.

### Design first: values with no token yet

Following the rule that design decisions land in `design/merchant-mobile/` first, step 1 adds these to the design before any code:

| Proposed token | Value | Where it's used in the design |
|---|---|---|
| `tint-strong` | #FFDCC5 | The STAFF pill (`.stag`) on the splash **and** in every app header. Plan 06a used `tint` for the header pill; that was wrong, and this fixes it. |
| `loader-base` | #F1D6C3 | The resting line under the heart-trace loader |
| type `tagline` | Plus Jakarta Sans italic 15/22, muted; Devanagari twin = `body` (16/24, upright) | Splash tagline |
| type `staff-pill` | 12/12 800, +6% tracking, uppercase, 24px pill (26px on the splash) | STAFF pill |

DESIGN.md §7 (Motion → Splash) also gets three notes: the logo sits at screen centre to match the native splash; the minimum is the two-beat intro (~2.7s); the watermark and logo shadow fade in over 300ms so the hand-off from the native splash doesn't pop.

### Defaults picked

- **Plan number 06b:** splash is the app's start, so it goes before sign-in. The roadmap moves 01a/01b from plan 07 to here.
- **"Ready"** means fonts loaded, the auth session read, and, when signed in, the member lookup finished. The splash then covers the blank loading view `src/app/index.tsx` shows today. The routes mount underneath as soon as auth is ready, so the first real screen is already drawn when the splash fades.
- **Reduce motion:** nothing moves (no heartbeat, background beats, entrance slide or loader trace). The resting loader line stays, and everything is visible from the first frame. The minimum duration is kept, so the brand screen behaves the same for everyone.
- **Native splash image:** `assets/images/splash-icon.png` becomes the logo tile with the design's rounded corners (radius 34 at 132). It is made from `arogyasetu-mark.webp` with a pure-Python PNG writer (no new tools) and shown at `imageWidth: 132`. The source WebP is 320px, so the PNG stays 320px (about 2.4×, enough for the 132pt tile). **It's about 130 KB, over the 100 KB asset rule; approving this plan approves it.**
- **Effects with no React Native equivalent:**
  - The watermark's radial edge fade becomes an SVG radial gradient overlay in `background`; no mask library.
  - Its `blur(1.5px)`: none added. The 320px mark scaled to 620 is already that soft; `blurRadius={2}` made it far fainter than the design (found in the simulator comparison).
  - `saturate(.7)` is dropped; at 6% opacity the difference isn't visible.
  - The loader's glow (`drop-shadow`) is approximated by a wider, faint stroke under the moving trace.
  - Its edge fade becomes an SVG linear-gradient mask.
- **Version line:** `v` + `expo-constants` `expoConfig.version`, `caption` style, muted. The design uses 12px at 80% opacity, which has no token, so it uses `caption` (13px) instead.
- **Watermark position:** centred on the logo, the same as in the mockup, where both sit together.
- **Where it lives:** `src/components/system/app-splash.tsx`, rendered by `src/app/_layout.tsx` as an overlay above the `Stack`. It unmounts after the fade, so it costs nothing afterwards.
- **SVG (user, 2026-11-06):** everything the JS splash draws is SVG or text. The banyan mark stays the WebP until the designer provides an SVG, which then replaces it in the logo tile, the watermark and the header with one change in `logo/index.tsx`. The native first frame stays a PNG; `expo-splash-screen` requires an image file.
- **No new dependencies.** It uses `react-native-svg`, `react-native-reanimated`, `expo-image`, `expo-splash-screen` and `expo-constants`, all installed.

## Out of scope

The 01a glow variant; sign-in and the screens after the splash (plan 07); the 1024px store icon (still waiting on the source); Android device testing (no emulator image is installed; see "You need to").

## Steps

### 1. Design first (`design/merchant-mobile/`)

- `05 Design System/tokens.json` and `tokens.css`: add `tint-strong`, `loader-base`, the `tagline` style (+ `hi-`/`mr-` twins) and the `staff-pill` style.
- `04 Design Rules/DESIGN.md`: add the tokens to §2 and §3, and the three splash notes to §7. Set the `Headers` row in §5 to use `tint-strong` for the STAFF pill.
- `05 Design System/components/AppHeader/README.md`: STAFF pill = `tint-strong`, 24px, `staff-pill` type.
- Done when: `tokens.json` parses and every new value appears in DESIGN.md.

### 2. Tokens and type in the app

- `global.css`: `--tint-strong`, `--loader-base` (light and the mirrored dark block), `.type-tagline` (`--font-sans-italic`) with `.type-tagline-deva` = body-deva, and `.type-staff-pill`.
- `src/lib/script.ts`: add `tagline` and `staff-pill` variants (staff-pill capped at 1.3×).
- `src/components/ui/logo/index.tsx`: the Wordmark's STAFF pill uses `bg-tint-strong`, 24px high, `staff-pill` type; a `size="splash"` option makes the brand `splash-name` in `text-strong` with a 26px pill.
- Done when: typecheck passes and the gallery header shows the corrected pill.

### 3. Native splash (`app.json`, `assets/images/splash-icon.png`)

- Generate the rounded tile PNG from `arogyasetu-mark.webp` (sips → PNG, then a scratchpad Python script adds anti-aliased alpha corners, radius 34/132 of the width).
- `expo-splash-screen` plugin: `image` = that PNG, `imageWidth: 132`, `backgroundColor: "#FFFAF4"`, `resizeMode: "contain"`.
- Done when: `npx expo config --type public` shows the new values.

### 4. The splash component (`src/components/system/app-splash.tsx`)

Built with the `emil-design-eng`, `apple-design` and `expo-animation` skills loaded. Layers, back to front:

1. **Background:** solid `bg`. A full-screen `react-native-svg` radial glow (#FFE6D2 at the logo centre, fading to transparent by 58%, the design's `.sp-glow`) beats twice: scale 1→1.06→1.03→1 at 10%/30%, 1400ms, 700ms delay, iteration count 2.
2. **Watermark:** `arogyasetu-mark.webp`, 620×620, centred on the logo, `blurRadius 2`, opacity .06. An SVG radial overlay fades its edges into `bg` (solid from 30% to 68%). It beats twice: opacity .06→.12→.08→.10→.06 and scale 1→1.04→1.01→1.025→1 at 0/10/22/32/55%. It fades in from 0 over 300ms at mount.
3. **Logo:** a 132×132 tile with radius 34, the mark filling it, at the exact screen centre. The shadow `0 10px 30px rgba(168,72,26,.16), 0 2px 6px rgba(43,26,16,.06)` fades in over 300ms. The heartbeat keyframes are scale 1 / 1.07 / .99 / 1.04 / 1 at 0/10/20/30/44%, 1400ms, 700ms delay, infinite, `cubicBezier(.23,1,.32,1)`.
4. **Brand block** (absolutely positioned 18px below the logo tile): the `size="splash"` Wordmark, then the tagline (`tagline` variant, muted, max width 280, centred).
5. **Loader block** (bottom, 44px + safe-area inset): a 200×44 SVG heart trace on the design's path (`M0 22 H70 L78 22 L83 14 L88 22 L92 22 L98 3 L104 41 L109 22 L115 22 L121 17 L127 22 H200`).
   - The base stroke is `loader-base` at 1.8.
   - The moving stroke is `primary` at 2.5, dasharray 80 200, dashoffset 280→0, linear, 1400ms, delay 560ms, infinite.
   - A linear-gradient mask fades both ends.
   - `accessibilityRole="progressbar"` with the label `splash.loading`.
   - The version line sits below it.
6. **Entrance:** wordmark, tagline and loader block each go opacity 0→1 and translateY 8→0 over 420ms with the strong ease-out, delayed 200/260/360ms.
7. **Exit:** a `leaving` prop fades the whole splash to 0 over 200ms with the strong ease-out, then `onExited` fires.

Reduce motion (`useReducedMotion`): no animation names are applied, the entrance is skipped (visible at once), and the moving trace is hidden. The `accessibilityLabel` reads the brand and tagline once.

### 5. Wiring (`src/app/_layout.tsx`, `src/hooks/use-app-ready.ts`)

- `useAppReady()` returns true once `authReady` is set and, if there is a session, `useCurrentMember().state !== 'loading'`.
- The root layout:
  - Once fonts load, it renders `<AppSplash>` and calls `SplashScreen.hide()` in the splash's first layout effect, so the JS splash is on screen before the native one goes.
  - The `Stack` mounts under the splash as soon as auth is ready.
  - A 2700ms timer from the splash mount plus `useAppReady()` set `leaving`. `onExited` unmounts the splash.
- Fonts failing to load must not trap the app: as today, an error counts as done.
- Done when: a cold start in Expo Go shows the splash for about 2.9s and lands on the right screen (dev sign-in when signed out, the role's tab when signed in).

### 6. Strings, gallery, docs

- Add `splash.tagline` and `splash.loading` to `en`/`hi`/`mr`: "Every patient is an atithi." / "हर मरीज़ एक अतिथि है।" / "प्रत्येक रुग्ण हा अतिथी आहे."; "Loading" / "लोड हो रहा है" / "लोड होत आहे". Run `npm run i18n:check`.
- Gallery: a `Splash` section that replays the splash (a Replay button), for checking motion without a cold start.
- Roadmap: 01a/01b move from plan 07 to 06b; add the 06b row.

## Verification

1. Typecheck, lint and `npm run i18n:check` pass.
2. Expo Go, iOS simulator, cold start in English, Hindi and Marathi.
   - Screenshot at about 0.3s, 1.2s and 2.5s, and compare with `01b_splash_watermark/screen.png` and `motion.mp4`: background, watermark, logo, brand, tagline and loader.
   - Check against the `emil-design-eng` and `apple-design` checklists.
   - List the differences, fix them, repeat.
3. Timing: the splash leaves at about 2.7s plus the 200ms fade when ready. With the network off and a saved session, it stays until the member lookup settles, then shows the offline screen.
4. Reduce Motion on (`xcrun simctl` accessibility setting or Settings): nothing moves, everything is visible at once, and the loader shows only its resting line.
5. Release build (`npx expo run:ios --configuration Release`; `ios/` is generated and git-ignored): the native splash shows the rounded tile at screen centre, and the JS splash takes over with no jump or flash. Screen-record the first second to check.
6. Web (`npm run web`): the splash renders, then the app loads.
7. App size: `splash-icon.png` is about 130 KB; nothing else new is over 100 KB.

## AGENTS.md updates

- Design system: add the `tint-strong` and `loader-base` tokens, and `tagline`/`staff-pill` to the variant examples. Add a line saying the app starts with `AppSplash` (01b) for at least the two-beat intro, and that new start-up work must keep `useAppReady()` accurate rather than adding its own loading screen.
- Keep the file within 150 lines (replace, don't append).

## Design document updates

- Frontend section: the start-up sequence (native splash → `AppSplash` → first route) and the "ready" definition.
- Status: plan 06b done. Mark Android splash checks as not yet run if still no emulator.

## You need to

1. Install an Android emulator image (Android Studio → Device Manager), or tell me to skip Android, so the Android 12+ splash icon and hand-off can be checked.
2. As before: a 1024×1024 app icon source when you have it.

## Result

Built 2026-11-07. Opening the app shows the 01b breathing-watermark splash for the two-beat intro, then the right first screen.

- **Design first:** added `tint-strong` (STAFF pill, now also in headers), `loader-base`, the `tagline` and `staff-pill` styles, and splash notes in DESIGN.md §7 (logo position, minimum duration, settle-in fades).
- **App:**
  - `AppSplash` (`src/components/system/app-splash.tsx`) runs all motion as Reanimated CSS animations on the UI thread.
  - `useAppReady` and `useHydrated` are new hooks.
  - `_layout.tsx` mounts the routes under the splash.
  - Native splash images: a 135 KB square tile for Android and a 144 KB padded tile for iOS.
  - The gallery can replay the splash. The splash strings are in all three languages.
- **Changes found while building:**
  - **Watermark blur:** `blurRadius 2` made the watermark far too faint, so it was removed.
  - **Loader position:** the loader sat 35pt too high (the safe-area inset was added on top of the design's 44pt).
  - **Web server render:** it rendered the splash in the wrong language and broke hydration, so the splash now waits for `useHydrated`.
  - **Web loader trace:** animating SVG `strokeDashoffset` crashed Safari's page process, so on web the loader shows only its resting line.

Checked:
- Typecheck, lint and `i18n:check` pass.
- Expo Go on the iOS simulator, compared with `01b screen.png`: English and Hindi, the raised logo position, about 3s to the first screen, and Reduce Motion (only the resting loader line).
- Web: the splash shows and hands off to the routes after hydration.

Not checked:
- The native-to-JS hand-off: needs a release build, which needs a bundle identifier (the user chose to skip it for now). Expo Go shows its own loading screen instead of the native splash.
- Android, including the logo glide: no emulator image.
- The logo image on web: one frame showed an empty tile; not confirmed, because web dev bundling was too slow.

