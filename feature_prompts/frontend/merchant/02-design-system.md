# 02 · Design system

Status: done
Scope: frontend (merchant app)

## Goal

Every screen can draw its fonts, colors, spacing, radii and shared components from one system, in light and dark, in English, Hindi and Marathi. A gallery screen shows the whole system working. The approved visual reference is `design/option-i-grocery-pastel.png` (Option I, chosen from the explored directions).

## Decisions

### Sources

- Theme: AppLighter's Grocery Delivery App, recolored into a pastel orange palette at the user's request. Its original colors are not used.
- Components: all 15 sections of the user's `design.png`, adapted to hospital content.
- Sample names and numbers on the sheet are placeholder data only. This plan defines no screens or flows.
- Skill: `expo-design-system`, installed through the Expo plugin. The `.agent/skills/` path in the request does not exist.
- The skill's "adopt before you build" rule applies. Tokens stay in `global.css`. There is no `src/theme/`, because that would be a second system.

### Fonts

- English uses the system font: SF on iOS, Roboto on Android, the browser default on web. Nothing is bundled for Latin, and weights come from `font-*` classes.
- Hindi and Marathi use Noto Sans Devanagari 400, 500, 600, 700 and 800, about 1.1 MB in total.
- Files are static TTFs in `assets/fonts/`, named by PostScript name, with the OFL licence. Copy them once from the `@expo-google-fonts/noto-sans-devanagari` npm package. That package is not added to `package.json`.
- Load with the `useFonts` hook, holding the splash screen until ready. It works in Expo Go and on web, which the config plugin does not.

### Languages

The system must support Hindi and Marathi now and take more Indian scripts by adding data. Translation itself (react-i18next, a language picker, strings) is a separate feature.

- `Text` and `Heading` pick the script from the string: any Devanagari codepoint (U+0900 to U+097F) switches to the Devanagari font and line heights. That covers translated UI and typed patient names on an English screen, with no language provider. Adding a script later means adding a range and a font. Noto has matching families for Bangla, Gujarati, Gurmukhi, Kannada, Malayalam, Odia, Tamil and Telugu.
- Line height is at least 1.4 for Devanagari, otherwise vowel signs clip.
- No letter-spacing and no uppercase in Devanagari, because tracking breaks the headline stroke.
- Layouts grow with text: `min-h-*`, never fixed heights, on buttons, chips and rows. Labels wrap before they truncate. System text scaling stays on.
- Token numbers use Devanagari digits on Hindi and Marathi screens (२९) and Latin digits on English ones. `formatToken(value, locale)` in `src/lib/` is the only place that converts them, and it takes the locale as an argument until i18n exists.
- MRNs and phone numbers stay in Latin digits in every language, so they match records and can be dialed.
- Sample Hindi and Marathi on the sheet is placeholder copy and needs review by a native speaker.

### Icons

- `lucide-react-native`, the family closest to the template's icons. This is the only new dependency, and it uses the already installed `react-native-svg`.
- Approving this plan approves that dependency. Step 1 stops and asks if it does not work with React Native 0.88.

### Other defaults

