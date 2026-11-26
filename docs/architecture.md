# Clinic Console architecture

Status: living document
Last checked against: branch `main` (uncommitted), plan 36 (2026-11-25)

Unlike the plans in `feature_prompts/`, this document is kept current. Every feature updates it in the same piece of work, diagrams and status table included. The core architecture changes only for a true blocker, after a warning and the user's approval (see `AGENTS.md`). Diagrams are hand-editable SVG files in `docs/diagrams/`.

## Overview

Clinic Console's backend is built and tested, and the merchant app is connected to it: sign-in, Choose Hospital and hospital registration run against Supabase with live updates. The next plans wire the remaining approved screens.

Clinic Console is hospital management for many hospitals. Each hospital is its own workspace. Patients book a doctor's session and receive a token number. Reception checks them in, the doctor calls the next patient, and every phone updates live in English, Hindi or Marathi.

This document is for engineers joining the project and anyone reviewing its design. Migrations and app source were read directly; plans 03 and 04 supplied intent. Where they disagree, the code wins and the difference is listed under Risks.

| Part | What exists today | Evidence | Status |
| --- | --- | --- | --- |
| Database and rules | 18 migrations: 13 tables, 48 public functions, 19 row rules, 3 scheduled jobs | 495 pgTAP checks, 16 race checks | Built and tested |
| Live updates | Broadcast triggers on private channels | 16 of 16 checks with real clients; a live change refreshed the app screen in the simulator (9 Nov) | Built and tested |
| Sign-in | Email and password, Sign In screen (02) with Remember this device; Choose Hospital (02b, `/choose-hospital`) for logins with several hospitals (plan 07b); a login removed everywhere sees Access removed (02c, `/access-removed`), or Rejoin Hospital (02d, `/rejoin`) when that hospital has invited it again, and rejoins by typing the code (plan 09b) | Password reset (waits for custom SMTP) | Partly built |
| Hospital registration | `/register`: owner (sign up or existing account), hospital details, team invites (saved, not sent), summary with the hospital ID (plan 08) | Database tests for the code and address; screens checked in the simulator; tapping through is your manual check | Built |
| Staff and invites | Staff tab (23, 23b) with Add Staff (24), Staff Member (25, 25b); Join with Invite Code (05a) and Accept and Join (05b, 05b2); invites passed on as code + Hospital ID by Copy (plan 09) | Database tests; screens checked in the simulator in English, Hindi and Marathi; `scripts/join-check.mjs` and tapping through are your manual checks | Built |
| Doctors and schedules | From Staff Member (25c): Doctor (20) with late-arrival gap and the three weekly parts, Edit Doctor (20b) with the specialty sheet (20c), {Part} Session (21), Change a Day (22) with moving or cancelling booked patients; the doctor's own Schedule tab (29) reuses them (plan 10). Tapping an upcoming session on 29, or a one-day change on 20/29, opens 22 on that date and session (`?date=&session=`); an open session folds with Close and keeps its change (plan 11). Closed cards have no Change button; a cancelled session not yet over can be restored and a part with no session added for that date (22b, 22c; plan 12). Schedule (29) shows 7 days back to the window; a session card opens the Session Board for that session (plan 21: live today, 07e for a later day, 07d history; Session 30 retired) and its ⋮ menu opens 22 on one option (time, limit, cancel, restore), a greyed Not scheduled card adds one, the weekly rows open 21 (chevrons, one destination per card); no Coming up or Changes to one day; passed sessions show Time passed. The avatar opens an Account placeholder (plan 13). Staff reach the same day view from Doctor (20) → Schedule (20d, `/staff/doctor/[doctor]/schedule`, with matching `view/[session]` and `day` routes); 29 and 20d share `DoctorDays` (plan 14) | Database tests; screens checked in the simulator in English and Hindi; saving, applying and the pickers are your manual checks | Built |
| Patients | Patients tab (11, FlashList): everyone A–Z, 20 more per scroll, and "N registered"; the search box filters as you type (plan 17): a name (anywhere, sound-alike across scripts), a phone start or a Patient ID start, through `search_patients` (trigram and prefix indexes, at most 20); a complete phone lists everyone on it with their last visit (11b) or offers New Patient (11c). Patient (19): the card (phone with copy and call, address, date of birth or age, emergency contact) opens Edit Patient (19c); Visits (newest first, up to 20, status badges); "Others on {phone}" as the same figure tiles and + Add as New Booking (`FamilyRow`; a tile opens that patient); Book opens New Booking with the patient chosen, and a visit opens its slip. New Patient (19b) and Edit share one form; Save shows similar names on the number (19d) and then reads Save as New Patient. Routes `/patients`, `/patients/new?phone=`, `/patients/[id]`, `/patients/[id]/edit` (plan 15). Allergies are left out for now | Database tests (61 in `04_patients.sql`); 11, 11b, 11c, 19, 19b, 19c checked in the simulator, 11b in Hindi and 19 in Marathi; saving and 19d are your manual checks | Built |
| Booking | New Booking: find the patient by name, phone or Patient ID (12c), tap to lock them (12; × clears, and Book stays disabled without a patient), with the others on that number as figure tiles (first name, age; one tap switches) and a + Add tile, kept when no one else is on it → doctor cards with each one's next opening (`useDoctorOpenings`; none is greyed and last), locked the same way → doctor → date → session cards (x/limit, Available/Full, next token), fee card, retry-safe Book. The slip (13) shows any booking: token, 6-character booking code, patient, doctor, session, phone, fee; Notify Patient (share sheet in the patient's language), Check In Now (today), Reschedule (12b, Current booking card) and Cancel (15, reason, note, notify). Bookings tab (28): date chips, phone/Patient ID search, doctor chips with counts, sessions in token order, Show all, live refetch on the today topic. Optional consultation fee per doctor on Edit Doctor (20b). Routes `/bookings`, `/bookings/new`, `/bookings/[id]` with `reschedule` and `cancel`, and the same under `/patients/book` and `/patients/booking/[id]` (plan 16) | Database tests (65 in `05_booking_queue.sql`, full suite 547); 12, 12b, 13, 15 and 28 checked in the simulator, a live update shown on 28, booking rows in Marathi; tapping through Book, Check In, Reschedule and Cancel are your manual checks | Built |
| Today and Session Board | Today (06, `/today`): every session of the hospital's day as a card (by start time, then doctor, never by status (plan 25); cancelled hidden) with status chips and counts, a doctor-or-chamber search, Now serving with Checkout, the next two in line with Call Next or Check In, and Walk In, Check In, Start/Pause/Resume and Session Board buttons; floating Book. Session Board (07, `/today/session/[id]`): the card with Other sessions today, Now serving, a name/phone/Patient ID search that sticks under the header when scrolled (07b), everyone next in line in call order, and a pinned dock (Call Next with the next token and name, Walk In, Check In, Pause, End Session). Call Next finishes the current visit and calls the next in one call. Walk In (12d) books and checks in; End Session (18, plan 19) moves waiting patients to the doctor's next session today or marks them not seen. Call Next confirms with the ConfirmSheet when someone is with the doctor (plan 19); not-here rows have Return (07c). One select feeds both screens and refetches on the today topic. Owners and admins run the queue too (plan 18) Plan 21: the board opens for any session (live today; a later day's bookings 07e; an ended or past session's history 07d, read-only, rows to Booking detail) from Today, Schedule (29) and Staff → doctor (20d), each stack with its own `board/` routes. | Database tests (83 in `05_booking_queue.sql`, full suite 578); 06, 07, 12d and 18b checked in the simulator with a live demo session; tapping through the actions, the sticky search and two-phone live updates are your manual checks | Built **Plan 23:** every finish is Checkout: the Checkout sheet (17, 17b; a form sheet on each stack's `booking/[appointment]/checkout` route) with the doctor's note (the session's doctor edits it via the `useNoteDraft` store, carried from Now seeing; others read it), fee Due and Book follow-up; Call Next with someone with the doctor opens it with `?next=1` and finishes through `call_next(p_finish_current)`. The doctor's Done is Checkout; `CallNextConfirm` (08d, 08e) is removed. New Patient has a `new-patient` route in each stack with New Booking, so the tab never changes mid-booking. **Plan 24:** Today shows short session cards (`SessionCard short`: doctor, times, status, NOW and counts, the next step) that open in place (`useTodayOpen`, several open) and a date strip; another day (`useDaySessions`) lists that day's sessions, which open their board. **Plan 25:** one `SessionControls` row (Walk In · Check In · Pause/Resume · End) on Today's open card and the board dock (both views); the primary is Checkout while a patient is with the doctor, else Call Next or Start; greyed controls carry a one-line reason; Pause and End wait for Checkout; a doctor runs one session at a time. **Plan 29:** one Today for every role: the doctor's My Queue tab (08, `/queue`) and the owner-doctor Today \| My queue switch are gone; doctors' tabs are Today, Schedule, Patients. Today gives anyone with an active doctor record a Mine chip (doctors open on it, owner- and admin-doctors on All) and opens their own live or paused session by itself. `BoardScreen` shows the doctor's view (07i: part card, Now seeing with the note, Checkout, Not Here) whenever the signed-in doctor opens their own session's board today, on any tab; the `viewer` prop and `MyQueue` are removed. **Plan 30:** the call next Checkout sheet has a "Call token N next" switch (on each time); off checks out with `markDone` and calls nobody, so the session can be paused after (17d). **Plan 34:** on, Checkout runs `markDone` and then `call_next` (without finishing anyone), so a second phone checking out the same visit gets `status_changed` instead of finishing the patient just called. |
| Appointment management | Booking (10, plans 20, 22) opens from every booking (Today, the board, Bookings, a patient's visits) and right after booking or rescheduling (`?booked=1`: Confirmed; the slip 13 and its `slip` routes are retired). One token slip layout for every status: the ticket (hero token, NOW while with the doctor; hospital, day, part and times, code, patients ahead when checked in, Moved to …), patient and doctor; the phone row with Copy, Call and Notify (share sheet); the status timeline from `appointment_events`; the doctor's note once done; the fee. Buttons after the content: the next-step primary (Check In Now today or Notify Patient; Mark Priority; Checkout; Return; Book Follow-up; Book Again; Open New Booking), then Reschedule and Cancel in fixed slots, greyed when not allowed. Reschedule also moves a checked-in booking (plan 22 migration). Queue rows on the board and Today's cards have a ⋮ (07g, `RowMenu`): View booking, then Mark priority (or Undo priority, `clear_priority`, toast), Reschedule, Undo check-in (`undo_check_in`, toast), Cancel booking. A priority booking's primary is Undo Priority. Session cards' ⋮ (29d) starts with Session settings (22 on that session). Reasons on Mark Priority (16) and Cancel (15) are compact rows that fold to the chosen one with × (16b, 15b), sharing `ChoiceGroup`, `ChosenCard` and `ChoiceHeader` with New Booking's patient and doctor; nothing is pre-chosen. | Database tests (88 in `05_booking_queue.sql`, full suite 583); 10, 10b, 10c, 16 and 17 checked in the simulator; tapping through priority, checkout with follow-up and reschedule are your manual checks | Built **Plan 24:** a fee per visit (`appointments.fee`, default from the doctor's fee by trigger, copied on reschedule, `set_fee`), edited through one `FeeCard` on 12, 10 and 17. Bookings (28) is a flat list whose rows name their doctor and session (`BookingRow doctor`). **Plan 31:** cash payments in an append-only `payments` table (`method` cash, `status` recorded/voided, `reference`; ready for UPI), `record_payment` and `void_payment` (reason; owners/admins any time, the recorder the same day); the fee card on 10 reads Due or ✓ Paid with Record Payment and Undo payment (ConfirmSheets 10f, 10g), No fee charged with Add fee for cancelled, no-show and not-seen bookings, Fee moved for rescheduled; Checkout records "Paid in cash"; `set_fee` takes those statuses and refuses a paid fee (`fee_paid`). Bookings has status chips. Doctor day strips start no earlier than the doctor record. |
| Account and hospital settings | Account (26/26d, `/account`, above the tabs): My profile (opens Edit Profile 26b: name, optional mobile `hospital_members.phone` via `member_update_self(jsonb)`, which also renames the doctor record), App preferences (Language; Appearance Light only), Clinical role (I am also a doctor here, My doctor profile), Hospital, Security and login (Change Password 26c: current password checked by signing in, then `updateUser`). Hospital Settings (27, owners and admins): Hospital profile with the Hospital ID (`code`, Copy), Edit Hospital (27b, registration numbers `hfr_id`, `cea_reg_no`), booking rules; owners request closure (27c, 27d: `close_requested_at`, `close_requested_by`). Hospital Details (27e) read-only for staff and doctors. New design pieces: `SectionHeading` (eyebrow), `RoleBadge`, `SettingTile`. | 190 + 131 checks in `01_isolation.sql` and `02_invites_staff.sql` (closure request, developer close, mobile, rename, registration numbers); 26, 26d, 27, 27e, 26b and 27b compared in the simulator as owner and staff | Built (plan 26). Uploads, email change, the dark theme and hospital languages are later |
| Section headings and role badges | Plan 27: every section title on a screen or inside a sheet is `SectionHeading` (eyebrow: 16px icon from `SECTION_ICONS`, one icon per title, small strong uppercase title, an optional note on the right); each sheet's own title is `SheetTitle` (centred, a step larger). `ConfirmSheet`, `SheetSelect`, the language sheet and the date picker use `SheetTitle`; `InfoList` and `ChoiceHeader` use `SectionHeading`. Every role badge is `RoleBadge`. | Simulator: Staff, New Booking, Session Board history; lint, typecheck, i18n | Built |
| Language | Plan 28: `hospital_members.app_language`, saved through `member_update_self` and returned by `my_memberships`; applied after sign-in and on hospital change (`useMemberLanguage`), changed on Account only (`useSetAppLanguage`, cache updated at once). Tab headers have no language pill; auth screens keep it (with the language icon) or Sign In's switch. Native and web date pickers and the calendar follow the app language. | 135 checks in `02_invites_staff.sql`; simulator: Hindi saved on the record opens the app in Hindi on an English phone, and back | Built |
| File storage | 2 private buckets, 5 MB limit | Rules tested in SQL; upload through the Storage API not tested | Partly built |
| App shell | Expo SDK 58, gluestack, UniWind, Setu Light (plan 06a); Supabase client with sessions in chunked SecureStore, TanStack Query, Zustand, react-i18next, offline banner, access-removed and suspended states (plan 06) | Offline banner, access removed and suspended checked in the simulator (9 Nov) | Built |
| Other merchant screens | Approved designs in `design/merchant-mobile` (61 screens); flows and routes from plan 03 | None yet | Planned |
| Patient app, billing, exact time slots | Named as later growth | None yet | Planned |

## Goals and constraints

The design puts correct queues and tenant isolation ahead of everything else, because a wrong token or a leaked patient record is worse than a slow screen.

**Constraints**

- Supabase is the only backend: no other server and no second auth provider.
- Work happens on a cloud development project in Mumbai. The Mac has no container runtime, so there is no local Supabase.
- Staff sign in with email and password. There is no SMS provider in v1.
- The app supports English, Hindi and Marathi from the start, and more Indian languages later.
- A future patient app must book into the same queues, so business rules cannot live in screens.

| Quality | What it means here | How the design delivers it |
| --- | --- | --- |
| Tenant isolation | Staff only see their own hospital's data | Every hospital-owned table carries `hospital_id` and a row rule; the database enforces it, not the app |
| Queue correctness | Tokens never repeat; one patient with the doctor per session | Session row lock, unique indexes, server-assigned tokens |
| Live updates | Every phone follows the queue without refreshing | Database triggers broadcast small messages; screens refetch |
| Auditability | Every change records who and when | `appointment_events`, trigger-written `audit_log`, no hard deletes |
| Privacy | No patient data leaks through side channels | No names in live messages or on the waiting-room display; errors return codes |
| Resilience | Retries and dropped connections do no harm | `client_request_id`, refetch on reconnect, 5 s statement and 2 s lock timeouts |
| Language support | Changing language never changes data | Database stores codes and typed text; the app translates codes |

## High-level design

One Expo app talks directly to Supabase, and Postgres holds all business rules. There is no application server between them, so the database is the only place a rule can be enforced or bypassed.

![System context: staff and the waiting-room screen all reach one system](diagrams/01-system-context.svg)

In these diagrams a dashed border or arrow means planned.

![Containers: reads, writes and live messages take separate paths to Postgres](diagrams/02-containers.svg)

The app talks to four Supabase services. The arrow from Postgres to Realtime is the one that keeps every phone in step.

| Component | Responsibility | Notes |
| --- | --- | --- |
| Merchant app | Screens for owners, admins, doctors, staff; full-screen waiting-room display | Holds no secret keys; publishable key only |
| Supabase Auth | Email and password sign-in, sessions | JWT expiry 3,600 s; email confirmation off in v1 |
| Data API | Exposes the `public` schema over HTTPS | Max 200 rows per read |
| Postgres 17 | Tables, row rules, RPCs, triggers, scheduled jobs | Region Mumbai (ap-south-1) |
| Realtime | Delivers broadcast messages to subscribed phones | Private channels only; public access off |
| Storage | Hospital logos and verification documents | Private buckets, signed URLs valid 1 hour |
| Edge Functions | Reserved for jobs Postgres cannot do | None exist yet |

## Repository, delivery and environments

The repository is an npm-workspaces monorepo with one lockfile, and the same migrations will build every environment.

| Path | Holds |
| --- | --- |
| `apps/merchant` | Expo app: routes, components, design tokens, assets |
| `packages/db-types` | `@clinicconsole/db-types`, TypeScript types generated from the schema |
| `supabase/` | Config, 9 migrations, seed, pgTAP tests |
| `scripts/` | `db-test.sh` (pgTAP and races), `realtime-check.mjs` (real-client checks) |
| `feature_prompts/` | Plans by type, which are history |
| `docs/` | This document, its diagrams, and `feature-ideas.md` for upcoming ideas |
| `design/merchant-mobile` | The approved Setu Light design: 39 screens, `DESIGN.md` rules, tokens, components, fonts. The source of truth for UI; design changes land here first |
| `AGENTS.md` | Every decision that is still true |

![Delivery: one set of migrations builds every environment](diagrams/03-delivery.svg)

Only the development project `arogyasetu-dev` exists. A separate production project comes later from the same migrations, on the Pro plan with backups and point-in-time restore. Nothing is changed by hand in the dashboard, except settings the CLI cannot apply, such as turning off Realtime public access. App builds and store releases will use EAS Build and EAS Submit from `apps/merchant`; `eas.json` does not exist yet.

**Monorepo rules.** The repo keeps one React, React Native and Expo version and one lockfile. The root `package.json` holds no app dependencies. Shared packages ship TypeScript source with no build step. Expo configures Metro itself, so it is never configured by hand.

## Frontend architecture

**Tab screens (plan 36).** One look, set in three `src/components/ui` components: `TabHeader` (mark, name + hospital, avatar, then the `page-title` with its date or count on the right; it reads the member itself), `TabToolbar` (the date strip and search under the header, 16px apart, the strip's first chip on the 16px margin) and `SearchField` (every search box, 7 today: Input `size="search"` 48px/15px, magnifier or spinner, ✕ to clear, a "Search …" placeholder). Today, Bookings, Patients and Staff use all three; Schedule uses `TabHeader`. Brand (25 Nov): the Clinic Console mark (transparent `splash-mark.png`) and the script name image (`Wordmark`) in every header; inner headers carry the same brand row above their `inner-title`.

**Floating action.** One labelled pill (icon + one short verb: "Book" on Today, Bookings and a patient's page; "Add" on Patients and Staff), bottom-right above the tab bar, press feedback only; lists keep bottom room so the last row clears it.

**Lists (plan 17).** Screens whose main content is a list of server data render it with FlashList v2 (`@shopify/flash-list` 2.3.2): Patients (11, A–Z loaded 20 at a time with `onEndReached`), Bookings (28, sessions flattened into header, row and "Show all" items) and Staff (23). Short, fixed choices inside forms (reasons, sessions, the doctor picker, a patient's visits) stay as plain rows. Practices, from the FlashList v2 docs:
- The list is the screen's scroller, never nested in a `ScrollView`. The search box (and Today's and Bookings' date strip, in `TabToolbar`) is pinned above the list so it can't scroll away as results change; other filters and the section heading go in `ListHeaderComponent`, empty and error states in `ListEmptyComponent`, gaps in `ItemSeparatorComponent`. Filtered lists turn `maintainVisibleContentPosition` off (its default anchoring scrolled the header out of view when results shrank).
- Typing is repeated all day, so results never swap for skeletons (emil-design-eng): the rows on screen narrow at once by the same rules (name, phone start, Patient ID start) and the server's answer fills in the rest, sound-alike names included, so nothing stale shows and nothing jumps; the search box's magnifier turns into a small spinner in the same slot. Server searches wait for a 150 ms pause in typing. Skeletons are for a screen's first load only.
- Cells are recycled: a row is re-rendered with a new `item`, not remounted. Rows hold no `useState` that should reset per item (use `useRecyclingState`), and nothing inside a row takes a `key` (use `useMappingHelper`'s `getMappingKey` when mapping).
- `keyExtractor` always (it also prevents layout glitches when scrolling up); `getItemType` whenever rows differ in kind, so each kind recycles from its own pool.
- Memoize what is passed in (`renderItem` with `useCallback`, components defined outside render), and pass `extraData` for anything `renderItem` reads outside `data`, such as the language or the search.
- v2 needs no `estimatedItemSize`; `maintainVisibleContentPosition` is on by default. Measure performance in a release build, since dev mode renders a smaller window.

The shell and the data layer are built (plan 06): the Supabase client keeps the session in chunked SecureStore, TanStack Query holds server data, Zustand holds app state, and react-i18next, react-hook-form, zod and FlashList are installed. Only non-patient data is saved on the phone, and only for queries marked `meta: { persist: true }`; patient details stay in memory.

![Frontend layers: shell, design system and data layer are built](diagrams/04-frontend-layers.svg)

**Data rule.** Screens read with `select` or read functions, and write only through RPCs. On any live message, reconnect or return to the foreground, they refetch what they show.

**Offline.** v1 shows cached data read-only with an offline banner. Booking and queue actions wait for the connection, because tokens must come from the server. Sign-out clears the session and cached data, since reception phones are shared.

**Languages.** `src/lib/script.ts` picks the font from the string, so typed names render on any screen. `formatToken` shows Devanagari digits in Hindi and Marathi; dates, times, Patient IDs and phone numbers stay Latin (`format-date.ts` forces Latin digits, which Marathi doesn't default to). Devanagari styles are one step larger, never below 14px, with at least 1.5× line height, because Noto Sans Devanagari's glyphs reach 1.9em.

**Start-up.** The native splash (logo tile on cream) hands over to `AppSplash`, the animated 01b splash, which draws the identical first frame. Routes mount underneath as soon as the session is read. The splash leaves after the two-beat intro (~2.7s) once `useAppReady()` is true: the session is read and, when signed in, the member lookup has settled. Then it fades out in 200ms. With no session the first route is `/sign-in`; signed in with no hospital, it is `/register/hospital`; with several usable hospitals and none chosen, it is `/choose-hospital`, where the first is selected and Continue saves the choice until sign-out. On iOS the native image is padded so the logo sits 128pt above centre in both frames; Android 12+ centres it, so the logo glides up. On web the splash waits for hydration, and its loader trace doesn't animate (that crashed Safari).

**Remember this device.** Sign In's checkbox is ticked by default. Unticked, `session-storage.ts` keeps the Supabase session in memory only, so it ends when the app closes, and a saved marker (`clinicconsole-forget-device`) makes the next start clear the query cache and chosen hospital before routing.

**Pickers.** Dates and times use gluestack's DateTimePicker over `@react-native-community/datetimepicker`, styled as our fields; on iOS the native spinner sits in our bottom sheet with a Done button. Times are 24-hour with 5-minute steps.

**Design system.** Setu Light, from `design/merchant-mobile` (plan 06a). Consequential actions confirm with one `ConfirmSheet` (plan 19): a question naming the result, what changes, an optional warning, then the action and a way out; Call Next is the first user. Tokens for colour, radii, shadows and `.type-*` text styles live only in `global.css`, light only for now (Uniwind's required dark block repeats the light values), with one palette for all hospitals. English uses bundled Plus Jakarta Sans and Hindi and Marathi bundled Noto Sans Devanagari, one font file per weight. One peach primary per screen; selection is a `strong` border; status colours mean status only. The shared components (token stub, queue row, session card, headers, tab bar, dock) are built and shown in the dev gallery. Icons are SVG: Lucide imported one file per icon through `src/components/icons.ts`, plus four Tabler patient figures, so the bundle carries only the icons in use.

### Planned routes

| Route group | Screens |
| --- | --- |
| `sign-in`, `register/`, `join/` (built), `(auth)/` | Welcome, sign-in, forgot password, register (owner, hospital, team, done), join (code, accept) |
| `invite/[token]` | Deep-link target for a join link; waits for a web domain (launch readiness) |
| `(app)/(tabs)/` | Schedule and Staff → doctor each have a `board/` route set (board, end, walk-in, new, booking/[appointment] with reschedule, cancel, priority, checkout; plan 21; `slip` removed in plan 22); Queue (built: a stack, 08 plus `end`; plan 19); Today (built: a stack, 06 plus `session/[session]` with `end`, `walk-in`, `new`, and `booking/[appointment]` with `reschedule` and `cancel`; plan 18), bookings (built: a stack, 28 plus `new`, `[appointment]`, `[appointment]/reschedule` and `[appointment]/cancel`); patients (built: a stack, 11 plus `new`, `[patient]`, `[patient]/edit`, `book` and `booking/[appointment]` with `reschedule` and `cancel`); staff (built: a stack inside the tab, so Add Staff, Staff Member and `staff/doctor/[doctor]/` with `edit`, `session/[part]` and `day` keep the tab bar); schedule (built: a stack, 29 plus the doctor's own `weekly`, `edit`, `session/[part]`, `day`) |
| `(app)/account`, `settings/hospital` | Account and hospital settings |
| `contact`, `(app)/account/contact` | Contact us (02f, plan 32): before sign-in and from Account |
| `(display)/[hospital]` | Public display, full screen and read-only |

### Tabs by role

| Role | Tab 1 | Tab 2 | Tab 3 | Tab 4 |
| --- | --- | --- | --- | --- |
| Staff | Today | Bookings | Patients | |
| Doctor | Today | Schedule | Patients | |
| Owner, admin | Today | Bookings | Staff | Patients |
| Display | Public display only | | | |

Anyone with an active doctor record (owners and admins too) gets a Mine chip on Today; doctors open on it (plan 29). People choose one hospital at sign-in and must sign out to change it.

## Backend architecture

Postgres is the application server: 48 functions in `public` are the whole API, and the app cannot write to any table directly.

| Schema | Exposed to the app | Holds |
| --- | --- | --- |
| `public` | Yes | 12 tables, readable through row rules, and the 48 functions |
| `private` | No | Permission checks, locks, queue logic, rate limits, job functions |
| `auth`, `storage`, `realtime` | Managed by Supabase | Users, files, channel access rules |

### Public functions

| Area | Count | Functions |
| --- | --- | --- |
| Onboarding and invites | 8 | `create_hospital`, `invite_create`, `invite_set_role`, `invite_revoke` (also retires an unlinked doctor row), `invite_renew` (also clears the wrong-code count), `invite_check`, `invite_preview`, `invite_accept` |
| Staff | 9 | `member_set_role`, `member_deactivate`, `member_make_owner` (nobody changes their own record), `member_update_self`, `member_touch`, `set_i_am_doctor`, `staff_members` (read, owners and admins: active members with their sign-in email), `my_memberships` (read, with the member's name; no `require_role`, since it only returns the caller's own memberships), `my_rejoin_invites` (read, no `require_role`: pending invites for the caller's sign-in email only at hospitals where the caller has a deactivated membership, never the code. Sign-up gives a session without confirming the email, so that membership condition is what stops anyone learning who invited an address they don't own; plan 09b) |
| Hospital | 4 | `hospital_update` (plan 26: also `hfr_id`, `cea_reg_no`), `submit_verification`, `hospital_request_close` and `hospital_withdraw_close` (owners; plan 26 replaced the direct `hospital_close`; developers close with `private.dev_close_hospital`) |
| Doctors | 2 | `doctor_update` (name, specialty, qualification, registration no., chamber, late-arrival gap; a name change renames the linked staff record too), `doctor_cancel_future` |
| Schedule | 6 | `block_save` (a fixed part: `morning`, `afternoon` or `evening`; `invalid_part`, `part_exists`), `block_archive`, `session_change_day` (live or paused too: end and limit only, start fixed), `session_cancel_day` (optionally moves the booked patients to another session), `session_restore_day` (a cancelled session not yet over; `invalid_date`, `session_overlap`), `session_add_day` (a one-date session for a part with none that day; `session_exists`, `session_overlap`, `invalid_date`) |
| Patients | 4 | `patient_create`, `patient_update`, `patient_archive`, `patient_unarchive` |
| Booking | 3 | `book_appointment`, `reschedule_appointment` (booked, checked in or not here; plan 22), `cancel_appointment` |
| Front desk | 4 | `check_in`, `undo_check_in`, `mark_priority`, `return_to_queue` |
| Doctor's room | 7 | `session_start`, `session_pause` (sets `paused_at`), `session_resume`, `call_next` (`p_finish_current` marks the patient with the doctor done first, in the same transaction; plan 18), `mark_done`, `mark_not_here`, `session_end`. Plan 25: `session_pause` and `session_end` refuse `consultation_active` while a patient is with the doctor (End no longer marks them done); `session_start` and Call Next's auto-start refuse `doctor_busy` while the doctor's other session that day is live or paused (`private.require_doctor_free`, an advisory lock per doctor and day). The session's own doctor, staff, owners and admins may call them; other doctors can't (`private.queue_roles`, plan 18) |
| Notes | 1 | `note_save` |
| Read helpers | 5 | `find_patients`, `search_patients` (name, phone start, Patient ID start; plan 17), `session_queue`, `today_summary`, `display_board` |

Write functions follow the same order: check the role, count the rate limit, lock, re-check under the lock, change the row, log the event. Functions that edit only the caller's own record take no lock; `member_touch` is rate-limited through `private.hit` like the rest. Errors return codes such as `session_full`, and the app translates them.

Four invite and onboarding functions do not start with `private.require_role`. `create_hospital` only needs a signed-in user, and `invite_accept` matches the invite to the caller's email. Two are open to `anon`: `invite_preview` needs the 32-byte link token (unused until the link route at launch readiness), and `invite_check` (plan 09) answers only when the email, Hospital ID and 8-character code all match a pending invite at an active hospital. Every failure is the same `invite_invalid`, so it never reveals whether an email was invited; wrong codes are counted per hospital + email in `private.rate_limits` (signed-out callers have no user id), and after 10 in an hour that pair fails until the hour passes or New Code clears it.

### Scheduled jobs

All three use `pg_cron` and run hourly. The first two act on each hospital at its own local time.

| Job | Runs at | What it does |
| --- | --- | --- |
| `generate-sessions` | :05 | In the hour after local midnight, creates sessions across the booking window |
| `close-stale-sessions` | :55 | In the last hour of the local day, ends open sessions and closes their appointments; also closes any left from an earlier day |
| `rate-limit-cleanup` | :20 | Removes expired counters, the only rows the system deletes |

### Rate limits

| Action | Limit per user |
| --- | --- |
| `book_appointment` | 60 a minute |
| `patient_create` | 30 a minute |
| Check-in and queue actions | 120 a minute |
| `invite_create` | 50 a day |
| `create_hospital` | 3 a day, and at most 3 unverified hospitals |
| Wrong invite codes | 10 an hour (signed in: per user; signed-out check: per hospital + email) |

## Data model

Every row belongs to one hospital, and the appointment is the anchor that later modules attach to. `specialties` is the only shared table, and its reference list holds no hospital data.

![Data model: everything hangs off a hospital, and the appointment ties it together](diagrams/05-data-model.svg)

| Table | Purpose | Rules worth knowing |
| --- | --- | --- |
| `hospitals` | The workspace and its settings | Status `active`, `suspended` or `closed`; own time zone, default Asia/Kolkata; unique display `code` |
| `hospital_members` | One staff record per person per hospital | Role per hospital; a trigger keeps at least one active owner |
| `doctors` | A bookable doctor | Can exist before the person joins; `member_id` stays null until then; optional `chamber` (40 characters) and `consultation_fee` (whole rupees, 0–100000; shown on bookings, no payment recorded) |
| `invites` | Join link and 8-character code | 7-day expiry; one pending invite per email per hospital |
| `schedule_blocks` | A doctor's weekly pattern | One active block per part per doctor; `name` holds the part code (`morning`, `afternoon`, `evening`); generates dated sessions |
| `sessions` | One doctor, one date, one block | Holds `next_token`; optional token limit; `paused_at` while paused (plan 18) |
| `patients` | A person at one hospital | One name per phone number; 8-character Patient ID, no I, L, O or U |
| `appointments` | A token in a session (priority reasons: emergency, elderly, pregnancy, other; plan 20) | One active booking per patient per session; one `in_consultation` per session; a 6-character `booking_code`, unique per hospital (plan 16) |
| `appointment_events` | Every status change | Add-only; who, when, from, to, why |
| `payments` | Money received for a booking's fee (plan 31) | Append-only; cash only for now (`method`, `status` and `reference` ready for UPI); at most one `recorded` payment per booking; undo sets `voided` with who, when and a reason; written only by `record_payment` and `void_payment` |
| `consultation_notes` | The doctor's note for a visit | Staff can read, only that doctor can write, owners and admins cannot read |
| `audit_log` | Edits to patients, staff, doctors, hospital settings, schedules and notes | Trigger-written; rows for notes are hidden from owners and admins |
| `specialties` | Reference list of codes | Changed by migration only |
| `private.rate_limits` | Per-user counters | Not reachable from the app |

**Conventions.** Keys are `uuid`, and audit tables use `bigint`. Moments are `timestamptz`, while session schedules are `date` plus `time` read in the hospital's time zone. Text columns have length limits. Foreign keys are `on delete restrict`, and `delete` is never granted to `authenticated`.

**Cross-script duplicates.** `patients.name_phonetic` lets रमेश पाटील match Ramesh Patil on the same phone number. An exact `name_key` match reuses the patient. A close match returns `possible_duplicates` (with each match's last visit: the latest completed visit up to the hospital's today, the same rule as Patients 11b; plan 15), and staff decide. Nothing merges automatically.

## Domain behaviour

Appointments and sessions are state machines that only server functions can move, and the queue is calculated from them. There is no queue table, so the queue cannot drift out of step with the appointments.

### Appointment states

![Appointment states: only server functions move an appointment](diagrams/06-appointment-states.svg)

Two status lists live in `apps/merchant/src/lib/booking-rules` and `npm run status:check` fails when they differ from their SQL twins (plan 34). A booking is **active** when `booked`, `checked_in`, `in_consultation` or `skipped` (`ACTIVE`; `private.is_active_status` and the one-active-booking index: one per patient per session). It **holds a place** when active or `completed` (`HOLDING`; `private.require_bookable`, `get_doctor_openings`): those count toward the token limit, so a cancellation frees a place and a finished visit doesn't. Token numbers are never reused, so a session limited to 30 can still show token 31. Cancelling a whole day (`session_cancel_day`) moves booked, checked-in and not-here bookings to `cancelled`, or to `rescheduled` when a target session of the same doctor (any day) is given; End Session moves waiting patients only to the same doctor's session that day (plan 34).

### Session states

![Session states: a session ends by hand or through the end-of-day job](diagrams/07-session-states.svg)

A `live` or `paused` session can be cancelled only when no patient is with the doctor. A schedule change revives only sessions it cancelled automatically; when a deleted part is added back, its automatically cancelled, untouched dates are revived and moved to the new block (plan 10). Any cancelled session not yet over can be restored by hand in Change a Day (`session_restore_day`): it reopens empty as a one-date change, and the patients it had stay where they were moved or cancelled. A one-date session can be added for a part with none that day (`session_add_day`, no block). A doctor has at most one session per part per date, and an added or restored session can't overlap another open one; the generator skips a date that already has the block's part (plan 12). A session can be changed until its end time and never after (`private.session_passed`, `invalid_date`): a scheduled session whose end has passed can't be changed or cancelled, and a live or paused one can move only its end (still ahead) and its limit (plan 13).

### Queue order

The order everywhere is `priority_at is null, priority_at, queue_key`; Today and the Session Board work out the same order on the phone from their select (`byCallOrder` in `use-today.ts`). Priority patients come first in the order they were marked, then everyone else by key.

| Case | Place in the queue |
| --- | --- |
| On time | `queue_key` = token |
| Late (a higher token was already called) | After the next X waiting; X is the doctor's gap, else the hospital default of 2 |
| Returned after Not here | Placed like a late arrival |
| Moved from an ended session | `queue_key` = −1,000,000 + original token, so ahead of all but priority patients |
| Priority (reason required) | `priority_at` = now; goes next |

Late keys sit halfway between two neighbours, using `numeric`, so nobody else's key ever changes.

![Queue order worked example: token 3 arrives late, then token 7 is marked priority](diagrams/08-queue-order.svg)

## Sequence diagrams

These five sequences cover the paths where order matters most. The database steps are built and tested. The app side is the planned client behaviour.

### Owner registration

![Owner registration sequence](diagrams/09-owner-registration.svg)

Sign-up and hospital creation are separate calls on purpose. A single function would need the service key in an Edge Function and would duplicate Supabase Auth. If the owner stops after sign-up, the next sign-in resumes at Hospital details. The app keeps one `client_request_id` per registration in saved storage until the summary, so a retry returns the same hospital. `create_hospital` also takes the optional address, state and PIN, and gives each hospital a short ID (`hospitals.code`, e.g. `PUN-SD-4221`: city, name initials, four digits) that is shown, never used for access. Invites added on the team step are saved as pending; nothing is emailed until custom SMTP (launch readiness); they are shared from Staff → Pending (plan 09).

### Staff invite and join

![Staff invite and join sequence](diagrams/10-staff-invite.svg)

The invitee types their email, the Hospital ID and the code on Join (05a); `invite_check` confirms them while signed out and says whether the email already has an account. A new person sets a password (05b) and an existing one signs in (05b2); then `invite_accept` runs signed in, and the email must match the invite. The hospital comes from the invite, so there is no picker. Both functions return `ok: false` instead of raising, because a raised error would roll back the wrong-attempt counter. Until launch readiness the admin taps Copy on the pending invite (25b), which copies a short message with the Hospital ID and code, and pastes it wherever they like; the app opens no share sheet, and there is no link or email.

### Booking race

![Booking race sequence](diagrams/11-booking-race.svg)

The session row lock serializes all bookings for one session. A retry with the same `client_request_id` returns the first booking, before or after the lock.

### Queue loop with live updates

![Queue loop sequence](diagrams/12-queue-loop.svg)

Session screens refetch `session_queue`, Today refetches `today_summary`, and the waiting-room screen refetches `display_board`.

Messages carry only `id`, `session_id`, `status` and `token`. Each one tells a screen to refetch, so names never travel over a channel and a missed message cannot leave a screen wrong for long.

### Ending a session

![Session end sequence](diagrams/13-session-end.svg)

The hourly job closes any session left open, with `session not ended` as the reason. Each stale session runs in its own subtransaction, so one failure cannot stop the rest.

## Security and privacy

The database refuses everything by default: new tables and functions are unreachable until a migration grants them, and the app holds only a publishable key.

![Read and write paths through the security layers](diagrams/14-security-paths.svg)

### Who can do what

| Action | Owner | Admin | Doctor | Staff | Display |
| --- | --- | --- | --- | --- | --- |
| Hospital profile and verification | Yes | Yes | No | No | No |
| Invite or remove staff, change roles | Yes | Yes | No | No | No |
| Edit schedules, cancel a day | Any doctor | Any doctor | Own | No | No |
| Register patients, book, reschedule, cancel | Yes | Yes | Yes | Yes | No |
| Check in, mark priority | Yes | Yes | Yes | Yes | No |
| Call next, Not here | Own queue if also a doctor | Own queue if also a doctor | Own queue | Assist | No |
| Mark visit done | Own queue if also a doctor | Own queue if also a doctor | Own queue | Yes | No |
| Read consultation notes | Only if also a doctor | Only if also a doctor | Yes | Yes | No |
| Write consultation notes | Own patients if also a doctor | Own patients if also a doctor | Own patients | No | No |
| Cancel all of a doctor's future bookings | Any doctor | Any doctor | Own | No | No |
| Transfer ownership, close hospital | Yes | No | No | No | No |
| See today's tokens and status | Yes | Yes | Yes | Yes | Yes |

### Tenant and hospital rules

- **Membership.** One login can belong to several hospitals, and each has its own staff record. Row rules use the active memberships behind `private.my_hospital_ids()`.
- **Removal.** Deactivating someone takes effect on their next request, and they can no longer read even their own staff record (see Risks).
- **Suspended hospitals.** They stay readable, but every change is refused with `hospital_suspended`.
- **Closed hospitals.** They are hidden from all members, and the data stays.

### Live channels

| Topic | Used by | Who may join |
| --- | --- | --- |
| `h:<hospital>:session:<session>` | Session board | Active non-display members |
| `h:<hospital>:today` | Today, Bookings, Public display | Active members, including `display` |

A row rule on `realtime.messages` checks the hospital in the topic. There is no `insert` rule, so apps cannot send fake updates.

### Privacy

- Live messages and the display carry tokens and status, never patient names.
- Errors and logs hold no patient data.
- `audit_log` and `appointment_events` are kept for at least a year.
- Clinical warnings always keep a word and an icon, never colour alone.

## Concurrency and reliability

Several phones act on one session at once, so every change locks first, checks second, and treats a unique index as the final guard.

1. **Lock before checking.** Any check the change depends on runs after `select … for update`.
2. **Fixed lock order.** Hospital, then session, then patient, then appointment. Two sessions lock in ascending id order, so A to B and B to A cannot deadlock.
3. **Conditional updates.** Every single-appointment action is `where status = <expected>`. Zero rows returns `status_changed`, and the app shows "Already updated". Bulk moves (ending, cancelling or regenerating a session) instead re-read their rows under the session lock, which every status change must hold.
4. **Unique indexes.** They guard tokens, one active booking, one patient with the doctor, one identity per phone, and request ids.
5. **Short transactions.** There are no network calls inside them. Statements stop at 5 s and locks at 2 s, so a stuck lock returns `busy`.
6. **Server time only.** The hospital's time zone decides today, late and ended. The phone's clock is never trusted.
7. **Broadcasts in the transaction.** A rolled-back change never sends a message.

| Failure | What happens |
| --- | --- |
| Double tap or retry on booking | Same `client_request_id` returns the first booking |
| Two people press Done | One succeeds, the other gets `status_changed` |
| Last token taken by another phone | `session_full`; New Booking reloads the sessions, and a full card names the next open part. A session is full when booked, checked-in, with-doctor, not-here and Done bookings reach its limit (plan 16) |
| Live message missed | Screens refetch on reconnect and on return to the foreground |
| Lock held too long | `busy`, and the user tries again |
| Connection lost | Cached data stays read-only; queue actions wait |
| Session never ended | `close-stale-sessions` closes it at local end of day |

## Key design decisions

Each decision below is recorded in `AGENTS.md` or plan 04 and is still in force.

| Decision | Why | Cost accepted |
| --- | --- | --- |
| Supabase is the only backend | One team, one place for rules and auth | Tied to Supabase; logic is in SQL |
| All writes through RPCs | Rules hold for every app, including the patient app | More SQL to write and test |
| Queue derived from appointments | It cannot drift out of step | Each read calculates the order |
| Realtime Broadcast from triggers | Supabase recommends it for scale and security | Screens must refetch after every message |
| Messages carry ids only | No patient data on the wire | Extra read per update |
| Session token, not exact time | One numbered queue per session is simpler for v1 | Exact slots come later |
| No hard deletes | History and audit stay intact | Permanent erasure needs a platform-admin job |
| One login, many hospitals, nothing shared | Visiting doctors, privacy by default | Same patient is two records across hospitals |
| Sign out to change hospital | Staff always know where they are | Slower for people at several hospitals |
| Versioned migrations | The declarative engine is still experimental | Migrations must be written by hand |
| Cloud-first development | The Mac has no container runtime | Tests need the dev project; `db reset` wipes shared data |

## Risks, gaps and roadmap

The largest risk is integration: the backend has never served a real screen, so wiring the app is the first true test of the API. The hard legal date is 13 May 2027, when core DPDP obligations apply.

### Risks and gaps

| Item | Impact | Action |
| --- | --- | --- |
| No consent record for patients | Required before the DPDP date; lawyer to confirm | Plan 11: record who, when and language at registration; guardian consent for under-18s |
| Built-in email sender | 2 emails an hour; reset-by-code blocked | Add custom SMTP before real users |
| No email verification in v1 | Someone can register another person's email first; they still need the private code to join | Verification in v1.5 |
| Removed staff on live channels | Up to 1 hour of ids and tokens until the login token refreshes | Accepted for v1; instant sign-out in v1.5 |
| Owner mistypes email | Cannot reset password without support | Accepted until v1.5 |
| Signed-out invite check has no per-IP limit | Someone can call `invite_check` for many emails; each pair still needs the right Hospital ID and one of ~1 trillion codes, and locks after 10 tries | Supabase API limits apply; add a per-IP limit if abuse appears |
| Single dev project | No staging; `db reset` wipes shared data | Create production from the same migrations |
| Checks not yet run | `db reset --linked`, Storage API upload, the 200-row cap with over 200 rows | Run before production |

### Where plans and code differ

Plans are history and stay as written, so differences are recorded here. Checked against plans 01 to 04a and the migrations on 2026-10-31.

| Plan | Plan says | Code does | Result |
| --- | --- | --- | --- |
| 03 lifecycle | `skipped` becomes `no_show` at session end | `skipped` counts as waiting, so it becomes `not_seen` or is moved | Code is right |
| 03 F1a, line 16 | Invites are emailed, and that email proves the invitee | `invite_create` returns a code and link to share; no email is sent in v1 | Code is right (plan 04 changed it) |
| 03 F2 | The invite form adds specialty and registration number | `invite_create` takes name, email and role; the rest is filled in later | Code is right (minimum flow) |
| 04 security | An invite code works only when signed in | `invite_check` confirms email + Hospital ID + code signed out (design 05a); accepting is still signed in | Changed in plan 09 (user, 9 Nov 2026) |
| 03 F4, screens 20–21 | Blocks are added with + Add; the name comes from the time and is editable; screen 21 has an optional name | Fixed parts: Morning, Afternoon, Evening, one block each, no name field and no Add (user, 10 Nov); custom parts are a feature idea | Plan 10 |
| 03 sign-in states | Removed from every hospital → no screen of its own; Sign In shows the message | Two screens: 02c Access removed, and 02d Rejoin Hospital when that hospital invited them again (user, 10 Nov) | Plan 09b |
| 03 F2 | Join by link, store page if not installed | Code + Hospital ID copied from the pending invite; the link route waits for a web domain | Plan 18 |
| 03 F3 | Six-digit password reset code | Blocked until custom SMTP | Listed above |
| 02 | MRN; `useCSSVariable` for token colours | Patient ID; `useTokenColors` | Code is right (later decisions) |
| 04 row rules | You can read your own staff records in every hospital | Only members of active or suspended hospitals read staff records; tests require a deactivated member to see none | Resolved: `my_memberships()` returns your own records (plan 06) |
| Design doc (before plan 06) | Query cache saved on the phone | Only non-patient queries marked `meta: { persist: true }` are saved; patient details stay in memory | Code is right (privacy) |
| 04 functions | `doctor_cancel_future` is for owners and admins | That doctor can also run it | Code kept; matches `session_cancel_day` |
| 04 concurrency | Every transition is `where status = <expected>` | Bulk moves rely on the session lock instead | Code is safe; rule corrected above |
| 04 jobs | `generate-sessions` creates the last day of the window | It fills the whole window, skipping dates that exist | Code is right |
| 04 worked example | Token 3 is late with only tokens 1 and 2 called | A higher token must be called first, so this document calls token 4 | Code is right |

### Roadmap

![Roadmap, order of work, not to scale](diagrams/15-roadmap.svg)

The appointment is the encounter that later modules attach to, so v1 should not need to change when they arrive.
