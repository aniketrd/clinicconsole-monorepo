# 16 · Booking

Status: approved
Scope: frontend (merchant), with a backend migration

## Goal

Staff and doctors can:
- book a patient into a doctor's session and get a token slip with a booking code;
- share the slip with the patient, and check them in on the spot for today;
- reschedule or cancel a booking;
- see every booking for a day on the Bookings tab.

Each doctor can have an optional consultation fee, shown on bookings.

## Decisions

**Design**
- **Screens** in `design/merchant-mobile/01 Screens/`, approved 13 Nov 2026:
  - **12 New Booking** (unchanged);
  - **12b Reschedule** (new): a Current booking card, then doctor, date and session;
  - **13 Booked** (changed): booking code; Check In Now for today;
  - **15 Cancel Booking** (unchanged);
  - **28 Bookings** (unchanged);
  - **20b Edit Doctor** (changed): Consultation fee field.

**Fee (user, 13 Nov)**
- One optional fee per doctor: `doctors.consultation_fee`, whole rupees, 0–100000, or `null`.
- Edited on 20b through `doctor_update`, as `consultation_fee`. A blank field sends `null`.
- 12 and 13 show "OPD Consultation · ₹500 / Paid at the desk", formatted with `en-IN` grouping and Latin digits. When the doctor has no fee, the card is hidden.
- Nothing about payment is recorded. The slip shows the doctor's current fee; billing comes later.

**Booking code (user, 13 Nov)**
- `appointments.booking_code`: 6 characters from the Patient ID alphabet (no I, L, O, U), unique per hospital, made by the server.
- Shown as `R4HX-9M` (4 + 2).
- Every new appointment gets one through `private.insert_appointment`. On a clash, the server retries with a fresh code.
- Existing rows are given codes in the migration, then the column becomes `not null`.

**Capacity (user, 13 Nov)**
- A session is full when its `booked`, `checked_in`, `in_consultation`, `skipped` **and `completed`** bookings reach the token limit. `private.require_bookable` changes to match.
- 12's "18/35 booked" and Schedule (29) then use the same count. Schedule already counts this way (`HOLDING` in `use-doctor.ts`).

**New Booking (12)**
- **Patient section:** the plan 15 search (`parsePatientQuery`, `usePatientSearch`). A phone shows radio cards plus Add Someone on This Number; a Patient ID selects that patient.
  - Opened from Book on a patient (11, 11b, 19), that patient is chosen already: the phone is filled in and their card selected.
  - "Add Someone on This Number" opens New Patient (19b). Saving there returns to 12 with the new patient chosen (`?then=book`).
- **Doctor section:**
  - Active doctors in radio cards, filtered by a search box that matches the name or the specialty name.
  - The doctor is preselected when there's only one, or when 12 is opened from a doctor's context.
- **Date:** `DateChipStrip`, from today to the hospital's `booking_window_days`. The calendar button opens the DateTimePicker within that range.
- **Sessions:** the chosen doctor's sessions on that date.
  - Each card shows the part, the times, "x/limit booked", and Available or Full; the selected card also shows "Next token N" (`sessions.next_token`).
  - Cancelled and ended sessions, and today's sessions whose end time has passed, are left out.
  - A full session is greyed with "Session is full. Next open: {part}", naming the next open part that day.
  - "No sessions on this day" when there are none.
- **Book:**
  - It's the one primary button, disabled until a patient and a session are chosen.
  - It calls `book_appointment` with a `client_request_id`. That ID is made once per attempt and reused on retry, so a double tap or a retry can't book twice.
  - Success replaces the screen with 13.
- **Errors**, shown in a rose Notice:
  - `session_full`: "This session just filled. Pick another." The sessions are reloaded.
  - `duplicate_booking`: "Already booked in this session", with an Open booking link.
  - `outside_booking_window`, `doctor_inactive`, `patient_archived`, `session_closed`.
  - Network errors offer Retry, which reuses the same request ID.

**Booked (13)**
- **Route:** `…/booking/[appointment]`. It shows any booking in any state, so Bookings rows (28) and Visits (19) open it too (user, 13 Nov).
- **The slip:** hospital name, token (`formatToken`), booking code, patient, doctor (specialty · chamber), and the date and session.
  - The status badge: Confirmed (mint) for booked; then Checked In, With doctor, Done, Cancelled, Rescheduled, No-show and Not seen, using the plan 15 badge rules.
- **Phone row:** Copy and Call, as on 19. **Fee card:** when the doctor has a fee.
- **Actions**, for booked or skipped bookings only:
  - **Notify Patient** (primary) opens the phone's share sheet (React Native `Share`) with the slip text in the patient's preferred language.
  - **Check In Now** (tonal), only when the session is today and open. It calls `check_in`, after which the badge reads Checked In and the button goes away.
  - **Reschedule** opens 12b. **Cancel** opens 15.
