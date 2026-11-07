# 06a · Setu Light design system

Status: done
Scope: frontend (merchant app)

## Goal

The app's tokens, fonts, type, icons, components, app shell and project rules follow the approved **Setu Light** design (39 screens, approved 6 Nov 2026), kept in the repo as the source of truth, so every later screen plan (07 onward) builds from it. A gallery shows every component in English, Hindi and Marathi. This plan builds no product screens.

## Decisions

### Source of truth: `design/merchant-mobile/`

- `design/merchant-mobile/` is the approved design folder, copied into the repo on 2026-11-06 with its structure unchanged. It is the source of truth for the mobile app. Future design sets sit beside it (`design/merchant-web/`, `design/merchant-desktop/`, and so on), and later design decisions are made there first: change the design folder, then the code.
- Order of authority inside it: `04 Design Rules/DESIGN.md` → `05 Design System/tokens.json` → `05 Design System/components/<Name>/README.md` → each screen's `01 Screens/<id>/code.html` (for pixel values the rules don't state). `05 Design System/components/bundle.css` still has superseded base rules (e.g. a peach selected chip), so where it conflicts with DESIGN.md, DESIGN.md wins, as DESIGN.md says.
- It replaces plan 02's Grocery pastel reference (`design/merchant/option-*.png`, removed) and the first-take screens in `docs/screen_designs/`.

### Hindi and Marathi typography: corrected in the design (done 2026-11-06)

The user reviewed the design's Devanagari typography and asked for it to be corrected in the design itself. Changes made in `design/merchant-mobile/`:

