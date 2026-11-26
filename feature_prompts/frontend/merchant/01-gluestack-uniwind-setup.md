# 01 · gluestack UI and UniWind setup

Status: done
Scope: frontend (merchant app)

## Goal

Developers can build screens with gluestack components and UniWind `className` styling on iOS, Android and web, with light and dark mode following the device.

## Decisions

- gluestack-ui v5 (CLI 5.0.3), set up with `npx gluestack-ui@latest init --uniwind`. v3 is not an option: UniWind support arrived in v4.1.
- UniWind 1.13.x with Tailwind CSS v4. No NativeWind, no PostCSS, no `tailwind.config.js`.
- Components live in `src/components/ui`, passed with `--path`, because the CLI default of `components/ui` sits outside `src/`. Import them as `@/components/ui/...`.
- `global.css` lives at the project root, as UniWind recommends. It is imported from `src/app/_layout.tsx`, never from an entry file. Tailwind skips `example/` because it is gitignored.
- UniWind's generated types go to `src/uniwind-types.d.ts`, where TypeScript finds them automatically. Commit this file so typecheck passes on a fresh clone.
- `withUniwindConfig` is the outermost Metro wrapper, and `cssEntryFile` is a relative path string.
- Components: only init's essentials (icon, overlay, toast) plus Button. Later features add the rest.
- Color mode: `GluestackUIProvider` with `mode="system"`, matching `userInterfaceStyle: automatic` in `app.json`.
- Tokens: gluestack's defaults in `global.css` until designs arrive. Theme blocks stay at the top level of `@layer theme`, because tokens fail on web otherwise.
- The placeholder `src/app/index.tsx` becomes a small smoke screen, so there is something to check. The first real feature replaces it.
- Package manager: npm, the default, since the project has `package-lock.json`.
- Added during Step 1, approved by the user: set up Expo's ESLint, since the project had none and AGENTS.md requires lint to pass.
- Added during Step 1, approved by the user: exclude `example/` from `tsconfig.json`, since its errors were the only typecheck failures. The folder stays in place.
- Approving this plan also approves the new dependencies: `uniwind`, `tailwindcss`, `@gluestack-ui/core`, `@gluestack-ui/utils`, `react-native-svg`, and anything else the CLI installs. Step 2 lists the full set.

## Out of scope

- Designing the Clinic Console design system or brand tokens.
- A manual light/dark toggle.
- Any other stack piece, such as Zustand, Supabase or i18n.
- UniWind Pro.
- EAS or development build setup.

## Steps

### 1. Check the starting point

Run `npx tsc --noEmit` and `npx expo lint`, and record the results so later failures can be told apart from existing ones. `expo lint` may offer to set up ESLint because the project has no config. If it does, stop and tell the user, since that adds a dependency this plan doesn't list. Check that the project path has no spaces, because spaces make UniWind hang on "tailwindcss rebuilding". Note that `AGENTS.md` and `CLAUDE.md` already have uncommitted edits. Leave those edits intact.

Done when: the baseline results are recorded.

### 2. Run gluestack init

From the project root, run:

`npx gluestack-ui@latest init --uniwind --path src/components/ui --use-npm`

Answer prompts by hand so each one is seen. If the CLI hits a peer dependency error, because this project is on React 19.3 and React Native 0.88, retry with `npm install --legacy-peer-deps` and record that in Notes. If the CLI cannot honour `--path` or fails partway, stop and explain.

Afterwards, review the full `git status` and `git diff`, and list every package added.

Done when: `gluestack-ui.config.json`, `metro.config.js`, `global.css` and `src/components/ui/gluestack-ui-provider` exist, and the packages are installed.

### 3. Correct the generated setup

The CLI writes for a generic project, so check each of these against the Decisions and fix any that differ:

- `gluestack-ui.config.json` points at `src/components/ui`.
- `metro.config.js` uses `withUniwindConfig` as the outermost wrapper, with `cssEntryFile: './global.css'`, `dtsFile: './src/uniwind-types.d.ts'` and `extraThemes` if the CLI's global.css needs it.
- `global.css` imports `tailwindcss` and `uniwind`, has light and dark tokens, and keeps theme blocks at the top level of `@layer theme`.
- `tailwind.config.js`, `postcss.config.*` and `nativewind` are absent. The CLI docs say it configures `tailwind.config.js`, so delete it if it appears on the UniWind path.
- `babel.config.js`: UniWind needs no Babel preset. Delete the file if the CLI's version adds nothing the Expo default lacks, and keep `reactCompiler` working.
- `tsconfig.json` still has both existing `@/*` and `@/assets/*` paths, plus anything the CLI needs.
- Run `npx expo install --fix` so native packages such as `react-native-svg` match SDK 58, then run `npx expo-doctor`.

Done when: the config matches the Decisions and `expo-doctor` reports no new problems from this work.

### 4. Wire up the root layout

In `src/app/_layout.tsx`, import `global.css` and wrap the `Stack` in `GluestackUIProvider` with `mode="system"`. Check what the CLI already wrote first, so nothing ends up doubled. Keep the file's existing double-quote style.

Done when: the app boots with the provider in place.

### 5. Add Button and the smoke screen

Run `npx gluestack-ui@latest add button`. Then rewrite `src/app/index.tsx` to use `className` instead of `StyleSheet`: a `bg-background` screen, a `text-foreground` label, and a gluestack `Button` with `ButtonText`. Use only token classes that exist in the generated `global.css`, and confirm the Button press feedback works.

Done when: `npx expo start` generates `src/uniwind-types.d.ts` and the screen renders with token colors.

### 6. Close out

Run Verification, add `## Result`, set `Status: done`, make the AGENTS.md updates below, and give the report described in AGENTS.md under Reporting.

## Verification

- `npx tsc --noEmit` passes.
- `npx expo lint` passes, or matches the Step 1 baseline.
- `npx expo-doctor` reports nothing new.
- iOS simulator: the smoke screen shows token colors and the Button responds to a press. Take a screenshot.
- Switch the simulator to dark mode with `xcrun simctl ui booted appearance dark`. The background and text change. Take a screenshot.
- Web: `npx expo start --web` renders the same screen, in both modes. This also confirms `web.output: "server"` works with UniWind, which its docs don't cover.
- Android, if an emulator is available. If not, report it as not checked.
- End to end: stop Metro, run `npx expo start --clear`, and confirm the screen loads styled on iOS from a clean cache.

## AGENTS.md updates

- **Who owns what, Styling:** note that `global.css` is at the project root and imported from `src/app/_layout.tsx`, and that tokens stay at the top level of `@layer theme`.
- **Who owns what, UI components:** note that components live in `src/components/ui`, and import from `@/components/ui/...`.
- **Commands:** replace the `init` line, since init is done, and keep the `add` line.
- Record any peer dependency workaround Step 2 needed.

## Result

gluestack-ui v5 and UniWind 1.13 are running. The smoke screen renders on iOS in light and dark from a clean cache, and on web through server rendering. Typecheck, lint, expo-doctor and iOS, Android and web bundles pass. Not exercised: a Button tap, Android at runtime, and web dark mode in a browser.

Differences from the plan:

- Init ran with `--yes`, because the shell can't answer prompts.
- Init treated `example/src/global.css` as the project's CSS and overwrote it. Its output moved to the root `global.css`, and the sample file was restored from `expo-template-default@58.0.30`.
- Init wrote no `gluestack-ui.config.json` and no separate icon, overlay or toast folders. `add` needs `--path` each time as a result.
- Init added `.npmrc` with `legacy-peer-deps=true`, and `@/*` -> `./*` in `tsconfig.json`, which `@/global.css` relies on. Both stayed.
- `babel.config.js` and `babel-plugin-module-resolver` were removed, and `react-native-safe-area-context` went back to the SDK 58 version.
- Init imported `SafeAreaListener`, `GestureHandlerRootView` and `Uniwind` into the layout without using them. They were removed, so UniWind safe-area classes are not wired up yet.
- Added Expo Router's `ThemeProvider`, because the navigation header stayed white in dark mode without it.
- Extra packages from the CLI: `@expo/html-elements`, `@legendapp/motion`, `react-aria`, `react-stately`, `tailwind-variants`.
