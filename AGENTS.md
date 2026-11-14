# ArogyaSetu monorepo

Hospital management for many hospitals: the Expo merchant (hospital-side) app in `apps/merchant`, the Supabase backend in `supabase/`, and later a patient app.
Each hospital is its own workspace. A hospital signs up, then invites its doctors, nurses and reception staff, each with a role. Staff only ever see their own hospital’s patients, and the database enforces that.
Booking a doctor is the main feature. Patients book a particular doctor for a session on a chosen day and get a token number, instead of an exact time slot. Reception checks them in, and the doctor taps “call next” to see patients in token order. Every phone updates live. Exact time slots come later.
It works in English, Hindi and Marathi, with more Indian languages planned.

Flow decisions (plan 03, `feature_prompts/product/merchant/03-app-flow-and-screens.md` has the full flow and the 27 v1 screens):
- Roles per hospital: owner, admin, doctor, staff (staff = reception + nurse in v1), and display (waiting-room screen login; tokens and status only). Minimum one owner; only an owner changes an owner, and nobody changes or deactivates their own staff record. One email and password can belong to several hospitals; each hospital has its own staff record and nothing is shared. Staff sign in with email + password; several usable hospitals → `/choose-hospital` (02b, first selected; Back or Use Another Account signs out); they sign out to change hospital. "Remember this device" (on by default) unticked keeps the session in memory only and clears that person's cached data on the next start. A login deactivated everywhere sees `/access-removed` (02c), or `/rejoin` (02d) when that hospital invited it again; they type the code there. Registration is `/register` (owner → hospital → team → done); signed in with no hospital resumes at `/register/hospital`; its team invites are saved, not sent. Invites are passed on by Copy on the pending invite (25b), which copies the invite text with code + Hospital ID; no share sheet, link or email until launch readiness; the invitee joins at `/join` (email + Hospital ID + code, then new password 05b or sign in 05b2), and the hospital comes from the invite.
- Minimum flow, configure later: ask only what the next step needs. Exception: patient registration takes full details.
- Patients belong to one hospital. Identity is phone + name, plus an 8-character Patient ID (case-insensitive, no I/L/O/U). New Booking: search (12c), then a tap locks the patient (12; × clears; Book only when locked) and shows the others on that number as figure tiles (first name, age; one tap switches) with a + Add tile, kept when alone; doctor cards show their next opening (none: greyed, last) and the chosen doctor locks the same way, with the date opening on that opening. Patients (11), New Booking and Bookings (28) filter as you type from 2 letters or 3 digits: a name (anywhere in it, sound-alike across scripts), a phone start or a Patient ID start, at most 20 (plan 17, user replaced "names are never searched"); a complete phone lists everyone on it. Patients tab: A–Z, 20 more per scroll; 19's card (phone, address, DOB, emergency contact) opens Edit Patient like Doctor 20; "Last visit" is the latest completed visit up to today; Save shows similar names on the number (19d), then Save as New Patient. No allergies until a later release.
- Appointment states: booked, checked_in, in_consultation, completed, cancelled, no_show (never came), not_seen (came, session ended), skipped, rescheduled. Only server functions change them, and every change records who and when. Booking (plan 16): New Booking (12) is patient (search) → doctor → date → session; Book on a patient opens it with them chosen. Every booking has a 6-character code (`R4HX-9M`, unique per hospital). A session is full when booked, checked-in, with-doctor, not-here and Done bookings reach its limit. Booking detail (10, plan 20) opens from every booking: patient, doctor and session, token with patients ahead, a status timeline from `appointment_events`, and only the actions the server allows (booked: Check In Now today, Reschedule, Cancel; checked in: Mark Priority (16), Cancel; with the doctor: Checkout (17); not here: Return; done: Book Follow-up, opening 7 days after the visit). The slip (13) shows right after booking or rescheduling: Notify Patient (share sheet, patient's language), Check In Now (today), Reschedule (12b, new token, old marked rescheduled), Cancel (15, reason + note). Optional fee per doctor (`consultation_fee`, ₹, edited on 20b); nothing about payment is recorded. Bookings (28) lists a day by session and refetches on the today topic.
- Tokens are server-assigned per session, never reused. Queue: token order; late arrivals and patients returned after "Not here" go after the next X waiting (per doctor, else hospital default 2); priority (with a reason: emergency, elderly, pregnancy, other; Other needs a note, enforced by the server) goes next. The session's doctor, staff, owners and admins run the queue; other doctors can't. Today and Session Board (plan 18, `/today`, `/today/session/[id]`): one select of today's sessions (`useTodayBoard`, refetched on the today topic; call order computed with the server's rule); cards live, paused, upcoming, then ended (cancelled hidden), chips with counts, Now serving and the next two; Call Next finishes the current visit and calls the next (`call_next(p_finish_current)`); Checkout opens 17 for staff, owners and admins (note, fee Due, optional follow-up with `p_follow_up_of`); the doctor's Done keeps the confirm sheet; End Session (18, doctor and staff) moves waiting patients to the doctor's next session today or marks them not seen; Return on not-here rows (`return_to_queue`). My Queue (plan 19, `/queue`, and a Today | My queue switch for owners/admins with an active doctor record) shows the doctor's live/paused session, else today's next, else none left; the note is saved when the visit closes (Done or Call Next), never on the phone; My Queue rows open nothing. Walk In = 12d (`p_check_in_now`); `sessions.paused_at` shows "Paused N min ago"; the header shows the hospital's day.
- Schedules (plan 10): a doctor's week is fixed parts Morning, Afternoon, Evening, one active block each (`schedule_blocks.name` holds the code; custom parts later). Owners and admins edit them from Staff Member (25c → 20, 20b, 21, 22); a doctor edits their own from the Schedule tab (29), same screens. A doctor's name edit renames their staff record; email is read-only. Change a Day changes one date only and moves booked patients to the doctor's next open session (same day first) or cancels them. On 29, and for staff on 20 → Schedule (20d, the same `DoctorDays` view), a session card opens the Session Board for that session for every role (plan 21: live today 07, a later day's bookings 07e, an ended or past session's history 07d; 30 retired; each stack has its own `board/` routes via `BoardPaths`) and its ⋮ menu lists only applicable changes, each opening 22 on that option; a greyed Not scheduled card adds one; weekly rows open 21. Links are whole cards or rows with a chevron; no pencil buttons. A session changes until its end time only (database too); live/paused change only end and limit. 29 and 22 show 7 days back, read-only. In 22 a card opens on tap and folds with Close; a cancelled session not yet over can be restored (empty) and a missing part added for that date (one per part per date, no overlaps).

