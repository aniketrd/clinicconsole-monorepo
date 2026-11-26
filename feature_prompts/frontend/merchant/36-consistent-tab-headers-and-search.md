# 36 · One tab header, one toolbar and one search field

Status: done
Scope: frontend (merchant)

## Goal

The five tab screens show their title row the same way, the four with a list (Today, Bookings, Staff, Patients) place their date strip and search the same way, and every search box in the app (7 today) looks and behaves the same. Each is configured in one component, so a change there applies everywhere.

## Approaches considered

- **A. Shared components `SearchField`, `TabHeader`, `TabToolbar`. Picked.** Screens keep their own data and logic; only the look and standard behaviour move into `src/components/ui`. Fits "screens use only `src/components/ui`; a new look is a variant there".
- B. One `TabScreen` shell that also owns the list and the floating button. Rejected: Today, Bookings, Patients and Staff build their lists differently (sticky headers, local narrowing, sound-alike ids).
- C. Fix classes and copy screen by screen. Rejected: it drifts again with the next screen.

## Decisions

- **Design source.** Tab screen pixel values come from `design/merchant-mobile/01 Screens/06_today_staff_home/code.html`, `28_bookings/code.html` and `11_patients/code.html` (Schedule: `29_schedule`). They agree: under the title row the content is a column with 16px gaps; the date strip bleeds to the screen edges with 16px inner padding (first chip at the 16px margin); the search box is `.input.plain` with `min-height:48px` and its text at 15px; the title row is the `page-title` heading with a 14px muted caption on the right.
- **Title aside (user, 25 Nov):** each tab keeps its own information (Today the hospital's date; Bookings "N bookings today/on"; Patients "N registered" or "6 of 26"; Staff "N people"; Schedule the doctor's chamber) in one identical style: `Text variant="caption"`, `text-muted-foreground`, tabular figures, one line (`numberOfLines={1}`), right-aligned on the title's baseline, as `AppHeader` draws it now. `aside` stays a string. The title shrinks first (it already has `shrink`), so a long Hindi or Marathi aside stays whole.
- **Placeholders (user, 25 Nov): every one names what to search, starting with "Search".** Final strings:

  | key | en | hi | mr |
  |---|---|---|---|
  | `today.search` | Search doctor or chamber (unchanged) | डॉक्टर या कमरा खोजें (unchanged) | डॉक्टर किंवा खोली शोधा (unchanged) |
  | `patients.search` | Search name, phone or Patient ID | नाम, फ़ोन या पेशेंट ID खोजें | नाव, फोन किंवा पेशंट ID शोधा |
  | `staff.search` | Search name, email or role | नाम, ईमेल या भूमिका खोजें | नाव, ईमेल किंवा भूमिका शोधा |
  | `booking.searchDoctor` | Search doctor or specialty (unchanged) | डॉक्टर या विशेषज्ञता खोजें (unchanged) | डॉक्टर किंवा विशेषता शोधा (unchanged) |

  `board.search` is removed: the Session Board filters by the same fields as Patients (`parsePatientQuery`/`matchesPatientQuery`: name, phone start, Patient ID start), so it uses `patients.search`. Hindi and Marathi use पेशेंट ID / पेशंट ID, the term used most in each file (4 to 1). Staff's filter does match name, email and role words.