- **Other states:** Notify Patient stays. A rescheduled booking shows "Moved to {date · part}" with a link to the new booking.

**Reschedule (12b)**
- **Current booking card:** the patient with the token, then the doctor and "{part} · {date} · {times}". The butter notice reads "Token N will be released".
- **Then:** 12's doctor, date and session sections, starting from the current doctor. The current session is left out.
- **Reschedule (primary):** calls `reschedule_appointment` with a `client_request_id`, then replaces the screen with the new booking's 13.

**Cancel Booking (15)**
- **Content:** a butter notice "Token N will be released", the booking card, the reason radio cards (Patient Request, Doctor Unavailable, Duplicate Booking, Other), and a note up to 140 characters. The server's limit is 4000.
- **Notify patient:** a switch, on by default.
- **Buttons:** Cancel Booking (destructive) calls `cancel_appointment`; Keep Booking goes back.
- **After cancelling:** 13 opens with the Cancelled badge. If Notify was on, the share sheet opens with a cancellation message in the patient's language.

**Bookings tab (28)**
- **For:** owner, admin and staff, the roles that have the tab.
- **Header:** "N today", or "N booked" on other days. Booked, checked in, with doctor and done count; cancelled and rescheduled don't.
- **Controls:** a `DateChipStrip` (today to the window), the same search box as Patients (phone or Patient ID filters the day's rows), and doctor filter chips with counts.
- **The list:**
  - Grouped by session, ordered by start time then doctor. Each group shows the doctor tile, name, "{part} · {times}" and "x/limit booked".
  - Rows in token order: TokenStub, name, "54 M", "· Priority" when marked, and the status badge. In-consultation rows show a "Now" peach badge.
  - The first 5 rows show, then "Show all N".
- **Taps:** a row opens 13. The + button (Fab) opens 12.
- **Live:** subscribes to the today topic (`useLiveUpdates`), which carries every appointment change in the hospital, and refetches on each message.
- **States:** loading skeletons, an error card with Retry, and "No bookings on this day".

**Routes** follow the plan 14 pattern: one component per screen, mounted in each tab's stack with a `base`, so the tab bar stays.
- **Bookings tab:** `/bookings` (28), `/bookings/new` (12), `/bookings/[appointment]` (13), `/bookings/[appointment]/reschedule` (12b) and `/bookings/[appointment]/cancel` (15).
- **Patients tab:** `/patients/book?patient=` (12), `/patients/booking/[appointment]` (13), plus its `reschedule` and `cancel`.
- **Book buttons:** every Book button from plan 15 opens `/patients/book?patient=<id>` instead of Coming soon. Visits rows on 19 open `/patients/booking/<id>`.
- **Today tab:** no booking entry yet (06 is a later plan).

**Components**
- **New:** `DoctorOption` (doctor radio card), `SessionOption` (12's session card), `BookingRow` (28 row) and `TokenSlip` (13's slip card), in `src/components/booking/`.
- **Reused:** `OptionCard`, `PatientRow`, `TokenStub`, `DateChipStrip`, `Notice`, `RadioList` (15 reasons), `Switch`/`SwitchRow`, `Textarea`, `Badge`.
- **Icons:** IndianRupee, Send, UserCheck, CalendarX2 and Ellipsis are added to `icons.ts`, one file each, if missing.
- **Strings:** a `booking.*` namespace in en/hi/mr, plus the share texts. `npm run i18n:check` passes.
- **No new design tokens.**

## Out of scope

- Booking detail with the status timeline (10), Mark Priority (16) and Checkout/follow-up (17).
- The Today tab (06), the session board (07), walk-in from a session and the queue screens.
- Recording payments, visit reason entry, and searching by booking code.
- SMS or WhatsApp sending; v1 uses the share sheet only.

## Steps

### 1. Design housekeeping
- The screens are drawn: 12b is new; 13 and 20b changed.
- Update the README, the `01 Screens/index.html` count (57), the DESIGN.md screens table and the web copy, and the `02 PNG` files.

### 2. Backend migration (`booking_code_fee_capacity`)
- Add `doctors.consultation_fee integer check (consultation_fee between 0 and 100000)`, and accept `consultation_fee` in `doctor_update` (`invalid_fee`).
- Add `private.new_booking_code()` (6 characters).
- Add `appointments.booking_code text`, backfill it, make it `not null`, add `check (booking_code ~ '^[0-9A-HJKMNP-TV-Z]{6}$')` and `unique (hospital_id, booking_code)`.
- `private.insert_appointment` sets the code and retries on a clash.
- `private.require_bookable` counts `completed` toward the limit.
- Tests in `05_booking_queue.sql`:
  - codes are made, valid and unique;
  - a retry returns the same code;
  - a completed booking counts toward full;
  - the fee saves, a bad fee is refused, and blank clears it.
- Seed: fees for Meera (500) and Ravi (400).
- Run `db push`, the tests and the seed, then regenerate `db-types`.

### 3. Data hooks
`src/hooks/use-booking.ts`:
- **Reads:** `useBookableDoctors`, `useDoctorDaySessions(doctorId, date)` (with the active+completed counts), `useBooking(id)` (the slip data with joins), and `useDayBookings(hospitalId, date)` (28).
- **Writes:** `book`, `reschedule`, `cancel` and `checkIn`, each refreshing the booking, the patient's visits, the day's bookings and the doctor sessions.

### 4. Edit Doctor fee (20b)
- The fee field on `doctor-edit.tsx`: number pad, Latin digits, caption.
- Doctor (20) is unchanged. The fee appears only where the design shows it: 12, 13 and 20b.

### 5. New Booking (12) and Reschedule (12b)
- `components/booking/booking-form.tsx` covers both, with the patient fixed in reschedule mode.
- Routes are mounted in the bookings and patients stacks.
- The plan 15 Book buttons are wired up, and the return path from 19b is handled.

### 6. Booked (13) and Cancel (15)
- `token-slip.tsx`, `booking-view.tsx`, `cancel-booking.tsx`, the share texts and the Check In Now action.

### 7. Bookings tab (28)
- The `bookings/` stack, the list, the filters and live refetch, replacing `bookings.tsx`.

### 8. Check against the design and stress it
- Compare 12, 12b, 13, 15, 28 and 20b with the designs in the simulator, and fix the differences.
- Run break-ui on BookingRow and the slip: long names, Hindi and Marathi, 3-digit tokens, a 6-digit fee.
- Add the new components to the gallery.

## Verification

- `npm run lint`, `npm run typecheck` and `npm run i18n:check` pass. `scripts/db-test.sh` passes.
- Simulator, as `staff@`:
  1. Patients → Ramesh → Book: 12 opens with Ramesh chosen. Pick Dr Meera, today and the Morning session, then Book: 13 shows the token, the booking code and ₹500.
  2. Book again for the same session: the "Already booked" notice, with a link to the booking.
  3. Check In Now: the badge reads Checked In.
  4. Reschedule to tomorrow's Evening: a new token on the new 13. The old booking reads Rescheduled, with a link to the new one.
  5. Cancel with Patient Request: 13 shows Cancelled, and the share sheet opens.
  6. Bookings tab: today's groups, doctor chips with counts, Show all, and phone search. A row opens 13.
  7. A second phone or simulator books into the same session: the open Bookings tab updates without pulling to refresh.
  8. Fill a small session (limit 2: one done, one booked): it shows Full, and booking it says it just filled.
  9. Edit Doctor: set the fee to 450, and 12 and 13 show ₹450. Clear it, and the fee cards disappear.
- As `meera@` (doctor): Book from Patients works; there is no Bookings tab.
- Switch to Hindi and Marathi: tokens show Devanagari digits; times, codes and fees stay Latin.

## AGENTS.md updates

- **Flow decisions:**
  - Booking codes: 6 characters, shown `R4HX-9M`.
  - The fee is per doctor and optional; nothing about payment is recorded.
  - A session is full when active plus Done bookings reach the limit.
  - 13 is the booking view everywhere until 10 is built.
  - Notify uses the share sheet in the patient's language.
- **Components:** the booking components.

## Design document updates

- **Status:** Booking is Built.
- **Data model:** `booking_code` and `consultation_fee`.
- **Domain behaviour:** the capacity rule changes.
- **Routes table:** bookings and patients booking routes.
- **Sequence diagram:** booking now includes the code.
- **Public functions:** the `doctor_update` field is added.

## Result

Built on `plan-16-booking` (14 Nov 2026).

- **Backend:** migration `booking_code_fee_capacity`.
  - `appointments.booking_code` (6 characters, unique per hospital, existing rows backfilled, retried on a clash).
  - `doctors.consultation_fee` through `doctor_update` (`invalid_fee`).
  - Done bookings count toward a session's limit.
  - 8 new tests; the full suite has 547 checks, all passing. The seed sets fees for Meera and Ravi.
- **App:** `src/components/booking/` and `src/hooks/use-booking.ts`; routes in the Bookings and Patients stacks.
  - Plan 15's Book buttons and visit rows now open booking.
  - New Patient returns to New Booking (`?then=`).
  - The fee field is on Edit Doctor. `/bookings?date=` opens a day.
- **Checked in the simulator:** 12 (patient chosen), 13 (code, fee), 12b, 15 and 28; a booking made from the server appeared on an open Bookings tab; worst-case booking rows in Marathi.
- **Found while stress-testing:** the Patient ID line on patient rows could be cut by the wider Hindi Book button. It now wraps.
- **Differences from the design:**
  - Status badges on 12 use a dot, not a bare word, per the badge rule.
  - The doctor search box shows only when there are more than 3 doctors.

## Remaining

The tap-through checks are in `TODO.md` under Plan 16. Status stays approved until you report back.