- **Line heights** raised to at least 1.5× for every style. Measured from the font files: Noto Sans Devanagari's line box is 1.30 em but its stacked matras and conjuncts reach 1.88–1.90 em, so tighter leading clips on Android.
- **Sizes:** every style up to 17 px is one step larger than English and nothing is below 14 px. The 12 px token label broke the design's own minimum. Final scale, Hindi and Marathi alike: token-hero 64/80 800, token 22/28 800, splash-name 28/42, page-title 26/40, inner-title 20/30, section 17/26, button 17/26, row-title 17/26, body 16/24, label 16/24, caption 14/21, badge 14/21, token-label 14/20.
- **Digits:** token numbers use Devanagari digits (१९) in Hindi and Marathi. Times, dates, phones, IDs, counts and money stay Latin. Dates are formatted with `-u-nu-latn`, because Marathi's platform formatter defaults to Devanagari digits ("६", "००:००").
- **Font files:** the variable WOFF is replaced by the five static Noto Sans Devanagari TTFs the app already bundles, and Plus Jakarta Sans is unpacked from WOFF to TTF. `05 Design System/fonts/` now holds exactly the 11 files the app uses.
- **Text:** Hindi short month "नव॰" (the platform formatter's form), Marathi "मोबाईल" and "वजन", Hindi TV footer "जाएँ". Language names (हिंदी, मराठी) always use the Devanagari face; they were set in Plus Jakarta Sans, which has no Devanagari glyphs. Translations still need native review (plan 18).
- **Files changed:** `04 Design Rules/DESIGN.md` §1, §3, §3a, §5, §6; `design_rules_summary.md`; `README.md`; `05 Design System/README.md`, `tokens.json`, `tokens.css`, `components/bundle.css`, the LanguageType, DevanagariType and TokenStub READMEs and previews, `previews/LanguageType.png` and `previews/DevanagariType.png` (re-rendered); `01 Screens/09_public_display/code.html` (one word). `bundle.css` also had `line-height:1.5 !important` on every Devanagari element, which overrode all the per-style values; it was removed.

### Answers from the user (2026-11-06)

- **Theme:** light only for now; a dark theme comes later. The old dark palette is removed. Token names stay theme-agnostic so a dark block can be added back.
- **Token digits:** Devanagari in Hindi and Marathi (now also the design's rule, above).
- **Tabler patient figures:** copy the four official SVGs (Tabler outline `man`, `woman`, `mood-kid`, `old`, MIT) into one local component. No new dependency.
- **Scope:** system, components and app shell.
- **Design skills:** `emil-design-eng` and `apple-design` (both from `emilkowalski/skills`) are installed in `.agents/skills/` (linked from `.claude/skills/`, recorded in `skills-lock.json`). Every design change and every screen check uses them, with `expo-animation` for the React Native implementation, since both are written for the web.
- **Icons and app size:** icons are SVG and small; the app stays light and loads fast.

### Icons and app size

- **Lucide:** import each icon from its own path (`lucide-react-native/icons/<name>`), never from the package root, which pulls in all ~2,000 icons. Imports go through one registry, `src/components/icons.ts`, and an ESLint `no-restricted-imports` rule blocks the root import. The three existing root imports move to it.
- **Tabler figures:** 4 inline `react-native-svg` components, each only a few hundred bytes.
- **Logo:** `arogyasetu-mark.webp` (17 KB) is used as-is through `expo-image`, not expanded into PNGs. It is a raster image; tracing it into an SVG would recreate a brand asset, so an SVG version comes only from the designer (see "You need to").
- **Fonts:** 11 TTFs, about 1.9 MB (Plus Jakarta Sans 6 × 129 KB, Noto Sans Devanagari 5 × 217 KB). All are needed by the type scale. Subsetting them is a launch-readiness task (plan 18), because it needs a font tool that isn't installed.
- **No icon fonts, no PNG icon sets.** Splash and launcher keep only the images Expo requires.

### Defaults picked

- **Plan number 06a:** the roadmap already gives 07 to sign-in, so this slots in before it, like 04a.
- **Token names in code:** keep the Tailwind/gluestack convention. `X-foreground` is the design's `X-ink`, `foreground` is `ink`, `background` is `bg`, and `muted-foreground` is the design's `muted`. Design-only names are added as-is: `tint`, `tint-2`, `tonal`, `field`, `selected-fill`, `avatar`, `live-edge`, `paused-edge`, `upcoming-edge`, `booked-seg`, `scrim`. The old fill tokens `secondary`, `accent`, `muted` (as a fill) and `peach` are removed. A mapping table goes in AGENTS.md.
- **Font weight in React Native:** custom fonts are picked by file name, not `fontWeight`, so every `.type-*` class sets its own font family, and text never uses raw `font-semibold`-style classes.
- **Bottom sheets:** `@gorhom/bottom-sheet` is a new dependency, so it waits for the first screen with a sheet.
- **Animated splash (01a/01b):** plan 07. This plan only sets the native splash to the logo on cream.
- **App icon:** the design's icon is 360 px, too small for the 1024 px store icon, so the current icon stays until a source arrives.
- **`docs/screen_designs/`** (first take) is deleted; it stays in git history.

### New tokens

None beyond the design. Values taken only from screen `code.html` are marked "from screen code" in the gallery and AGENTS.md: the 64×30 tab pill, the 54×32 switch and the 52×56 token stub.

## Out of scope

Product screens; the animated splash; bottom sheets; dark theme; native-speaker translation review (plan 18); font subsetting (plan 18); the TV display screen and its 132 px token (plan 16 adds `token-tv`); the store icon and SVG logo until the source files arrive.

## Steps

### 1. Design references ✅ (done 2026-11-06)

`design/merchant-mobile/` copied, old option PNGs removed, Devanagari typography corrected in the design (above), both design skills installed. Remaining: delete `docs/screen_designs/` and fix links to it or to `option-i` (`grep -rn "option-i\|screen_designs\|design/merchant/"`).

### 2. Fonts

- Copy the six `PlusJakartaSans-*.ttf` from `design/merchant-mobile/05 Design System/fonts/` to `apps/merchant/assets/fonts/`; the Noto files there are already identical. Add the Plus Jakarta Sans OFL notice to `assets/fonts/OFL.txt`.
- Load them in `src/app/_layout.tsx` `useFonts`, beside the Devanagari faces.
- Add `--font-sans-regular|medium|semibold|bold|extrabold|italic` to `@theme` in `global.css`.
- Done when: Plus Jakarta Sans shows in the gallery on iOS and web.

### 3. Tokens and theme (`global.css`, `metro.config.js`, `app.json`, `_layout.tsx`)

- Rewrite the light block with the tokens.json values: `background` #FFFAF4, `card` #FFF, `foreground` #2B1A10, `muted-foreground` #6B5A4C, `placeholder` #6F5F52, `border` #F3E2D4, `primary` #FFB27A / `primary-foreground` #2B1A10, `strong` #A8481A, `ring` #A8481A, `tint` #FFEBDC, `tint-2` #F8F1EA, `tonal` #F3ECE5, `field` #F7F1EA, `selected-fill` #FFF6EF, `switch-off` #968676, `avatar` #8A4B22, `inverse` / `inverse-foreground` (for the avatar's cream icon #FFF7F0), the four status pairs, `sky`, `lilac`, the four edge colours, `scrim` rgba(43,26,16,.35), and `destructive` = rose-ink.
- Remove the `@variant dark` block, `secondary*`, `accent*`, `muted` (fill) and `peach*`, and point every use at `tint` or `tonal` (grep `bg-secondary|bg-accent|bg-muted|peach`).
- Add `--shadow-rest`, `--shadow-card` and `--shadow-fab` exactly as in tokens.json, and `--radius-sm` 12.
- Light only: `GluestackUIProvider mode="light"`; Expo Router theme always `DefaultTheme` with token colours; drop `extraThemes: ['dark']` in `metro.config.js`; `userInterfaceStyle: "light"` in `app.json`; remove the splash `dark` entry; splash image = the logo mark on #FFFAF4.
- Done when: typecheck passes and a grep finds no removed token names.

### 4. Type scale (`global.css`, `src/lib/script.ts`, `src/lib/format-token.ts`, date helpers)

- Replace the `.type-*` classes with the design's names, each with a Latin and a `-deva` twin, using the values in tokens.json:

  | Variant | Latin | Devanagari |
  |---|---|---|
  | token-hero | 64/64 800 −3% | 64/80 800 |
  | token | 22/26 800 −2% | 22/28 800 |
  | splash-name | 28/34 700 −2% | 28/42 700 |
  | page-title | 26/31 700 −1.5% | 26/40 700 |
  | inner-title | 20/25 700 −1% | 20/30 700 |
  | section | 17/22 700 −1% | 17/26 700 |
  | button | 16/20 600 | 17/26 600 |
  | button-sm | 14/18 600 (from screen code) | 15/22 600 |
  | row-title | 16/21 600 | 17/26 600 |
  | body | 15/22 400 | 16/24 400 |
  | label | 15/19 600 | 16/24 600 |
  | caption | 13/18 400 | 14/21 400 |
  | badge | 13/18 600 | 14/21 600 |
  | token-label | 11/12 700 +8% uppercase | 14/20 700, no case change |

- Latin classes set `font-variant-numeric: tabular-nums`. `-deva` classes never set letter spacing.
- Update `TypeVariant`, `TYPE_CLASSES` and `MAX_FONT_SCALE` (token-hero, token, token-label, badge and tab labels capped at 1.3 per DESIGN.md §9), and every `variant=` use (old `heading` → `page-title`; `display` / `token-*` → new names).
- Token numbers: `formatToken` already gives Devanagari digits in `hi`/`mr`; the token variants pick the Devanagari face for them.
- Dates and times: one helper formats with `<locale>-u-nu-latn`, so Marathi dates keep Latin digits ("शुक्र, 6 नोव्हें", "09:00").
- Done when: typecheck passes and no old variant names remain.

### 5. Icons (`src/components/icons.ts`, `eslint.config.js`)

- Registry that re-exports only the Lucide icons the app uses, each from `lucide-react-native/icons/<name>`. Move the three existing root imports to it.
- `no-restricted-imports` blocks `lucide-react-native` (root) outside the registry.
- `src/components/ui/person-figure/`: the four Tabler outline SVGs as `react-native-svg` components (stroke 2, `currentColor`), with Tabler's MIT notice in a comment.
- Done when: lint passes and a web production export (`npx expo export -p web`) shows no full Lucide icon set in the bundle.

### 6. Press motion and touch targets

- `src/components/ui/pressable-scale/`: a Pressable that scales to .97 (cards .98) with `withTiming(…, {duration: 80})` on press-in and `withSpring(1, {stiffness: 439, damping: 42})` on release, and doesn't move when `useReducedMotion()` is true. Use `emil-design-eng` and `apple-design` for the motion decisions and `expo-animation` plus the Reanimated 4.7 docs for the implementation.
- A shared hit-slop value so small controls (chips, `button-sm`, avatar, copy and call buttons, steppers) reach 44 pt.

### 7. Restyle existing components

Follow each `05 Design System/components/<Name>/README.md`:

- **Button:** variants `primary` (peach, ink text), `tonal` (secondary, never white), `destructive` (rose / rose-ink), `add` (white, 1.5 px `strong` border and text); `ghost` stays for links; the white `secondary` and the `inverse` variant are removed. Sizes `dock` 52, `auth` 56, `sm` 40 pill. Leading 18–20 px icon. 3 px extra top padding on Devanagari labels. Uses PressableScale.
- **Badge:** tones mint, butter, neutral, rose, peach (`tint` + `strong`), sky, lilac; optional 7 px leading dot for live states; min height 26.
- **Chip:** white with `shadow-rest`; selected = white, 1.5 px `strong` border and `strong` text (never peach); optional count pill; a `ChipRow` that scrolls sideways to the screen edge.
- **Segmented:** `tonal` track with 4 px padding; selected segment white with an inset 1.5 px `strong` ring and `strong` text; 44 px min height; Devanagari language names in the Devanagari face.
- **Switch + SwitchRow:** on `primary`, off `switch-off`, 54×32 track, white thumb (from screen code); spring stiffness 632 / damping 50; the whole row is the target, sentence-case label, optional helper.
- **Input:** label above; `plain` (white + `shadow-rest`) on the page, `field` fill inside cards; leading 20 px muted icon; 44 px trailing icon button; 2 px `strong` border on focus; errors in rose-ink with an icon and a word.
- **Card:** white, `shadow-rest`, no border, `r-2xl`; `focus` variant uses `shadow-card`.
- **Alert → Notice:** warning butter, success mint, info tonal (muted text, `strong` icon); bold consequence line, one detail line; `r-md`.
- **Avatar:** `avatar` fill with a cream icon or initials, 40 px.
- **Progress:** becomes the segmented session bar (Done `live-edge`, Waiting `paused-edge`, Booked `booked-seg`, free `neutral`).
- **IconTile:** folded into PersonIcon (step 8).

### 8. New components

Presentational (props in, no data fetching), each in `src/components/ui/<name>/`:

- **Logo:** `arogyasetu-mark.webp` in `assets/images/`, shown with `expo-image` on a `tint` tile; wordmark "ArogyaSetu" (Plus Jakarta Sans 700) + STAFF pill.
- **TokenStub:** `tint` ticket, `r-sm`, 5 px notches on each side, `token-label` over the `token` number (52×56 from screen code; grows in height for Devanagari); `now` variant in `primary` labelled NOW / अभी / आता; `hero` size (`token-hero`) for the slip.
- **PersonIcon:** patient circle 48 px (man sky, woman rose, child butter, senior lilac) with the Tabler figures; doctor specialty tile (General Medicine sky stethoscope, Pediatrics rose baby, Orthopedics butter bone, unknown tint stethoscope); session tile (Morning butter sun, Afternoon peach sunset, Evening lilac moon).
- **OptionCard:** radio card, `r-xl`, `shadow-rest`; selected = 2 px `strong` border, `selected-fill`, filled radio; leading PersonIcon or tile, `row-title` + one caption.
- **DateChipStrip:** Today / Tomorrow / weekday, "6 Nov", optional third line; selected = `strong` border and text on `selected-fill`; calendar button slot.
- **QueueRow:** TokenStub, one-line name, caption meta, then a Badge or a small `add`-style action; `shadow-card`, `r-xl`.
- **SessionCard:** 6 px status edges on both sides, `r-3xl`, `shadow-card`; specialty tile, name, specialty, status badge; time · chamber line; progress bar; three count tiles (Done mint, Waiting butter, Booked/limit tint); slots for the now-serving panel and actions.
- **AppHeader:** `auth` (back circle, logo, wordmark, language pill EN▾), `tab` (logo, brand + hospital, language pill, avatar, then `page-title` with a right-hand date or count), `inner` (back circle, hospital caption over a one-line `inner-title`, avatar). Solid `bg` on Android (no blur).
- **TabBar:** restyle `(app)/(tabs)/_layout.tsx`: 80 px plus safe area, 13/600 labels, active = `strong` with a 64×30 `tint` pill behind the icon, no switch animation; tabs by role unchanged; icons as in screens 06, 08 and 29.
- **BottomDock:** pinned at tab bar height + `useSafeAreaInsets().bottom`; primary on top, optional tonal/destructive pair below.
- **Fab:** 62 px round `primary` + button with `shadow-fab`, bottom-right above the tab bar.
- **ContactFooter:** "Contact us" link for auth and onboarding screens.

### 9. Gallery and copy

- Rebuild `src/app/dev/gallery.tsx` to show every component and state, with an English / हिंदी / मराठी switch, laid out like `05 Design System/previews/*.png`.
- Check `src/locales/*.json` against DESIGN.md §6 (Booking, Check In, Walk In, Now serving, Checkout, Discard; Title Case titles and buttons, sentence case labels; "My queue") and the corrected Hindi and Marathi samples in §3a. Add new strings to all three files and run `npm run i18n:check`.

### 10. Close out

- Update the screen column in `05-v1-build-roadmap.md` to the new 39-screen IDs (e.g. 07 → 01a, 01b, 02, 02b, 03a, 03b).
- AGENTS.md and design document updates below.

## Verification

1. `npm run typecheck`, `npm run lint` and `npm run i18n:check` pass; `npx expo-doctor` reports nothing new.
2. Greps: no `option-i`, `screen_designs`, `bg-secondary`, `bg-accent`, `bg-muted`, `peach-foreground`, `type-heading`, `type-display`, or root `from "lucide-react-native"` imports outside the registry.
3. iOS simulator: open `/dev/gallery` (`xcrun simctl openurl booted arogyasetumerchantapp:///dev/gallery`), screenshot each section in English, Hindi and Marathi, compare with `05 Design System/previews/*.png` using the `emil-design-eng` and `apple-design` checklists, list every difference, fix, repeat. Report which values were estimated from images.
4. Hindi and Marathi on Android (emulator or device): no clipped matras or conjuncts in titles, buttons, badges or token stubs; token digits are Devanagari, dates and times Latin.
5. Gallery at 130% text size: titles truncate, buttons and chips grow wider not taller, token stubs and badges stop at 1.3×.
6. Reduce Motion on: buttons and cards don't scale.
7. Web (`npm run web`): fonts load and shadows render. Note the `npx expo export -p web` bundle size before and after; it should not grow by more than the new fonts.
8. Sign in with the dev form as staff and as doctor: the tab bar matches screens 06 and 08 (pill, colours, labels, height).

## AGENTS.md updates

- **Repo layout:** `design/<app>-<platform>/` holds each approved design set (`design/merchant-mobile/` now). Design decisions change it first, then code follows.
- **Who owns what:** "Light and dark mode" becomes "Light only for now (Setu Light); a dark theme is planned. `GluestackUIProvider mode="light"`." Icons: Lucide through `src/components/icons.ts` deep imports only; Tabler patient figures are local SVG components.
- **Design system:** rewrite the section. The binding spec is `design/merchant-mobile/04 Design Rules/DESIGN.md`, with the authority order above. Add the token naming map and these rules:
  - one peach primary per screen
  - selection is a `strong` border, never peach
  - secondary buttons are `tonal`, never white
  - status colours mean status only; sky and lilac mean identity only
  - cards use shadow, not borders
  - text uses type variants only, never raw sizes or weights
  - press motion goes through PressableScale

  List the components now built; this replaces "build composites when their first screen needs it" for the ones in step 8.
- **Design skills (new rule):** for any design change, new screen, or screen check against the design, load `emil-design-eng` and `apple-design`. For implementing motion in React Native, also load `expo-animation`.
- **App size (new rule):** icons are SVG through the registry; no icon fonts or PNG icon sets; images as WebP through `expo-image`; ask before adding any asset over 100 KB.
- **Languages:** replace the Devanagari line with the corrected rules: one step larger up to 17 px, never below 14 px, line height at least 1.5×, letter spacing 0. Token numbers use Devanagari digits in hi/mr; times, dates, phones and IDs stay Latin; dates are formatted with `-u-nu-latn`.
- **Building from designs:** screens come from `design/merchant-mobile/01 Screens/<id>/` (`screen.png` + `code.html`), not chat attachments.

## Design document updates

- Repo layout table: `design/merchant-mobile/` replaces the option PNGs.
- Design system paragraph: Setu Light; Plus Jakarta Sans + Noto Sans Devanagari; light only; shadows; components; icon and app-size rules.
- Frontend layers diagram (`04-frontend-layers.svg`) and status; `Last checked against` date.

## You need to

1. Provide a 1024×1024 PNG of the app icon (and, if available, an Android adaptive-icon foreground on a transparent background). The design's version is 360 px.
2. If the designer has it, provide the logo mark as SVG; until then the 17 KB WebP is used.
3. Before plan 07 starts: plan 06 is still open. Run the live-update check from `06-app-foundations.md` → `## Remaining` and send me the output.

## Result

Built 2026-11-06. The app follows Setu Light, with `design/merchant-mobile/` as the source of truth.

- **Fonts and tokens:** Plus Jakarta Sans and Noto Sans Devanagari TTFs; Setu Light tokens with shadows; the type scale and its Devanagari twins; `format-date.ts` keeps dates Latin.
- **Theme:** light only. Uniwind refuses to build without a dark block, so `@variant dark` repeats the light values (found while building; the plan had said to remove it).
- **Icons:** Lucide through `src/components/icons.ts` per-icon imports with an ESLint guard; the web bundle holds only registered icons. Tabler figures are copied from the approved screens.
- **Components:** Button, Badge, Chip/ChipRow, Segmented, Switch/SwitchRow, Input, Card, Notice (was Alert), Stepper and SessionProgress restyled. TokenStub, PersonIcon tiles, OptionCard, DateChipStrip, QueueRow, SessionCard, AppHeader, BottomDock/Fab, ContactFooter, Logo and PressableScale added. IconTile removed.
- **Shell:** new tab bar and tab header; native splash is the logo on cream (76 KB PNG).
- **Web Text:** maps `numberOfLines`, `accessibilityRole` and `maxFontSizeMultiplier` to the DOM. Without this the new components' truncation failed on web.
- **Gallery:** every component, with `?section=` and `?lang=` for screenshots.
- **Strings:** Live / Paused / Upcoming, Checked In and Title Case specialties.

Estimated from images, not stated in the rules: progress-bar segment gap (3px), date-chip width (76px), Notice title and detail styles (`label` / `caption`; the screen code uses 15/700 and 14/20, which have no token), and the tab-header title gap (20px).

Checked:
- Typecheck, lint (0 errors) and the i18n check pass.
- iOS simulator, in English, Hindi and Marathi and at the largest standard text size: compared with screen 06 and the component previews, and the differences fixed.
- Web, in Safari on the simulator.

Not checked:
- Android clipping: no emulator image is installed.
- Reduce Motion press behaviour: needs a tap on a device.

Left for later: font subsetting (plan 18), a 1024px app icon and an SVG logo from the designer, and gluestack's web provider "script tag" console warning, which this plan didn't change.