- **`SearchField` behaviour, the same on all 7:** magnifier (20px, muted) that becomes the small spinner in the same slot while `loading`; a ✕ clear button (`InputSlot` + `CircleX`, muted, 44pt target) whenever there is text, which only calls `onChangeText("")` and leaves focus where it is (today's behaviour); `autoCorrect={false}`, `autoComplete="off"`, `autoCapitalize="none"`, `returnKeyType="search"`; the placeholder is also the accessibility label. Size from the design: 48px min height, 15px text (Devanagari one step up, 16px, per the Languages rule). It forwards its ref to the `TextInput` (the Session Board focuses the visible sticky copy). No `onSubmitEditing` (no screen uses it). All 7 searches use Input's default `plain` variant today, so `SearchField` has no variant prop.
- **i18n keys for the field:** `patients.clearSearch` moves to `common.clearSearch` and `patients.searching` to `common.searching` (same text in all three languages); the old keys are removed.
- **`TabHeader`** in `src/components/ui/app-header/index.tsx` reads the hospital name and avatar name with `useCurrentMember` from `@/hooks/use-current-member` (ui components already use hooks, e.g. `useTokenColors`). Props: `title`, `aside?`, `onTitlePress?`, `titleHint?`. Schedule keeps passing its `onTitlePress`/`titleHint` from `schedule-screen.tsx`.
- **The tabs layout's default `header`** (`src/app/(app)/(tabs)/_layout.tsx`) is unused: all five tabs set `headerShown: false` and draw their own. It is removed, with the `headerShown` list, the `today` constant and the imports only it used.
- **`TabToolbar`** (`src/components/ui/tab-toolbar/index.tsx`): `View className="gap-4 px-4 pb-3 pt-2"` around an optional date strip and the search. Used by Today (strip + search), Bookings (strip + search), Patients and Staff (search only). Schedule has no search and its date strip lives inside `DoctorDays` in its scroll view, so it gets only `TabHeader`. This fixes Today, whose strip now starts flush at the screen edge (its wrapper has no `px-4`, so `DateChipStrip`'s `-mx-4` pushes it out).
- **No new tokens.** 48px and 15px are new values on Input: add an Input `size="search"` variant (Input `min-h-[48px]`, InputField `text-[15px]`, Devanagari `text-[16px]`) rather than classes on a screen.

## Out of scope

- The language switch on Join and Register (asked separately).
- Filter chips, segmented controls and list content under the toolbar.
- Inner (back-button) headers, made consistent on 25 Nov.
- The rebrand of `design/merchant-web/01 Screens` mock-ups (they still say Clinic Console); only the shared rule and component docs are copied there.

## Steps

### 1. Design docs first

- `design/merchant-mobile/04 Design Rules/DESIGN.md`:
  - **Headers** row (line ~183): brand is the Clinic Console mark (transparent, no tile) and the script name image; no STAFF pill. Auth: back, 36px mark and name centred, language pill; Join and Register entry screens use the hero layout (back and language only, then a 72px mark, the name and a centred title); Sign In has the three-way switch. Tab screens: mark, name + hospital, avatar, then `page-title` with the aside on the right. Inner: back, mark, name + hospital, avatar, then the `inner-title` on its own row.
  - `tint-strong` row (~44): drop "The STAFF pill" use.
  - **Tab screen** layout line (~273): add "16px between rows; the date strip bleeds to the edges with its first chip on the 16px margin; the search is `SearchField` (48px, 15px, "Search …" placeholder, ✕ to clear)".
  - Sign In fit steps (~276): the logo is 160px, 120px in the compact step (25 Nov), no tile.
- `05 Design System/components/AppHeader/README.md`: rewrite the three patterns as above; remove the STAFF pill line.
- `05 Design System/components/Input/README.md`: add the search size (48px, 15px) and replace "Search fields read 'Phone number or Patient ID' — patients are never searched by typed name" with "Search placeholders start with 'Search' and name the fields; patients are searched by name, phone or Patient ID (plan 17)".
- Copy the same changes into `design/merchant-web/03 Design Rules/` and `04 Design System/` where those files mirror mobile's.
Done: the docs describe what steps 2–6 build.

### 2. `SearchField` and the Input search size

Add `size: { default, search }` to `inputStyle` and `inputFieldStyle` in `src/components/ui/input/index.tsx` (search: `min-h-[48px]`; text `text-[15px]`, Devanagari `text-[16px]`; on web keep `web:text-[16px]`, since iOS Safari zooms the page into inputs under 16px, per `mobile-native`). Create `src/components/ui/search-field/index.tsx` exporting `SearchField` (forwardRef to `TextInput`; props `value`, `onChangeText`, `placeholder`, `loading?`) built from `Input size="search"`, `InputIcon as={Search}`, `InputField`, `InputSlot` + `Icon as={CircleX} size="md" className="text-muted-foreground"`, with the spinner slot `View className="h-5 w-5 items-center justify-center"` + `ActivityIndicator size="small"` coloured by `useTokenColors(["--color-muted-foreground"])`. Move `patients.clearSearch` → `common.clearSearch` and `patients.searching` → `common.searching` in en/hi/mr. Add a gallery section titled `Search` in `src/app/dev/gallery.tsx` (empty, with text, loading; open with `?section=Search`). Add `SearchField` to the Components list in `apps/merchant/AGENTS.md`.
Done: type check passes; the gallery section shows the three states.

### 3. Use `SearchField` everywhere

Replace the hand-built search inputs in `src/components/queue/today-screen.tsx`, `src/components/booking/bookings-screen.tsx`, `src/app/(app)/(tabs)/patients/index.tsx` (`loading={searching && waiting}`), `src/app/(app)/(tabs)/staff/index.tsx`, `src/components/queue/board-screen.tsx` (cell and sticky copy, keeping the `cellInput`/`stickyInput` refs; placeholder `patients.search`), `src/components/booking/booking-form.tsx` (patient search `loading={active && search.isFetching}`; doctor search). Remove now-unused imports (`Input*`, `Search`, `CircleX`, `ActivityIndicator`, `useTokenColors` where only the spinner used them).
Done: `grep -rn "as={Search}" apps/merchant/src` lists only `src/components/ui/search-field/index.tsx` (the `Search` icon has no other use today).

### 4. Copy

Apply the placeholder table in `src/locales/en.json`, `hi.json`, `mr.json`; delete `board.search`.
Done: `npm run i18n:check` and `npm run keys:check` pass.

### 5. `TabHeader`

Export `TabHeader` from `src/components/ui/app-header/index.tsx` as described. Use it in `today-screen.tsx` (`makeTop`), `bookings-screen.tsx`, `patients/index.tsx`, `staff/index.tsx` and `src/components/doctor/schedule-screen.tsx`, removing the `hospitalName`/`userName` props (and `useCurrentMember` where nothing else needs it). Remove the unused default header from the tabs `_layout.tsx`. Asides keep their current text.
Done: `grep -rn 'variant="tab"' apps/merchant/src` lists only `app-header` and `dev/gallery.tsx`.

### 6. `TabToolbar`

Create `src/components/ui/tab-toolbar/index.tsx` and wrap: Today (move `DateChipStrip` into it, drop its `pt-1` wrapper, then the search), Bookings (replace `gap-4 px-4 pb-3 pt-2` view), Patients and Staff (replace their `px-4 pb-3 pt-2` view). Add it and `TabHeader` to `apps/merchant/AGENTS.md` with the rule in Verification below.
Done: on Today and Bookings the first date chip starts 16px from the edge, and on all four tabs the search sits at the same distance under the title.

## Verification

1. `npm run typecheck`, `npm run lint`, `npm run i18n:check`, `npm run keys:check` pass, and the grep checks in steps 3 and 5.
2. Gallery (`/dev/gallery?section=Search`, and `?lang=hi`): empty, typed (✕ shows) and loading states; a long Marathi placeholder fits one line at 1.3× text size or truncates with an ellipsis.
3. Simulator, development build (`npx expo run:ios`; Expo Go also works via `exp://127.0.0.1:8081/--/<route>`). Demo logins from `supabase/seed.sql`, password `Demo1234`: `owner@demo.arogyasetu.test` (Today, Bookings, Staff, Patients) and `meera@demo.arogyasetu.test` (Today, Schedule, Patients). Screenshot each tab in English and Hindi: same title row and aside style; date strip first chip at 16px on Today and Bookings; search 48px tall, 16px under the strip or title area; "Search …" placeholders; ✕ after typing on every search; spinner on Patients while it searches.
4. Session Board (from Today, the demo live session): scroll until the search sticks, type, check it keeps focus and shows ✕.
5. New Booking: patient search shows the spinner while searching. The doctor search shows only with more than 3 doctors and the seed has 3, so it is covered by the gallery check (2); note it under Verified as not seen on a screen.
6. Skills: `emil-design-eng` and `apple-design` while building, `break-ui` on the toolbar and search (long Hindi/Marathi, 1.3× text) before reporting; `code-review` then `ponytail-review` at close-out.

## AGENTS.md updates

`apps/merchant/AGENTS.md`, Design system: add `SearchField`, `TabHeader`, `TabToolbar` to Components, and to Component rules: "Tab screens use `TabHeader` and, when they have a date strip or search, `TabToolbar`; every search box is `SearchField`." Replaces nothing.

## Design document updates

`docs/architecture.md`: a plan 36 line in Frontend architecture (shared tab header, toolbar and search field) and the tab header/search notes in the Patients, Booking and Today rows where they describe the search box.

## Result

Built as planned (25 Nov). `SearchField` (`src/components/ui/search-field`) now draws all 7 search boxes; Input has a `search` size (48px, 15px; 16px for Devanagari and on web). `TabHeader` draws the five tab headers and reads the member itself; the tabs layout's unused default header is gone. `TabToolbar` holds the date strip and search on Today, Bookings, Patients and Staff, which also moves Today's strip onto the 16px margin. Placeholders start with "Search" in en/hi/mr; `board.search` was removed and `clearSearch`/`searching` moved to `common`. Design docs (mobile and web copies), `apps/merchant/AGENTS.md` and `docs/architecture.md` updated, including the 25 Nov rebrand.

Checked: type check, lint (rules other than the import resolver, which can't run in Claude's Linux shell), `i18n:check`, `keys:check`, and the step 3 and 5 greps. Not checked on a screen: the simulator was signed out and Claude can't sign in, so the tab-by-tab screen check is in `TODO.md`. `code-review` and `ponytail-review` were not run as separate passes; the diff was reviewed by hand.