This file is the project's memory: it holds every decision that is still true. Plans in `feature_prompts/` are history. The design document, `docs/architecture.md`, is kept current.

## Repo layout

```
apps/merchant/        Expo app (app.json, package.json, metro/tsconfig/eslint config, global.css, src/, assets/)
packages/             shared code, TypeScript source, referenced as "@arogyasetu/<name>": "*"
supabase/             backend: config, migrations, tests, seed, functions (plan 04)
feature_prompts/      plans: product/<app>/, frontend/<app>/, backend/, architecture/; numbers unique repo-wide
design/<app>-<platform>/  approved design sets, e.g. design/merchant-mobile/; change the design there first, then code
docs/                 architecture.md (the design document), diagrams/, feature-ideas.md (add every new idea here)
```

Paths below that start with `src/`, `assets/`, `global.css` or `app.json` are inside `apps/merchant/`.

Monorepo rules: npm workspaces, one root `package-lock.json`, no app dependencies in the root `package.json`. One React, React Native and Expo version repo-wide (`npm why react-native`). Install app packages from `apps/merchant` with `npx expo install`. Never hand-configure Metro for the monorepo. Env vars live in `apps/merchant/.env` (`EXPO_PUBLIC_*` only for public values). EAS runs from `apps/merchant`. Shared UI packages need `@source` in `global.css`.

## Who owns what

Each job has one owner. Use it instead of adding a second tool for the same job. `package.json` is the source of truth for versions.

