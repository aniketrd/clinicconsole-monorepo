# 05 · Merchant v1 build roadmap

Status: approved
Scope: product (merchant app, with backend changes in plans 06 and 11)

## Context

The groundwork is done: design system, database, architecture (`docs/architecture.md`) and app flow (plan 03). The app itself is still one gallery route with no connection to the backend. This roadmap breaks the 27 merchant v1 screens into features, in build order, ending with a launch-ready app.

Scope is merchant v1 only. v1.5 and the patient app stay in `docs/feature-ideas.md`.

## Decisions

- **Screen design happens per feature, before its plan.** Each feature renders its screens into `design/merchant/` with options to compare. You pick, then the plan is written.
- **Own staff records:** add `my_memberships()`, returning only the caller's hospital, role and status. Row rules and tests stay unchanged. This closes the open risk in `docs/architecture.md`.
- **`member_touch`** gets its rate limit in the same migration.
- **Patient consent is built with patient registration**, not retrofitted at launch. It needs a schema change, and the wording needs your lawyer's review.
- **The core architecture stays as designed.** All writes go through existing RPCs, and live updates trigger a refetch. Any departure needs a true blocker and your approval.

## How every feature runs

1. Render its screens with options; you choose.
2. Write `feature_prompts/<type>/merchant/NN-name.md` from `TEMPLATE.md`; you approve.
3. Build step by step.
4. Compare the screens with the approved designs in the iOS simulator, in light, dark, Hindi and Marathi.
5. Run lint, typecheck and the plan's Verification.
6. Update `docs/architecture.md`, `AGENTS.md` and the plan's `## Result`.

Every screen handles loading, empty and error states. Every error code from the database has English, Hindi and Marathi text.

## Features in build order

Numbers continue from plan 04a. This roadmap is plan 05.

| Plan | Feature | Screens (`design/merchant-mobile` IDs) | Depends on |
| --- | --- | --- | --- |
| 06 | App foundations | None (shell only) | Nothing |
| 06a | Setu Light design system | None (system, components, shell) | 06 |
| 06b | Splash screen | 01b Splash (breathing watermark) | 06a |
| 07 | Sign-in and app start | 02 Sign In, 02b Choose Hospital, 03a/03b Reset Password | 06b |
| 08 | Hospital registration | 04a, 04a2, 04b, 04c, 04d Register Hospital | 07 |
| 09 | Staff and invites | 05a/05b Join, 23 Staff, 24 Add Staff, 25/25b Staff Member | 08 |
| 10 | Doctors and schedules | 20 Doctor profile, 21 Session, 22 Change a Day, 29 Schedule | 09 |
| 11 | Patients | 11 Patients, 19/19b/19c Patient | 07 |
| 12 | Booking | 12 New Booking, 13 Booked, 28 Bookings | 10, 11 |
| 13 | Today and session board | 06 Today, 07 Session Board | 12 |
| 14 | Doctor's queue | 08 My Queue, 18 End Session | 13 |
| 15 | Appointment management | 10 Booking, 15 Cancel Booking, 16 Mark Priority, 17 Checkout | 13 |
| 16 | Public display | 09 Public Display | 13 |
| 17 | Account and hospital settings | 26 Account, 27 Hospital Settings | 08 |
| 18 | Launch readiness | None | All |

Screen IDs changed with the approved design (6 Nov 2026, 39 screens); the "What each feature covers" notes below still use the plan 03 names.

Plan files moved past this table's numbers (11–17 went to schedules, patients, booking and search). Item 13, Today and session board, was built as plan 18 (`frontend/merchant/18-today-and-session-board.md`). Older plans that say "plan 18" mean item 18 here, launch readiness.

## Milestones

- **M1, a clinic can set up:** plans 06 to 10. An owner registers, invites staff and sets schedules.
- **M2, the core loop works:** plans 11 to 14. Staff book and check in, and the doctor sees patients with every phone updating live.
- **M3, v1 complete:** plans 15 to 17. All 27 screens are built.
- **M4, ready for real users:** plan 18.

## What each feature covers

### 06 · App foundations

