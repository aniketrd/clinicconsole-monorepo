# 10 · Doctors and schedules

Status: approved
Scope: frontend (merchant) + backend

## Goal

An owner or admin opens a doctor from Staff, edits their details (name, specialty, qualification, registration no., chamber), sets the late-arrival gap, and sets up the doctor's Morning, Afternoon and Evening sessions with days, times and a token limit. They can change or cancel one day's sessions and move or cancel the patients booked on it. A doctor sees the same on their own Schedule tab (29). Sessions are generated from the weekly schedule, so the doctor becomes bookable (plan 12).

## Decisions

- **Screens** (approved 10 Nov 2026, in `design/merchant-mobile/01 Screens/`):
  - **25c Staff Member (doctor):** a "Doctor" section between the person card and Role with one row: stethoscope tile, "Profile and schedule", caption "{specialty} · Chamber {n} · {k} weekly sessions" (parts present only), chevron → 20. Shown when the member has a doctor record.
  - **20 Doctor:** profile card (role tile, name, "{specialty} · {qualification}", Active badge, Chamber badge when set, "Reg. no. …" when set) with a round pencil button (top right) → 20b; "Late arrivals" card with the Stepper (0–20, `doctor_update late_arrival_gap`, saved by the screen's Save); "Weekly schedule" with exactly three cards, Morning, Afternoon, Evening (SessionTile), each showing times, token limit and the seven weekday dots, or "Not set · Tap to add days and times"; tap → 21. No Add Session (user, 10 Nov: fixed parts for now). "Changes to one day" lists upcoming one-day changes (date tile, "{part} cancelled" or "{part} new time", note, counts) and a tonal **Change a Day** → 22. Save at the end of the content.
  - **20b Edit Doctor:** Name (editable), Email (read-only, lock, "Email changes come in a later update."), Specialty (a field with ⌄ that opens **20c**), Qualification, Registration no., Chamber; Save / Discard after the content. Choosing Other shows a "Specialty name" field.
  - **20c Specialty sheet:** bottom sheet (white, 24px top corners, grabber, scrim) with a radio OptionCard per specialty (from the `specialties` table, sorted, names translated through `specialties.*`), the current one selected; picking closes it.
  - **21 {Part} Session** ("Morning Session"…): doctor card, Days chips (Mon–Sun, multi-select, "{n} days"), Time (Start, End, "{h} hours" pill) with native time pickers, Token limit card (Switch + Stepper 1–500, "The session shows Full when this is reached."), the butter notice "{n} dates already have bookings · Changes apply to future dates without bookings. Those {n} keep their current times." when any future session of this part has bookings, **Delete Session** (rose) when the part exists, then Save / Discard after the content. No session-name field.
  - **22 Change a Day:** doctor card; Date with DateChipStrip (Today, Tomorrow, then weekday + date, through the booking window) and a calendar button (native date picker, same range); "Sessions" with one card per session that day (part, times, "{booked}/{limit} booked", a status badge for the planned change); the open card shows radio options No change / Cancel Session / Change Time / Change Token Limit (time pickers or Stepper inline); the info line "Only this date changes. The weekly schedule stays the same."; when a cancelled session has bookings: the butter notice "{n} patients are booked in {part} · Choose what happens to them. Each change is logged.", "Booked in {part}" with token rows (token, name, age/sex, phone, a call button that opens the dialer), "Show all {n}", and "Move booked patients": **Reschedule All** (suggested: the next open session of this doctor, same day first, named "{part}, same day" or "{part}, {date}") or **Cancel All** ("Reason: doctor unavailable"); primary **Apply {n} Changes** and Discard after the content.
  - **29 Schedule** (doctor's tab): tab header, "Schedule" with "Chamber {n}", DateChipStrip, the day's sessions (part, status badge Live / Paused / Upcoming / Ended / Cancelled / New Time, times with the old time struck through when changed, "{booked}/{limit} booked", "Changed for today only · …"), "Coming up" one-day changes, "Weekly schedule" summary rows ("Mon – Sat · 09:00 – 13:00"), and tonal **Change a Day** / **Edit Weekly** (→ 20 for themselves).
  - Save / Discard sit at the end of the content on 20, 20b, 21 and 22 (DESIGN.md, 10 Nov); their designs are updated to match while building.
- **Fixed parts** (user, 10 Nov): a doctor has at most one active block per part. A block's `name` stores the code `morning` | `afternoon` | `evening`; the app translates it. Defaults when a part is first set up: Morning 09:00–13:00, Afternoon 14:00–17:00, Evening 17:00–20:00, Mon–Sat, no token limit. Times are free within a part (no overlap rules beyond the database's one-session-per-start-time). Custom parts can come later (feature ideas).
- **Name** edits on 20b update both the doctor record and the linked staff record (`doctor_update` renames the member too), so Staff and schedules agree. Email stays read-only (feature ideas: email changes).
- **Chamber:** new `doctors.chamber` column (optional text, up to 40 characters), set through `doctor_update` (user, 10 Nov).
- **Late-arrival gap:** when the doctor's own is unset, the Stepper starts at the hospital default; saving writes the doctor's value.
- **Time and date pickers:** gluestack's DateTimePicker (`npx gluestack-ui@latest add date-time-picker --path src/components/ui`; alpha, but the code lives in our repo), which wraps `@react-native-community/datetimepicker` 9.2.1 (added with `npx expo install`; in the Expo SDK and Expo Go; user, 11 Nov: gluestack first). We add a `minuteInterval` pass-through (5-minute steps) and a variant matching our Input look. 24-hour display through `format-date`.
- **Booked counts** come from `appointments` embedded counts on `sessions` (statuses booked, checked_in, in_consultation, skipped, completed); "rescheduled" and "cancelled" counts on a cancelled session come from its appointments with those statuses. No new read RPCs.
- **Apply on 22** runs one RPC per changed session in order (`session_cancel_day` with `p_move_to_session` or none, `session_change_day`); each is its own transaction. If one fails, the ones before it stay applied, the failed card shows the error, and the button retries the rest.
- **Who:** owner and admin edit any doctor (Staff tab); a doctor edits their own (Schedule tab). The RPCs already enforce this (`require_doctor_or`).
- **Routes:** Staff stack: `staff/doctor/[doctor]/index.tsx` (20), `…/edit.tsx` (20b), `…/session/[part].tsx` (21), `…/day.tsx` (22). Schedule tab becomes a stack: `schedule/index.tsx` (29), `schedule/weekly.tsx` (20 for themselves), `schedule/edit.tsx`, `schedule/session/[part].tsx`, `schedule/day.tsx`. Screen bodies live in `src/components/doctor/` and both stacks render them.
- **Out of the database's way:** all writes stay RPCs; the app reads `doctors`, `schedule_blocks`, `sessions`, `appointments`, `patients` and `specialties` under their row rules.

## Out of scope

- "I am also a doctor here" on Account (26) waits for plan 17; Register Hospital (04b) already has it.
- Custom session parts beyond Morning, Afternoon, Evening; email changes; choosing a different reschedule target than the suggested one.
- Booking, the queue and Today (plans 12–14).

## Steps

### 1. Backend

Migration `doctor_schedule`:
- `doctors.chamber text check (char_length(chamber) <= 40)`; `doctor_update` accepts `chamber` (trimmed, empty → null) and, when `full_name` changes and `member_id` is set, updates `hospital_members.full_name` too.
- Backfill: active blocks with no or another name get a part code from their start time (before 12:00 morning, before 17:00 afternoon, else evening; on a clash the later one is archived), and their future sessions take the same name.
- `block_save`: `p_name` must be `morning`, `afternoon` or `evening` (`invalid_part`); unique partial index `schedule_blocks (doctor_id, name) where is_active` (`part_exists` on conflict).
- `seed.sql` passes part names.
- Tests in `03_schedule.sql`: chamber saves and clears; name sync to the staff record; part validation and one block per part; backfill. Regenerate `packages/db-types`. Done: `scripts/db-test.sh` passes.

### 2. Dependency and shared pieces

Read `https://docs.expo.dev/versions/v58.0.0/sdk/date-time-picker/`, `npx expo install @react-native-community/datetimepicker`, then `npx gluestack-ui@latest add date-time-picker --path src/components/ui`. Build in `src/components/ui`: a `field` variant and `minuteInterval` on gluestack's DateTimePicker (time fields on 21 and 22, date on 22), `WeekdayDots` (20 cards), `DayChips` (21, multi-select, uses Chip), `SheetSelect` (field + bottom sheet of radio OptionCards, on the existing actionsheet, as LanguageSheet). Hooks in `src/hooks/use-doctor.ts`: doctor, blocks, sessions with counts for a date range, upcoming one-day changes, a session's booked patients, specialties. Gallery entries. Strings `doctor.*`, `schedule.*`, `specialties.*` (en, hi, mr).

### 3. 25c and 20

`[member].tsx` gets the Doctor row (25c). `components/doctor/doctor-screen.tsx` (20) and its routes; late-arrival Save via `doctor_update`. Compare with 25c and 20.

### 4. 20b and 20c

`components/doctor/doctor-edit.tsx`: react-hook-form + zod (name 1–120, qualification/registration ≤200, chamber ≤40, other specialty required when Other); `doctor_update`; SheetSelect for specialty. Compare with 20b and 20c.

### 5. 21 Session

`components/doctor/session-edit.tsx`: defaults per part, days, TimeFields, token limit, booked-dates notice, `block_save` / `block_archive` (confirmation built into the screen, as Revoke on 25b). Compare with 21.

### 6. 22 Change a Day

`components/doctor/change-day.tsx`: date strip and calendar, session cards with options, booked list with call buttons (`Linking.openURL("tel:…")`), reschedule suggestion, Apply as above. Compare with 22.

### 7. 29 Schedule

`schedule/` stack and `components/doctor/schedule-screen.tsx`. Compare with 29.

### 8. Close-out

Designs 20, 21, 22 moved to buttons-after-content; README, index, DESIGN.md (both copies); `docs/architecture.md`; AGENTS.md; feature ideas (custom parts, email changes, pick a reschedule target); TODO.md checks; Result.

## Verification

- `scripts/db-test.sh` passes; typecheck, lint (no new warnings), `i18n:check`.
- Simulator, as the demo owner: Staff → Dr Meera Iyer → Profile and schedule; edit name, specialty (sheet), chamber → 20 and Staff show them; set the gap; open Morning, change days and times, Save → cards update; set up Afternoon from "Not set"; delete it.
- Change a Day on a date with demo bookings: cancel Morning with Reschedule All → the patients move (check in Supabase), the day shows under "Changes to one day"; change Evening's time → "New time".
- As the demo doctor (Schedule tab): 29 shows today's sessions and counts, Coming up and Weekly; Edit Weekly and Change a Day open their screens.
- Hindi and Marathi on 20, 21, 22 and 29; long names; nothing clips.

## AGENTS.md updates

Flow decisions: sessions are fixed parts (Morning, Afternoon, Evening; one active block each, `schedule_blocks.name` holds the code); a doctor's name edit renames their staff record too; the native date/time picker is `@react-native-community/datetimepicker`. Who owns what: date and time pickers.

## Design document updates

Status row for doctors and schedules; the RPC table (`doctor_update` chamber and name sync, `block_save` parts); the data model (`doctors.chamber`, block names); screens 20–22, 25c, 29 in the screen list; the dependency list.

## Result

Built on `plan-10-doctors-schedules` (12 Nov 2026), steps 1–8:

- **Backend:** `doctors.chamber`; blocks are fixed parts (`schedule_blocks.name` in morning, afternoon, evening; one active per part); `block_save` needs a part (`invalid_part`, `part_exists`); `doctor_update` takes the chamber and renames the linked staff record. Fix found while building: adding a deleted part back now revives its automatically cancelled, untouched dates (`20261112020731_revive_part_sessions.sql`). 34 schedule tests; all database tests pass.
- **Screens:** 25c (Profile and schedule row), 20, 20b + 20c, 21, 22 and 29, with the doctor's own copies under `schedule/` (`weekly`, `edit`, `session/[part]`, `day`). Screen bodies in `src/components/doctor/`.
- **Shared pieces:** gluestack DateTimePicker (calendar, menu) in our look with an `icon` trigger; Stepper `field`; Input `locked`; SheetSelect, DayChips, WeekdayDots, RadioList, DaySessionCard, ActionTile, SessionStatusBadge. Sheet backdrops now show the scrim (it was missing on every sheet).
- **Checked:** typecheck, lint (no new warnings), `i18n:check`; simulator screenshots of 25c, 20, 20b, 20c, 21, 22 and 29 against the designs in English and Hindi (22's booked-patient section with sample rows, as the demo data has no bookings).
- **Differences from this plan:** a new part starts Mon–Sat; "Show all" and the booked list read the session's live appointments; Change a Day changes are per date (picking another date starts fresh).

## Remaining

The tap-through checks in root `TODO.md` (Plan 10): saving, applying, the pickers, Delete Session and re-adding a part, Change a Day with real bookings, the doctor's Schedule tab, and Hindi and Marathi wording. Status stays `approved` until they pass.