- **App and screens:** React Native with Expo (SDK 58).
- **Navigation:** Expo Router.
- **UI components:** gluestack UI. Use its components before building your own. How they look (variants, tokens, copy) comes only from `design/merchant-mobile/`; see Design system. They live in `src/components/ui`; import them from `@/components/ui/...`. Date and time pickers: gluestack DateTimePicker over `@react-native-community/datetimepicker`, in our look (iOS spinner in our sheet, 24-hour, 5-minute steps).
- **Styling:** UniWind (Tailwind CSS v4) classes. Design tokens (colors, radii, fonts, `.type-*` text styles) live in the root `global.css`, imported from `src/app/_layout.tsx`. Keep theme blocks at the top level of `@layer theme`. Skip NativeWind and `tailwind.config.js`.
- **Icons:** Lucide through `src/components/icons.ts` only (one file per icon; ESLint blocks the package root), passed to gluestack's `Icon` with `as`. Tabler patient figures are local SVGs in `person-figure`.
- **Theme:** light only (Setu Light) until a dark theme is designed. `_layout.tsx` calls `Uniwind.setTheme("light")` and sets `GluestackUIProvider mode="light"`; Uniwind needs a dark block, so it repeats the light values.
- **App state:** Zustand.
- **Data from the server:** TanStack Query, following the `expo-data-fetching` skill. Skip the SWR option it offers. Sessions live in chunked SecureStore (`src/lib/session-storage.ts`); query data is saved on the phone only when marked `meta: { persist: true }`, never patient data.
- **Database, sign-in, data rules, live updates and server functions:** Supabase.
- **Forms:** react-hook-form and zod.
- **Long lists, animation and gestures:** FlashList, Reanimated and Gesture Handler. Every screen whose main content is a server list uses FlashList v2 (Patients, Bookings, Staff, Today, Session Board), never inside a ScrollView: the search box (and Bookings' date strip) pinned above the list (the Session Board's search scrolls in under its session card and sticks via `stickyHeaderIndices`, 07b; FlashList draws the stuck copy separately, so focus the visible one), other filters in `ListHeaderComponent`, `maintainVisibleContentPosition` off for filtered lists; while typing narrow the rows on screen locally until the server answers, never swap in skeletons; `keyExtractor` always; `getItemType` for mixed rows; memoized `renderItem` plus `extraData` for anything it reads outside `data`; no `key` props or `useState` inside rows (cells are recycled; use `useRecyclingState`); no `estimatedItemSize`; judge speed in release builds. Short fixed choices in forms stay plain rows. Details: design doc, Frontend architecture.
- **Languages:** react-i18next.
- **Builds and store releases:** EAS Build and EAS Submit, run with `npx eas-cli@latest` from `apps/merchant`. Docs: https://docs.expo.dev/eas/index.md

## Commands

Run Expo, EAS and gluestack commands from `apps/merchant`; `npm install` and the root scripts (`npm run start | ios | android | web | lint | typecheck | i18n:check`) from the repo root. The root `.npmrc` sets `legacy-peer-deps=true` (gluestack init); keep it unless a gluestack upgrade proves it unnecessary.

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server (add --tunnel only when the phone is off the Mac's network)
npx expo lint && npx tsc --noEmit                    # lint, then typecheck
npx expo-doctor; npx expo install --fix              # diagnose, then fix incompatible package versions
npx eas-cli@latest <cmd>    # EAS builds, submits, and updates (use instead of bare `eas`)
npx gluestack-ui@latest add <component> --path src/components/ui  # add a gluestack component; never copy one in by hand. Always pass --path: the CLI default is outside src/
# From the repo root. Dev project only; never run db reset against production:
supabase migration new <name> && supabase db push        # or: supabase db reset --linked
supabase db query --linked -f supabase/seed.sql           # re-run a changed seed (guarded blocks); db push --include-seed only updates its hash
scripts/db-test.sh; node scripts/realtime-check.mjs       # tests; needs the root .env and the seeded demo hospital
supabase gen types typescript --linked > packages/db-types/src/database.types.ts
```

## Expo

- Expo ships breaking changes every SDK release, so don't trust memory. Before touching an Expo, EAS, or React Native API, check the `expo` major version in `package.json` and read `https://docs.expo.dev/versions/v<major>.0.0/`. For anything else, start from https://docs.expo.dev/llms.txt and follow its links.
- Routes live in `src/app/`: every file is a screen and `_layout.tsx` files define navigators. API routes are `src/app/api/*+api.ts`. Keep components, hooks, and utils outside `src/app/`. Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- `ios/` and `android/` are generated. Never create or edit them by hand; configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, switch to a development build (`npx expo run:ios`).
- Use the Expo MCP connector, when it's available, to search Expo docs and run builds.

## Design system

**Required for every UI change to the merchant app, however small** (screens, components, copy, colour, spacing, motion): before writing code, read `design/merchant-mobile/README.md` (folder map, every screen, tabs by role, the design in one minute), the matching sections of `04 Design Rules/DESIGN.md` (`design_rules_summary.md` is the one-page version), and the `05 Design System/` tokens and component READMEs involved; then build only from them. If the design doesn't cover the change, stop and ask; never invent a look. Web, tablet and TV layouts (the app's web build) also follow `design/merchant-web/`: its `README.md`, `03 Design Rules/WEB.md` and screens W01–W10; its shared rules and design system are copies of mobile's, so change mobile first, then copy. `design/merchant-mobile/` is the source of truth (approved 6 Nov 2026). Authority: `04 Design Rules/DESIGN.md`, then `05 Design System/tokens.json`, then each component's README, then a screen's `code.html` for pixel values. Where `bundle.css` disagrees with DESIGN.md, DESIGN.md wins. Tokens live in `global.css`: `X-foreground` is the design's `X-ink`, `foreground` is `ink`, `background` is `bg`, `muted-foreground` is `muted`; design-only names (`tint`, `tint-strong`, `tonal`, `field`, `selected-fill`, `loader-base`, edge colours) keep their names.

