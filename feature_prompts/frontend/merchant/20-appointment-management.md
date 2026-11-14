# 20 · Appointment management

Status: done
Scope: frontend (merchant), with a small backend migration

Roadmap item 15 (`feature_prompts/product/merchant/05-v1-build-roadmap.md`, "Appointment management"). It builds on plans 16 (booking: `BookingForm`, the slip, Reschedule, Cancel), 18 (Today, the board) and 19 (`ConfirmSheet`, `CallNextConfirm`).

## Goal

Tapping any booking opens **Booking detail**: who, which doctor and session, the token and patients ahead, the status history with times, and only the actions that booking allows.

From there, staff can:
- check the patient in;
- mark a priority with a reason;
- check them out (17), seeing the doctor's note and the fee, and optionally booking a follow-up in the same step;
- reschedule, cancel, or notify the patient.

Reschedule now asks for confirmation first.

## Decisions

**Screens** in `design/merchant-mobile/01 Screens/`, approved 15 Nov 2026:
- **10 Booking detail.** The patient card (figure, name, age, Patient ID, a Priority badge when marked, the phone with Copy and Call). The doctor card (tile, name, specialty, a Chamber badge, then the session line). A token card (stub, "Patients ahead N" or "Checked out HH:MM", a status badge). A "Status" timeline. Then the buttons, after the content.

  Updated 15 Nov: with the doctor, **Checkout** is the only button. Reschedule and Cancel were removed, because the server refuses both while the patient is in the room.
- **10b** (checked in): no Priority badge yet; "Patients ahead 3"; Checked In; the timeline reads Booked ✓, Checked In (Now), In Consultation and Checkout pending. Buttons: tonal **Mark Priority** (Zap icon), then **Notify Patient** (tonal) and **Cancel** (destructive).
- **10c** (done): "Checked out 11:02", a Done badge, all four steps ✓ with times, a **Doctor's note** card (peach tile, NotebookPen icon). Buttons: primary **Book Follow-up**, tonal **Notify Patient**.
- **16 Mark Priority:**
  - a butter notice: "Token N goes next / Called after the current consultation. Queue and display update at once.";
  - a Booking card (patient, token, doctor, "N waiting ahead now", Checked In);
  - Reason as four OptionCards with tiles: Emergency (rose, Activity), Elderly or Mobility (lilac, senior figure), Pregnancy or Infant (butter, Baby), Other (neutral, Ellipsis);
  - Note, optional, with a counter out of 140; required for Other;
  - primary **Prioritize** (Zap), tonal **Keep Queue Order**.
- **17 Checkout:**
  - Booking card (patient, token, doctor, session line);
  - **Doctor's note**, hidden when none can be read;
  - **Consultation fee**: "OPD Consultation / Collect at the desk", with a butter **Due** badge and the amount; hidden when the doctor has no fee;
  - a **Book follow-up** SwitchRow ("Same doctor. Suggested in 7 days"). When on, a Follow-up date strip (`DateChipStrip`, "+N days" third line) and Session cards (`SessionOption`) appear;
  - primary **Checkout**, or **Checkout and Book Follow-up** when the switch is on.

  Payment isn't recorded (v1 rule); "Due" is information only.
- **12e Reschedule confirm**: the ConfirmSheet "Move {first name} to {day}?", with the current booking row (badge Moved) and the new one (badge New), primary **Reschedule**, tonal **Not Yet**.

**Actions by status on 10** (only what the server allows; the buttons go after the content):

| Status | Buttons |
| --- | --- |
| `booked`, session today and open | primary **Check In Now**, tonal Notify Patient, then Reschedule and Cancel |
| `booked`, a later day | primary **Notify Patient**, then Reschedule and Cancel |
| `checked_in` | tonal **Mark Priority** (→ 16), then Notify Patient and Cancel |
| `in_consultation` | primary **Checkout** (→ 17) |
| `skipped` (not here) | primary **Return** (`return_to_queue`), then Reschedule and Cancel |
| `completed` | primary **Book Follow-up**, tonal Notify Patient |
| `cancelled` | tonal Notify Patient (the cancellation message) |
| `rescheduled` | tonal **Open New Booking** |
| `no_show`, `not_seen` | none |

**Behaviour (user, 15 Nov):**
- **10 everywhere.** Booking rows on Today's cards, the Session Board, Bookings (28) and a patient's visits (19) open 10. The token slip (13) shows only right after booking, at a new `slip` route; its Check In Now, Reschedule and Cancel stay as they are.
- **Checkout opens 17** for staff, owners and admins: Now serving's Checkout on Today and the board (instead of plan 19's sheet), and 10's Checkout. 17 is itself the confirmation, so there's no sheet.
  - 17's action calls `mark_done`; then, if the switch is on, `book_appointment(session, patient, client_request_id, null, p_follow_up_of := id)`.
  - The follow-up keeps plan 16's retry-safe request id.
  - If the booking fails after the visit is done, 17 stays on screen with an error Notice and a **Book Follow-up** button. The visit is already done.
  - After success: back to where Checkout was tapped, with a "Visit done" toast, or "Visit done · follow-up booked".