- Migration: `my_memberships()` and the `member_touch` rate limit, plus tests. Regenerate `@clinicconsole/db-types` and add it to the app.
- Install, with your approval in the plan: Supabase client, TanStack Query, Zustand, react-i18next, react-hook-form, zod, FlashList, secure session storage and network status.
- `src/lib/supabase.ts`, the query client, and an RPC wrapper that turns error codes into translated messages.
- A live-updates hook: private channels, refetch on message, on reconnect and on return to the foreground.
- Hospital context store, role-based tab shell, offline banner, shared system states.
- A test that fails if any enum, specialty or error code lacks a translation.
- Remove the gallery as the home route, keeping it reachable in development only.

### 07 · Sign-in and app start

- Auth gate following flow F3: no session, no hospital, one hospital, several hospitals, removed, suspended.
- Choose hospital step, language switch, sign-out that clears cached data.
- Forgot password works with Supabase's default email until custom SMTP arrives (plan 18).

### 08 · Hospital registration

- Three steps: owner account, hospital details, invite team (optional).
- Resume at the unfinished step, with `client_request_id` on `create_hospital`.
- Today setup checklist hook.

### 09 · Staff and invites

- Staff list (Active, Pending), Add person, Staff member, roles, last-owner rule.
- Share link and code from the share sheet.
- Join by deep link or code; the `invite/[token]` route.

### 10 · Doctors and schedules

- Doctor profile, weekly blocks, change or cancel one day, reschedule or cancel all bookings on a day.
- "I'm also a doctor here" switch.

### 11 · Patients

- The one search pattern: phone, then tap a name, or Patient ID. Built as a shared component for plans 12 and 13.
- New, View and Edit patient, duplicate prompts ("Is this …?"), archive, Devanagari digit input.
- Consent capture: a migration, RPC change and tests.

### 12 · Booking

- One-screen flow: patient, doctor, date, session cards with capacity.
- Confirm and Booked screens using `formatToken`, slip sharing, Check in now.
- `client_request_id` on every booking. Errors handled: `session_full`, `duplicate_booking`, network retry.

### 13 · Today and session board

- Today with live session cards, for staff and owners.
- Session board tabs, check-in, walk-in, mark done, search, late and priority chips.
- Bookings tab using the same board with date and doctor pickers. First full use of live updates.

### 14 · Doctor's queue

- My queue: Start, Call next, Now seeing card, Notes, Done, Not here, Pause, End.
- End session screen. Nurse assist mode.

### 15 · Appointment management

- Detail with status timeline from `appointment_events`, and actions by status.
- Cancel, reschedule, mark priority, follow-up.

### 16 · Public display

- Landscape, large type, `display_board`, the `today` channel only. Tokens only, no names.
- Display login opens straight into it. Staff preview from Account.

### 17 · Account and hospital settings

- Account, language, "I'm also a doctor here".
- Hospital settings: details, logo, booking window, late-arrival default, languages, verification upload. First real test of the Storage API.
- Close hospital.

### 18 · Launch readiness

- Custom SMTP and password reset by code.
- Production project on Pro with backups, MFA, spend cap and the same migrations.
- Run the outstanding checks: `db reset`, 200-row cap, Android.
- DPDP: data requests, breach runbook, retention policy, lawyer review.
- Native Hindi and Marathi language review.
- EAS builds, `.easignore`, store listings, TestFlight and internal testing.

## Files

Each feature adds its own plan, numbered as in the table above.

Reuse, don't rebuild:

- UI in `apps/merchant/src/components/ui` (21 components including chip, icon-tile, segmented, stepper)
- `src/lib/script.ts`, `src/lib/format-token.ts`, `src/hooks/use-token-colors.ts`
- Tokens in `apps/merchant/global.css`
- The 44 RPCs and `@clinicconsole/db-types`

Composites from the design sheet (action hero, token timeline, queue row, listing card) are built when their first screen needs them.

## Who does what

- You: approve designs and plans, install packages in your terminal if needed, run `supabase db push`, `scripts/db-test.sh` and `node scripts/realtime-check.mjs`, and provide legal, SMTP and store accounts.
- Claude: designs, plans, code, migrations, tests and document updates.

## Verification

Each feature runs its own checks. At M2 and M3, run plan 03's walkthrough on real devices: a 2-doctor clinic, reception books 3 patients, one cancels, one arrives late, the doctor runs the session, and one follow-up is booked. Every phone and the waiting-room display must update live.

Final v1 check: every plan 03 flow (F1 to F11) and all 27 screens work in English, Hindi and Marathi, in light and dark, on iOS and Android. A member of another hospital sees nothing.