- **Rules:** consequential actions confirm with `ConfirmSheet` (question title naming the result, what changes with status badges, optional butter warning, action plus a tonal way out; the action ignores taps for 250ms); every finish uses it (the doctor's Done, Call Next with someone with the doctor; Checkout's confirmation is screen 17; Reschedule asks "Move N to day?"; calling with nobody to finish goes straight through), and only the doctor sees the note line and missing-note warning; frequent easily undone actions (Check In, Pause) get press feedback only. One peach `primary` button per screen, placed after the content (only the live queue, 07/08, pins it in a BottomDock); selection is a `strong` border, never peach; secondary buttons are `tonal`, never white; status colours mean status only, sky and lilac identity only; cards use shadow (`shadow-rest`, `shadow-card` for focus), not borders. Text on peach is ink; `strong` is for links, focus and on states. A value with no token is listed in the plan, never hardcoded.
- **Text:** use `Text` and `Heading` with a `variant` (the design's names: `page-title`, `inner-title`, `row-title`, `token`, …), never raw sizes or weights; a custom font's weight is its own file. Heading's `size` only sets the heading level.
- **Components** in `src/components/ui`: Button, Badge, Chip, Segmented (block, or `shape="pill"` for the auth language switch), Checkbox, Switch/SwitchRow, Input, Card, Notice, TokenStub, PersonIcon tiles, OptionCard/HospitalOption, DateChipStrip, QueueRow, SessionCard, AppHeader (auth EN▾ opens LanguageSheet), AuthScreen, Steps, InfoList, FieldError, BottomDock/Fab (Fab = one floating pill per screen, icon + one short verb "Book"/"Add", same spot on Today, Bookings, Patients, Patient, Staff; press feedback only), ContactFooter, Logo, Stepper (`field` inside cards), SheetSelect, DateTimePicker (`field` trigger inside cards), DayChips, WeekdayDots, RadioList, DaySessionCard, Input `locked`. Patient rows use `PatientRow`, the others on a number `FamilyRow` (12 and 19; `src/components/patient`), tiles `PatientIcon` (`lg` on 19). Booking pieces (`src/components/booking`): `BookingForm` (12/12b), `SessionOption`, `BookingView` slip, `CancelBooking`, `BookingRow`, `BookingStatusBadge`; routes live in both the Bookings and Patients stacks with a `root`. Press feedback goes through `PressableScale`. `src/app/dev/gallery.tsx` shows them all (`?section=`, `?lang=`, Replay splash).
- **Component rules:** screens use only `src/components/ui`. A new look is a new variant in that component, never classes on a screen that change its colour, size or radius. Small controls (`sm` buttons, chips, icon buttons) pass `HIT_SLOP` to reach 44pt. A button that starts async work is disabled and shows `ButtonSpinner` until it settles, so a second tap can't send twice. A status badge always has its word and a `BadgeIcon`, with the variant chosen by meaning as written in `badge/index.tsx`.
- **Motion:** crisp, not playful. Actions repeated all day (Check in, Call next, Done, tab switches) get press feedback only. Other UI motion uses ease-out, stays under 300ms, exits faster than it enters, and has no bounce except drag-to-dismiss. Animate only transform and opacity; reduce motion keeps fades and drops movement.
- **Start-up:** native splash → `AppSplash` (01b, at least the ~2.7s two-beat intro) → first route. New start-up work adds its condition to `useAppReady()` instead of drawing its own loading screen. Device-dependent output on web waits for `useHydrated()`.
- **Clinical warnings:** priority, allergy and errors always keep a word and an icon, never color alone. **Token colors in JS:** use `useTokenColors`, not `useCSSVariable`, so web hydrates correctly.
- **Design skills:** for any design change, new screen or check against the design, load `emil-design-eng` and `apple-design`. Motion: `animate-expo` (with `expo-animation`) to build, `review-animations` to check, and `improve-animations`, `find-animation-opportunities` or `remove-animations` to audit. Run `break-ui` on new screens (long names, Hindi and Marathi, large counts); use `mobile-native` for the web build on phones. Where a skill's web advice clashes with these rules, these rules win.
- **App size:** icons are SVG; no icon fonts or PNG icon sets; images are WebP through `expo-image`; ask before adding any asset over 100 KB.
- **Docs:** gluestack, UniWind and Tailwind v4 change often, so start from https://gluestack.io/llms.txt and https://docs.uniwind.dev/llms.txt.

## Languages

- `Text`, `Heading`, Button, Badge and Alert pick the font from the string through `src/lib/script.ts`, so typed names work on any screen. To add a script, add its range and class map there, plus its fonts and `.type-*-<script>` classes in `global.css`.
- Devanagari styles are one step larger than English up to 17px, never below 14px, line height at least 1.5×, no letter-spacing or uppercase. Use `min-h-*`, never fixed heights, so layouts grow with text. System text scaling stays on; token stubs, badges, tab labels, the app header, Segmented labels and the row Book button cap at 1.3×.
- Show tokens through `formatToken(value, locale)`: Devanagari digits in Hindi and Marathi, Latin otherwise. Dates and times go through `src/lib/format-date.ts` (Latin digits; Marathi defaults to Devanagari). Patient IDs and phone numbers stay Latin; Devanagari digits typed into them are converted on input.

## Backend

- **Writes:** all go through Postgres functions (RPC); the app only reads tables. Every `public` RPC starts with `private.require_role` (plus a rate-limit check for writes); the exceptions are `my_memberships()` (only the caller's own memberships), `my_rejoin_invites()` (the caller's own invites, only where they hold a deactivated membership, since emails aren't confirmed) and `invite_check` (signed out; answers only when email, Hospital ID and code all match, with a per-invite wrong-code lock). New tables need explicit grants and row rules. Migrations are versioned, in `supabase/migrations`. Row rules run as the caller, so their `private` helpers are the only ones `authenticated` may execute.
- **No hard deletes:** every delete is a status change (deactivate, cancel, archive, close) with who and when; foreign keys are `on delete restrict`. Permanent erasure is a platform-admin job outside the app.
- **Concurrency:** lock before checking (hospital → session → patient → appointment), change a single appointment's status only `where status = <expected>` (bulk moves re-read their rows under the session lock), treat unique constraints as the final guard. Retryable writes carry a `client_request_id`.
- **Security:** never use `user_metadata` for authorization. `security definer` helpers live in `private` with `search_path = ''`. Text columns have length limits; inputs are validated in the database; errors return codes, never data; no patient data in logs or live updates. Never paste passwords, service keys or connection strings into chat.
- **Roles and data:** `display` reads only `display_board` and the today channel. Suspended hospitals are read-only; closed ones are hidden. The queue is derived from appointments: priority by time marked, then `queue_key`; a token is late once a higher token was called. The database stores codes and typed text; the app translates codes.

## Rules

- Secret keys (Supabase service role key, other tokens) never reach the app bundle. Use them only in Supabase server functions, API routes, and local scripts such as seeding. Never put them behind `EXPO_PUBLIC_`, which is bundled into the app. Never commit or read any `.env*` file, examples included; all are git-ignored and denied to Claude. The root `.env` holds `SUPABASE_DB_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; `apps/merchant/.env` holds `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Ask before adding a dependency or service, changing the schema once content exists, or deleting data. Prefer Expo modules over third-party libraries.
- **Git:** changes reach `main` only through a pull request the user reviews and merges. Work on a branch (e.g. `plan-09-staff-invites`), commit there, ask before pushing it, then open the PR. Never commit to or push `main` directly.
- **Design check:** always compare work with the design document before and while building, small fixes included. Never move away from the core architecture unless it is a blocker: convenience, speed or preference don't count, so find the way that fits the design. If it is a true blocker, stop and warn the user in the question panel: what blocks, what would differ, why it matters. Build the departure only after they approve it, then record it and why in the design document.
- Whenever you need input from the user, ask through your tool's built-in question panel so they pick from options instead of typing. Give two to four clear options with the recommended one first. Fall back to plain text only if no such panel exists.

## How we build features

**Always run every step below, in order, for each new feature or change across several files, including setting up a library or service.** Only small fixes and questions skip this, or the user explicitly saying to skip it. A direct request like "set up X" still starts at step 1. Don't try out the work, even in a scratch copy, before the plan is approved, unless the user agrees to it.

1. **Understand.** Read the code involved and the matching sections of the design document. Open an earlier plan only if this feature builds directly on it (pick by file name). Read the current docs pages for the APIs you'll use, and load a matching skill if one exists (e.g. the Expo skills). Don't write version-specific APIs from memory.
2. **Ask.** If a real decision is unclear (scope, visible behavior, data shape), ask in the question panel, batching questions into one round and following up only if the answers raise new ones. Pick defaults for the rest and list them. If a decision in this file looks wrong, raise it instead of changing it.
3. **Plan.** Copy `feature_prompts/TEMPLATE.md` to `feature_prompts/<type>/[<app>/]NN-feature-name.md` (type: product, frontend, backend, architecture; app subfolder for product and frontend; next number repo-wide) and fill it in, including the `Scope:` line. The plan must be self-contained, so a fresh session can build it from this file plus the plan alone.
4. **IMPORTANT: stop and wait.** Write no app code until the user approves the plan. Ask for approval in the question panel (approve, or request changes). If they request changes, update the plan and ask again. On approval, set `Status: approved`.
5. **Build** step by step, checking each one. If a step turns out wrong, stop and explain instead of redesigning.
6. **Close out.**
   - Run the plan's Verification, give the report described under Reporting, add a short `## Result` to the plan and set `Status: done`. Checks only the user can run go in root `TODO.md` until done, then come out.
   - Update the design document for every feature: diagrams, tables, status and `Last checked against`, removing what is no longer true.
   - Update this file: put each lasting decision in the section it belongs to. Replace or remove rules that are no longer true instead of appending. Keep this file under 150 lines.

## Building from designs

Screens come from `design/merchant-mobile/01 Screens/<id>/` (`screen.png` + `code.html`), not chat attachments. Screens must match them exactly: layout, spacing, sizes, colors, type, radii, icons, and copy.

- Icons, fonts, and brand images come from `assets/` or the chosen icon library, never recreated from a screenshot. Sample photos may be remote placeholder images. If an asset is missing, use a marked placeholder and list it.
- Map every color, font, spacing value, and radius to a design-system token. List values with no token in the plan as proposed new tokens instead of hardcoding them. When creating the design system itself, derive the tokens from the designs.
- UI plans describe the design (elements, states, tokens, assets) well enough to build without the image. In a new session, reopen the screen's folder in `design/merchant-mobile/` instead of asking for an attachment.
- After building, open the screen in the iOS simulator (deep link with `xcrun simctl openurl booted <url>` when it isn't the first screen: the `app.json` scheme in a development build, `exp://127.0.0.1:8081/--/<route>` in Expo Go), take a screenshot (`xcrun simctl io booted screenshot <path>`), and compare it with the design. List every difference, fix, and repeat. Report which values were estimated from an image.

## Reporting

End every piece of work that changes code (features and fixes, not answers to questions) with this report. Use these headings in this order, and leave out any section that would be empty.

- **Done:** one line on the outcome, then the files changed and what changed in each.
- **Verified:** each check with ✅ or ❌ and its evidence (command output, screenshot). List what wasn't checked as ❌ with the reason. Never mark something ✅ without running it.
- **You need to:** numbered actions only the user can take, such as keys, dashboard settings, manual steps in Supabase, or assets to provide.
- **Test it yourself:** numbered steps to reproduce the result from a fresh start, ending with `Expected:` and what the user should see.
- **Notes:** defaults picked, trade-offs, and anything left for later.

## Checks

- Lint and type check pass before any task is called done. Screens that load data handle loading, error, and empty states.