- **The doctor keeps the sheet** for Done and Call Next on My Queue (plan 19). Nothing changes there.
- **Doctor's note:** read from `consultation_notes` (an existing row rule: staff and the doctor can read; owners and admins can't). When nothing can be read, the section is hidden. It shows on 10c and 17.
- **Follow-up suggestion:** 7 days after the visit's session date, at the doctor's first open session on or after that day (`useDoctorOpenings`). The date strip starts on that day.
- **Book Follow-up** on 10c opens New Booking (`BookingForm`) with the patient and doctor locked, `followUpOf` set (sent as `p_follow_up_of`), and the date opening on the suggestion.
- **Mark Priority (16):**
  - `mark_priority(appointment, reason, note)`; Other needs a note (an error in the field until one is typed);
  - after success, back to 10 with a toast "Token N goes next";
  - board rows already show the Priority badge, and the reason now shows in the row meta: "68 F · Elderly".
- **Reschedule confirm (12e):** Reschedule on 12b opens the ConfirmSheet with what moves (old token → Moved, new session → New), then calls `reschedule_appointment`, as today.
- **Timeline** from `appointment_events` (members can read, an existing rule), oldest first, one row per step: Booked (`book`), Checked In (`check_in`), In Consultation (`call_next`), Checkout (`done` or `session_end` to completed).
  - The current step is the peach Now dot; pending steps are grey with "—".
  - Off-path endings replace the last step with their status badge and time: Cancelled, Rescheduled, No-show, Not seen, Not here.
  - Times are HH:MM in the hospital's time zone.
- **Patients ahead:** for `checked_in`, the place in call order minus one (from `summarise`, plan 18). For `in_consultation`, 0. Otherwise the line shows the status time.

**Backend (user, 15 Nov):** a migration does two things, with tests in `05_booking_queue.sql`:
- adds `pregnancy` to `public.priority_reason`;
- makes `mark_priority` refuse Other without a note (`required:note`). Today the server accepts it, and our rule is that inputs are validated in the database, so the check moves there and the app shows the same error.

Then regenerate the types. Nothing else changes. The new enum value is translated (`enums.priority_reason.*`) in three languages.

**Data**
- `useBooking` (`src/hooks/use-booking.ts`) also selects `priority_reason`, `priority_note`, `checked_in_at`, `called_at`, `completed_at`, `follow_up_of_id`, the session's `token_limit`, and `appointment_events(action, at, to_status)`, ordered by `at`.
- `useBookingNote(id)` selects `consultation_notes.body`, `maybeSingle`, which is empty for owners and admins.
- `useTodayBoard` gives patients ahead for today's bookings.
- New wrappers: `markPriority`, and `bookFollowUp`, which is `bookAppointment` with `followUpOf`.

**Routes** (the same in each stack that shows bookings: `/today/booking`, `/bookings`, `/patients/booking`):
- `…/[appointment]/index.tsx` becomes 10 (`BookingDetail`). The slip moves to `…/[appointment]/slip.tsx`, and `BookingForm` replaces to `slip` after booking.
- New routes: `…/[appointment]/priority.tsx` (16) and `…/[appointment]/checkout.tsx` (17).
- `reschedule` and `cancel` stay.

**Components**
- `src/components/booking/booking-detail.tsx` (10), with `StatusTimeline` (dot states as drawn; a new `src/components/ui/timeline` if no existing part fits). It's shown in the gallery.
- `src/components/booking/mark-priority.tsx` (16) and `src/components/booking/checkout-visit.tsx` (17), on `InnerScreen` with the buttons after the content.
- `ActionTile` and `PersonIcon` add the priority reason tiles.
- `BookingForm` gains `followUpOf` and `suggestedDay`. Its Reschedule opens the ConfirmSheet.

**Languages:** new keys under `detail.*`, `priority.*`, `checkout.*` and `reschedule.confirm*`, plus `enums.priority_reason.pregnancy`, in English, Hindi and Marathi.

**Motion:** press feedback only. ConfirmSheet as in plan 19. The 17 switch shows and hides the date and session sections with no animation (a short fade if anything).

## Out of scope

- Using the ConfirmSheet on Cancel (15) or End Session (18): they're already full confirmation screens.
- Recording payments, and "Paid / Due" changes.
- Undoing a check-in from 10 (`undo_check_in` exists; later).
- Reading the follow-up date from the doctor's note text.
- Showing or editing the note's history.

## Steps

### 1. Migration: Pregnancy or Infant
Run `supabase migration new priority_pregnancy`: `alter type public.priority_reason add value 'pregnancy';`. Add tests. Run `supabase db push`, `scripts/db-test.sh`, and generate the types. Done when the suite passes and the type includes `"pregnancy"`.

### 2. Data
Extend `useBooking`, and add `useBookingNote`, `markPriority` and the follow-up options on `bookAppointment`. Typecheck.

