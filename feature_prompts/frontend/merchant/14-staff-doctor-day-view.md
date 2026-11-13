# 14 · Staff see a doctor's days the way the doctor does

Status: approved
Scope: frontend (merchant)

## Goal

Owners and admins change a doctor's day the same way the doctor does on the Schedule tab (29):
- a date strip with 7 days of history;
- the day's session cards, which open the session screen (30);
- each card's ⋮ menu, which opens Change a Day (22) with that option chosen;
- greyed Not scheduled cards, which add a session.

Today, staff on the Doctor screen (20) skip all of that: **Change a Day** drops them straight into 22.

## Decisions

- **One shared day view** (user, 13 Nov 2026).
  - The day part of 29 (date strip, Today/Yesterday title, session cards with the ⋮ menu, Not scheduled cards, empty and loading states) moves into a `DoctorDays` component. It takes the doctor and a `base` path.
  - 29 (doctor, base `/schedule`) and the new staff screen (base `/staff/doctor/<id>`) both use it, so the two can't drift apart.
- **The staff screen (20d)**, route `/staff/doctor/[doctor]/schedule`:
  - an inner header titled "Schedule" (hospital name above, back);
  - the doctor card from 22 (role tile, name, specialty · chamber);
  - then `DoctorDays`.
  - It has no weekly schedule section, because 20 already shows the weekly parts.
- **20's "Change a Day" button becomes "Schedule"** (same tonal dock button, CalendarClock icon) and opens 20d. The weekly parts on 20 stay.
- **Staff routes match the doctor's:**
  - `/staff/doctor/[doctor]/view/[session]` is the session screen (30) for staff, and its "Change this session" row opens the staff 22.
  - The staff 22 route accepts `option` (time, limit, cancel, restore), like `/schedule/day`.
  - `SessionView` takes `base` and a `doctorId`. A session of another doctor is "not available".
- **Unchanged:** 29 keeps its tab header, the title tap back to Today, and the weekly rows. The roles are unchanged: owners and admins can open any doctor's 20d, and a doctor uses 29.
- **Strings:** `doctor.schedule` ("Schedule"), in en/hi/mr. **No new tokens or icons.**

## Out of scope

- A weekly section on 20d, and changing the ⋮ menu's options.
- Bookings (28) and the queue screens (07/08).

## Steps

### 1. Design

- 20: the button reads "Schedule".
- New 20d (`20d_doctor_schedule`), already drawn.
- Copy the PNGs. Update the README table, `index.html` (53 screens), and the DESIGN.md screens table (mobile, copied to web).

### 2. Shared day view

- **`src/components/doctor/doctor-days.tsx`:** move from `schedule-screen.tsx` the history chips, `ScheduleSession`, `EmptyPart`, `SessionMenu` and the hrefs, now built from `base`.
  - It exports `DoctorDays({ doctorId, base, toToday })`, where `toToday` is the strip scroll nonce, still driven by 29's title.
- **`schedule-screen.tsx`:** the tab header, then `DoctorDays` with base `/schedule`, then the weekly section.

### 3. Staff screens

- `components/doctor/doctor-schedule.tsx` (20d) and the route `staff/doctor/[doctor]/schedule.tsx`.
- `staff/doctor/[doctor]/view/[session].tsx` (`SessionView` with `base`).
- `staff/doctor/[doctor]/day.tsx`: pass `option`.
- `doctor-screen.tsx`: the button reads `doctor.schedule` and pushes `${base}/schedule`.
  - On the doctor's own 20 (base `/schedule`), the button opens 29 instead (`/schedule`), so `router.navigate` goes back to the tab rather than stacking another one.

### 4. Close out

`TODO.md`, `architecture.md` (the routes and the Doctors-and-schedules row) and AGENTS.md (the Schedules line).

## Verification

- Lint, typecheck and `i18n:check` pass.
- Simulator as `owner@`:
  - 20 → Schedule opens 20d, matching the drawing. It shows Meera's day like her 29: Time passed, ⋮ on changeable cards, greyed Not scheduled.
  - A card opens 30 for staff; "Change this session" opens 22.
  - The ⋮ items open 22 with their option chosen.
- As `meera@`, 29 is unchanged: tab header, title back to Today, weekly rows.

## AGENTS.md updates

Schedules line: "Staff reach a doctor's days from 20 → Schedule (20d), the same day view as 29 (`DoctorDays`)."

## Design document updates

`docs/architecture.md`: the routes (`/staff/doctor/[doctor]/schedule`, `/view/[session]`), the Doctors-and-schedules row, the status row for plan 14 and "Last checked against".

## Result

Built on branch `plan-14-staff-day-view` (not committed yet, as asked).

- **Design:**
  - 20's button now reads "Schedule"; new screen 20d.
  - PNGs copied; the README, `index.html` (53 screens) and the DESIGN.md screens table (mobile and web) updated.
- **App:**
  - `doctor-days.tsx` (new) holds the shared day view: date strip with 7 days of history, session cards, the ⋮ menu and Not scheduled cards, with links built from `base`. The title-tap back to Today is a nonce plus the last picked chip, with no effect.
  - `schedule-screen.tsx` is now the tab header, `DoctorDays` and the weekly rows.
  - `doctor-schedule.tsx` and route `staff/doctor/[doctor]/schedule` are 20d.
  - New route `staff/doctor/[doctor]/view/[session]`. `SessionView` takes `base`. The staff `day` route passes `option`.
  - 20's button reads `doctor.schedule`. The doctor's own 20 navigates back to the Schedule tab.
  - `doctor.schedule` reuses each language's "Schedule" word, and the unused `doctor.changeDay` string is removed.
- **Checks:**
  - Lint (0 errors), typecheck and `i18n:check` pass.
  - Simulator: 20d as owner matched the drawing (Time passed, greyed Afternoon, ⋮ on the restorable Evening). 29 as Meera is unchanged.
- **Not checked:** taps (the staff session screen and the ⋮ items for staff). These are in `TODO.md`.

## Remaining

The Plan 14 checks in `TODO.md`; set Status: done once they pass.