- One palette for all hospitals. A hospital's name and logo appear as content, not as theming.
- Text on pastel orange is always ink, because white fails contrast.
- Pastel orange (#FFB27A) is only 1.7:1 on the background, so it never carries meaning alone. Links, focus rings and "on" toggles use `strong`.
- Clinical warnings never rely on color alone. Pastel rose is gentle, so priority, allergy and error states always keep a word and an icon. Check this with real staff during the first queue feature.
- Dark mode values are new work, since the template's screenshots do not show it. Every text pair below is at least 4.5:1 in both modes (computed, lowest 5.04 light, 6.75 dark).
- Feature composites (action hero, token timeline, department tiles, queue row, listing card) are specified on the sheet but built when their first screen needs them, following the skill's rule on extraction.
- The flat tab bar is specified on the sheet and built with the navigation feature, using the platform tab bar where it can match.

## Tokens

### Color

Keep the existing RGB-triplet format and gluestack names. Hex is shown for reading only.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | #FFFAF4 | #17110C | Screen |
| `foreground` | #2B1A10 | #FAF1E7 | Text |
| `card`, `popover` | #FFFFFF | #221A13 | Cards, inputs, sheets |
| `popover-foreground` | #2B1A10 | #FAF1E7 | |
| `primary` | #FFB27A | #FFB27A | Pastel orange actions, active chips |
| `primary-foreground` | #2B1A10 | #2B1A10 | Text on primary, both modes |
| `strong` | #A8481A | #FFB27A | Links, focus, on toggles, prices |
| `inverse` | #2B1A10 | #2B1A10 | Button on the action hero |
| `inverse-foreground` | #FFF7F0 | #FFF7F0 | |
| `secondary`, `muted` | #FFEBDC | #3A2415 | Soft peach fill |
| `secondary-foreground` | #A8481A | #FFB27A | |
| `muted-foreground` | #6B5A4C | #C4B3A3 | Secondary text |
| `placeholder` | #6F5F52 | #B0A08F | Placeholder, disabled text |
| `accent` | #FFEBDC | #3A2415 | Icon tile |
| `accent-foreground` | #A8481A | #FFB27A | |
| `border`, `input` | #F3E2D4 | #3A2D22 | Lines |
| `ring` | #A8481A | #FFB27A | Focus |
| `switch-off` | #D9CDC0 | #4A3B2E | Off toggle, dark value proposed |
| `destructive` | #8C2540 | #F8C6D0 | Destructive text |

Pastel pairs, each with `-foreground`:

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `peach` | #FFEBDC / #A8481A | #3A2415 / #FFB27A | Brand tint, general |
| `mint` | #CFF0E0 / #1C5A41 | #1E3A30 / #B6E8D2 | Checked in, success |
| `sky` | #CFE6FA / #1E4A78 | #1F3448 / #BFDDF6 | Department, info |
| `lilac` | #E4DCFA / #48338C | #2E2850 / #D3C8F8 | Follow-up |
| `butter` | #FFF0BF / #6B4E00 | #3D3213 / #FFE7A0 | Waiting, offline |
| `rose` | #FBD9DF / #8C2540 | #47222C / #F8C6D0 | Priority, allergy, errors |
| `neutral` | #F3E9DF / #54483D | #30261D / #D6C8BA | Not arrived, no-show |

### Type

| Variant | English | Size/line, tracking | Devanagari | Size/line |
| --- | --- | --- | --- | --- |
| `token-xl` | System 800 | 96/100 | Noto 800 | 96/120 |
| `token-lg` | System 800 | 40/44 | Noto 800 | 40/56 |
| `display` | System 800 | 40/44, -1 | Noto 800 | 32/46 |
| `heading` | System 700 | 26/31, -0.4 | Noto 700 | 23/34 |
| `section` | System 700 | 17/22, -0.2 | Noto 700 | 17/26 |
| `label` | System 600 | 15/19 | Noto 600 | 15/24 |
| `button` | System 600 | 16/20 | Noto 600 | 15/24 |
| `body` | System 400 | 15/22 | Noto 400 | 15/25 |
| `caption` | System 400 | 13/18 | Noto 500 | 13/22 |

Devanagari tracking is always 0.

### Spacing, radii, sizes

- Spacing: Tailwind's default 4px scale. Screen gutter 16 to 20, card padding 10 to 16, row gap 8, group gap 12 to 16, section gap 24, touch targets at least 44.
- Radii (`--radius-*`): `md` 14 (alerts, segmented, inner tiles), `lg` 16 (buttons, inputs, department tiles), `xl` 18 (compact cards), `2xl` 20 (cards), `3xl` 22 (hero), `full` (chips, badges, icon buttons).
- Lines: card and input border 1.5, focused input 2 in `ring`.
- No card shadows. Depth comes from borders and tinted fills.
- Sizes: button min-h 54, input min-h 52, chip min-h 40, segment min-h 46, badge min-h 26, icon button 48, icon tile 42 or 36, add button 34, toggle 54 by 32, tab bar 74.

## Out of scope

- Feature screens, sign-in, Supabase and the tab bar.
- react-i18next, translated strings and a language picker.
- Scripts other than Devanagari.
- Per-hospital theming, and a manual light/dark toggle.
- New app icon and splash artwork. Only the splash background color changes.
- Removing the other option sheets in `design/`. They stay as history until the user says otherwise.

## Steps

### 1. Fonts, icons and tokens

Copy the 5 font files and the licence into `assets/fonts/`. Install `lucide-react-native` with `npx expo install` and confirm it renders one icon on React Native 0.88. Stop and ask if it fails.

Rewrite the theme blocks in `global.css` with the tokens above, keeping them at the top level of `@layer theme`. Add new colors to `@theme inline`. Put Devanagari fonts (`--font-deva`, `--font-deva-medium`, `--font-deva-semibold`, `--font-deva-bold`, `--font-deva-extrabold`) and radii in a plain `@theme` block. Do not redefine `--font-sans` as a self-reference, which overflows the stack on native. Confirm `font-sans` resolves to the system font on native.

Load fonts in `src/app/_layout.tsx` with `useFonts`, holding the splash. Point Expo Router's `ThemeProvider` at token colors through `useCSSVariable`. Set the splash background in `app.json` to #FFFAF4 with a dark variant of #17110C, replacing #208AEF.

Before going on, confirm on native that Uniwind applies `--font-*` and custom `--text-*` values, and that `tva` keeps custom text classes (the gluestack docs say `twMergeConfig` may be needed).

Done when: the app boots with the new background and fonts in light and dark, and typecheck passes.

### 2. Text, Heading and digits

Add with `npx gluestack-ui@latest add text heading --path src/components/ui`. Add a `variant` prop for the type table. Add `src/lib/script.ts` with `detectScript(text)`, which walks string children and returns `latin` or `devanagari` from a range table. When it returns `devanagari`, swap to the Devanagari font, size and line height, and drop tracking and uppercase. Add `formatToken(value, locale)` in `src/lib/format-token.ts`. Keep the base font unset for Latin, so system weights apply.

Done when: an English `heading`, a Hindi `heading` and token २९ all render correctly, and none clip on iOS.

### 3. Restyle the gluestack primitives

Add `input`, `form-control`, `textarea`, `badge`, `card`, `avatar`, `progress`, `skeleton`, `alert`, `toast`, `icon`, `divider` and `switch`, passing `--path src/components/ui`. Then edit the generated files to match the sheet:

- Button: variants `primary`, `secondary` (card fill with border), `inverse`, `ghost` and `destructive`; sizes `lg`, `md`, `sm`, `icon`; `lg` radius; min-height, not fixed height; ink text on primary. Update the existing `default` variant name wherever used.
- Input: 52 min-height, `lg` radius, 1.5 border, 2px `ring` on focus, `rose` on error, `placeholder` color.
- Badge: tones `peach`, `mint`, `sky`, `lilac`, `butter`, `rose`, `neutral`, optional leading icon.
- Card: `2xl` radius, 1.5 border, no shadow.
- Alert: `mint`, `rose` and `butter` tones with icon and close action, `md` radius.
- Switch: `strong` when on, `switch-off` when off.
- Progress: `strong` fill on `border` track.

Done when: each renders in both modes with no raw hex in component files.

### 4. Chip, IconTile, Segmented and Stepper

gluestack has no equivalents, so add small components in `src/components/ui`: `Chip` (selected and unselected, optional leading icon, `accessibilityState.selected`), `IconTile` (round tinted tile in any pastel tone, holding an icon or token number), `Segmented` (46 min-height, `primary` on the selected option) and `Stepper` (pill with minus, value and plus). All accept `className`, have pressed feedback and expose accessibility state.

Done when: all four appear in the gallery with their states.

### 5. Gallery

Replace the smoke screen in `src/app/index.tsx` with a scrolling gallery of colors, type, buttons, inputs, chips, cards, tiles, segmented control, toggles, stepper, alerts and badges, including Hindi and Marathi samples. The first real feature replaces it, as before.

Done when: the gallery matches the matching sections of the sheet on iOS.

### 6. Close out

Run Verification, then an audit using the skill's `references/audit.md` greps for hardcoded hex, fonts and spacing. Add `## Result`, set `Status: done`, make the AGENTS.md updates, and give the Reporting section's report.

## Verification

- `npx tsc --noEmit` and `npx expo lint` pass. `npx expo-doctor` reports nothing new.
- `npx expo start --clear`, then open the gallery in the iOS simulator in light and dark. Screenshot both and compare with the sheet. List every difference.
- Devanagari: Hindi and Marathi samples show no clipped vowel signs, no dotted circles and no broken conjuncts, on `heading`, `body` and `button`. ळ and ऱ render.
- A mixed test: a Devanagari name in an English row, a long Marathi label on a button (wraps, doesn't clip), and `formatToken(29, 'hi')` showing २९.
- Largest accessibility text size on iOS: rows and buttons grow without overlap.
- Android: same checks if an emulator is available, with attention to line-height clipping. If not, report as not checked.
- Web: gallery renders in both modes, with fonts loaded under `web.output: "server"`.
- Skill audit: no hex, font sizes or `fontFamily` outside `global.css` and the gallery's color swatch labels.
- End to end: a fresh `--clear` start shows the splash, then the gallery with correct fonts and no flash of a fallback font.

## AGENTS.md updates

- **Styling:** tokens cover colors, fonts, type and radii. Point to `design/option-i-grocery-pastel.png` as the visual reference.
- **Add a "Design system" section:** ink text on pastel orange, `strong` for links and focus, no color-only clinical warnings, and composites built on first use.
- **Languages:** text picks its script from the string, the Devanagari rules above, how token digits work, and how to add a script.
- **Who owns what:** icons are `lucide-react-native`.
- **Building from designs:** when a new design differs from these tokens, list it in the plan rather than hardcoding it.

## Result

The design system is running: tokens in `global.css`, Noto Sans Devanagari, Lucide icons, 15 gluestack components restyled, four custom components and a gallery screen. iOS was checked in light, dark and the largest text size. Web was checked in light and dark from a production build. Typecheck passes, lint has 0 errors, expo-doctor passes 20 of 20, and iOS, Android and web bundles build.

Not exercised: Android at runtime, and input focus, keyboard and tap behavior. The native language review is still open.

Differences from the plan:

- Type lives in `.type-*` classes in `global.css`, not `--text-*` values, so tailwind-merge can't mistake a size for a color. `typeClass` picks the class.
- Heading's `size` prop now only sets the heading level. Its look comes from `variant`.
- Added `button-sm` and `badge` type variants, plus `card-foreground` and `destructive-foreground` tokens, because generated components use them.
- Added `useTokenColors` in `src/hooks/`. On web, tokens can't be read during server rendering, and hydration kept the bad values, which left the header transparent and the toggle teal.
- Added a font scale cap on `token-xl`, `token-lg`, `display` and `heading`, because they broke mid-word at the largest text size.
- Added `AlertClose`, and the web toggle sets `activeThumbColor`.
- Typed text in inputs switches to the Devanagari font only when `value` is passed, so uncontrolled inputs keep the placeholder's font.
- Removed an unused `@ts-expect-error` from the generated Avatar, and moved the unused `highlight` prop from yellow to `butter`.