### 3. Booking detail (10, 10b, 10c)
- Build `BookingDetail` and `StatusTimeline`.
- Move the slip to `slip.tsx` in the three stacks and point `BookingForm` there.
- Make 10 the `index` route.
- Point every booking row at 10 (Today card, board, Bookings, patient visits).
- Compare with 10, 10b and 10c.

### 4. Mark Priority (16)
Build the screen, the reason tiles and the validation. Compare with 16.

### 5. Checkout (17)
- Build the screen with the follow-up switch, date strip and sessions.
- Point Checkout on Today and the board here, and remove the `checkout` sheet mode there (keep it for My Queue's Done).
- Compare with 17, signed in as staff and as owner (no note).

### 6. Follow-up from 10c, and the Reschedule confirm (12e)
Add `BookingForm`'s `followUpOf` and `suggestedDay`, and the confirm sheet on Reschedule. Compare with 12e.

### 7. Languages, docs and checks
Add strings in three languages and run `npm run i18n:check`. Run `break-ui` on 10 (long names, Devanagari, every status). Update the docs below, the Result and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` pass.
- Simulator screenshots compared with 10, 10b, 10c, 16, 17 and 12e, every difference listed: 10 also in Hindi, 17 also in Marathi. Use the demo session and the gallery's URL-opened sheet where taps are needed.
- **Flows** (in `TODO.md` where they need taps):
  1. A board row opens 10 with the right buttons for its status.
  2. Mark Priority on a checked-in patient with Pregnancy or Infant: 10 shows the Priority badge, and the board puts them next.
  3. Checkout from the board: 17 shows the note (as staff), the fee and Due. Switch on, pick a session, then Checkout and Book Follow-up: the visit is done and the new booking links back (`follow_up_of_id`).
  4. As owner: 17 has no Doctor's note section.
  5. 10c → Book Follow-up: New Booking with the patient and doctor locked, opening 7 days ahead.
  6. Reschedule: the 12e sheet; Reschedule moves the booking, and the old one says Moved.
  7. After a New Booking, the slip (13) still shows, with Notify and Check In Now.

## AGENTS.md updates

- **Flow decisions:**
  - replace "The slip (13) is the booking view everywhere until Booking detail (10)" with "Booking detail (10) opens from every booking; the slip (13) shows right after booking";
  - Checkout = 17 for staff, owners and admins (doctor's Done keeps the sheet);
  - the actions-by-status rule;
  - the follow-up is suggested 7 days ahead;
  - priority reasons now include Pregnancy or Infant;
  - Reschedule confirms with the ConfirmSheet.
- Remove plan 18's "Checkout = `mark_done` until 17".

## Design document updates

- Status table: the Booking row (10 replaces the slip as the booking view; 16, 17, follow-up, the Reschedule confirm); the plan 18 and 19 rows (Checkout → 17).
- Planned routes: the `(app)/appointment/[id]/` row is replaced by the routes under each stack.
- Data model: `priority_reason` adds `pregnancy`.
- `Last checked against`.

## Result

Built on `plan-20-appointment-management` (15 Nov 2026).

- **Backend:** `20261114211316_priority_pregnancy.sql` adds `pregnancy` to `priority_reason`, and `mark_priority` refuses Other without a note (`required:priority_note`, using `clean_text`'s required flag). There are 5 new tests; the full suite is 583, all passing.
- **App:**
  - `BookingDetail` (10, with `StatusTimeline`), `MarkPriority` (16) and `CheckoutVisit` (17);
  - routes in all three stacks: `index` is now 10, and the slip moved to `slip`, with new `priority` and `checkout` routes;
  - `BookingForm` gains the follow-up inputs (`doctorId`, `followUpOf`, `followUpFrom`) and the Reschedule confirm sheet (12e);
  - Checkout on Today and the board opens 17;
  - board rows show the priority reason in their meta;
  - `PriorityTile`; new icons `Zap`, `NotebookPen`, `Activity`, `CalendarCheck`;
  - about 90 new strings in three languages.
- **Differences from the plan text:**
  - The follow-up switch on 17 starts off, since most visits need none; 17 draws the "on" state.
  - The Checked In badge on 10 is mint with a check, as on the board and in 10b. With the doctor stays the app's peach "With doctor", not 10's mint "In Consultation", for consistency with plan 16's badges.
  - The "elderly" status label stays short ("Elderly") for row meta; 16 uses longer reason titles.
- **Checked** in the simulator as `ravi@`: 10 checked in (10b), 10 with the doctor, 10 done (10c), 16 and 17, each compared with its design.

  Fixed after comparing: the Checked In badge colour and alignment, the follow-up card's padding, and the day label on 17. The seed's past visits have no history events, so their Booked time shows "—"; real bookings always have one.
- **Not checked by Claude:**
  - tapping through Prioritize, Checkout with a follow-up, the Reschedule sheet and Book Follow-up;
  - the owner's 17 without a note;
  - Hindi and Marathi screenshots, and `break-ui`.

  The tap-through checks are in `TODO.md`.
