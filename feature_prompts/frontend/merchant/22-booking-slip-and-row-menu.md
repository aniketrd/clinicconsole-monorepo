# 22 · One Booking screen and a ⋮ on queue rows

Status: done
Scope: frontend (merchant), with a small backend migration

Builds on plan 20 (Booking detail, Mark Priority, Checkout) and plan 21 (one Session Board everywhere). It branches from `plan-21-session-board-any-day`, because PR #13 isn't merged yet.

## Goal

A booking looks and works the same wherever you open it:
- **one Booking screen** in the token slip layout, in every status, including right after booking;
- **one button rule**: the big button is the next step, with Reschedule and Cancel always in the same two slots;
- **a ⋮ menu on every queue row**, with the changes that booking allows.

Reception can also reschedule a patient who has already checked in.

## Decisions

**Screens** in `design/merchant-mobile/01 Screens/`, approved 16 Nov 2026 (user chose the slip look, recommended by apple-design and emil-design-eng: a familiar real-world object, with the token as the most prominent thing):
- **10 Booking** (with the doctor), **10b** (checked in), **10c** (done), **10d** (just booked). **13 Booked** is retired: its look *is* the Booking screen now.
  - **Header:** "Token slip", with the status badge to its right. Right after booking the badge reads **Confirmed** (mint, CircleCheck); otherwise it's the status badge (`BookingStatusBadge`, mint "Checked In" with a check as on the board).
  - **The ticket:** a `Card` (focus shadow) with the hero `TokenStub` (NOW, peach, while with the doctor). Beside it: the hospital name, the day label, part and times, and "Code R4HX-9M". While checked in, add "N patients ahead" (UsersRound icon), plus "Moved to …" for a moved booking. A dashed perforation, then the patient row (figure, name, age · ID) and the doctor row (tile, name, specialty · chamber).
  - **Phone row:** the number, then Copy, Call and **Notify** (Send). Notify uses `shareBooking`, the cancellation message for a cancelled booking.
  - **Status timeline**, the same as plan 20's `StatusTimeline`.
  - **Doctor's note**, once done, for those who can read it.
  - **Fee card**, when the doctor has a fee: "Paid at the desk" as today.
  - **Buttons after the content:** the next-step primary, then **Reschedule** and **Cancel**, always in these two slots and greyed when that status doesn't allow them.

    | Status | Primary (next step) | Reschedule | Cancel |
    | --- | --- | --- | --- |
    | `booked`, session today | Check In Now | ✓ | ✓ |
    | `booked`, later day | Notify Patient | ✓ | ✓ |
    | `checked_in` | Mark Priority (→ 16) | ✓ (new) | ✓ |
    | `in_consultation` | Checkout (→ 17) | greyed | greyed |
    | `skipped` | Return | ✓ | ✓ |
    | `completed` | Book Follow-up | greyed | greyed |
    | `cancelled`, `no_show`, `not_seen` | Book Again | greyed | greyed |
    | `rescheduled` | Open New Booking | greyed | greyed |

    **Book Again** opens New Booking with the patient and doctor chosen (no follow-up link).
- **07g:** a ⋮ at the end of every queue row on the Session Board, My Queue and Today's cards, after the badge or button. It's 32pt with `HIT_SLOP`, a muted `EllipsisVertical`, and a tonal circle while open, as on 29d. The menu (gluestack `Menu`, as `SessionMenu` in `doctor-days.tsx`) lists only what applies:

  | Row | ⋮ menu |
  | --- | --- |
  | `booked` | Reschedule · Cancel booking |
  | `checked_in` | Mark priority (only without priority) · Reschedule · Undo check-in · Cancel booking |
  | `skipped` | Reschedule · Cancel booking |
  | `in_consultation`, finished, ended | No ⋮ |

  - Cancel booking sits last, after a separator, in `rose-foreground`.
  - Mark priority, Reschedule and Cancel booking open their screens (16, 12b, 15) under the stack's `bookingRoot`.
  - **Undo check-in** calls `undo_check_in`, with a "Check-in undone" toast and no confirmation: it's easy to reverse with Check In.
  - The row's own button and tapping the row behave as now.

**Backend (user, 16 Nov):** a migration lets `reschedule_appointment` move a `checked_in` booking.
- Today it accepts `booked` and `skipped` only.
- The old booking becomes `rescheduled`; the new one starts as `booked` (the patient leaves today's queue).
- Everything else stays the same, including the lock order and the retry-safe `client_request_id`.
- The test "reschedule from checked_in is refused" becomes "a checked-in booking can be rescheduled; the new one is booked and the old one leaves the queue".

**Routes**
- `…/[appointment]/slip.tsx` is removed in every stack: Today, Bookings, Patients, and the board sets under Schedule, Queue and Staff → doctor.
- After a booking or reschedule, `BookingForm` replaces to `${root}/${id}?booked=1`, which shows the Confirmed badge on 10.
- `BookingView` (`booking-view.tsx`) is removed. Its pieces (ticket, share) move into `booking-detail.tsx`.

**Languages:** new keys for the menu (`rowMenu.*`), `detail.bookAgain`, `detail.notify`, `detail.patientsAhead`, `detail.checkInUndone` and `detail.confirmed`, in English, Hindi and Marathi. The slip-only strings no longer used are removed.

## Out of scope

- The ⋮ on Bookings (28) rows. They open the Booking screen, which has every action.
- A confirm sheet for Cancel (screen 15 is already its confirmation).
- Changing Mark Priority (16), Cancel (15), Reschedule (12b) or Checkout (17) themselves.

## Steps

### 1. Migration: reschedule a checked-in booking
1. Run `supabase migration new reschedule_checked_in`, then `create or replace public.reschedule_appointment` with `checked_in` added to the allowed statuses. Copy the current body from its latest migration and keep everything else.
2. Update the test in `05_booking_queue.sql`, and add one that checks the new booking is `booked` and the session's waiting count drops.
3. Run `supabase db push --linked`, `scripts/db-test.sh`, and generate the types.

### 2. The Booking screen in the slip layout (10, 10b, 10c, 10d)
1. Rebuild `BookingDetail` with the ticket, the phone row with Notify, the timeline, the note, the fee and the fixed button layout from the table.
2. Remove `BookingView` and the `slip` routes, and point `BookingForm` at `?booked=1`.
3. Compare with 10, 10b, 10c and 10d in the simulator.

### 3. The ⋮ row menu (07g)
1. Add `RowMenu` to `src/components/queue/` and put it at the end of each `QueueEntry` row that has actions.
2. `QueueEntry` takes `bookingRoot` and an `onUndoCheckIn` handler. The board passes its paths, so the menu works on the board, My Queue and Today's cards.
3. Compare with 07g.

### 4. Languages, docs and checks
- Add strings in three languages; run `npm run i18n:check`.
- Update AGENTS.md (Flow decisions: the Booking screen, the row menu, reschedule from checked-in; remove "The slip (13) shows right after booking"), the design doc, the Result, and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` pass.
- Simulator screenshots compared with 10, 10b, 10c, 10d and 07g. Use deep links for statuses, and the dev gallery or a URL parameter where a menu needs to be open.
- **Flows** (in `TODO.md` where they need taps):
  1. Book a patient: the Booking screen opens with Confirmed, and Check In Now (today) or Notify Patient (later day).
  2. Every status shows its primary as in the table, with Reschedule and Cancel in the same slots.
  3. On the board, ⋮ on a checked-in patient → Mark priority, Reschedule, Undo check-in or Cancel booking each work. Undo check-in puts the row back to Check In.
  4. Reschedule a checked-in patient from the ⋮ or from the Booking screen: they leave today's queue, and the new booking is Booked.
  5. The same ⋮ works on My Queue and Today's cards.

## AGENTS.md updates

In the Flow decisions:
- replace the plan 20 Booking detail and slip sentences with: "One Booking screen (10) in the token slip layout for every status, including right after booking (Confirmed); the primary is the next step and Reschedule/Cancel keep fixed slots (greyed when not allowed); Notify Patient is the phone row's send icon; queue rows have a ⋮ with the changes that booking allows; Reschedule also moves a checked-in booking (plan 22)";
- remove "The slip (13) shows right after booking or rescheduling".

## Design document updates

- **Status table:** the Appointment management row (one slip-style Booking screen; 13 retired; the row ⋮; reschedule from checked-in).
- **Routes:** `slip` routes removed.
- **Public functions:** `reschedule_appointment` also accepts `checked_in`.
- `Last checked against`.

## Result

Built on `plan-22-booking-slip-and-row-menu` (16 Nov 2026).

- **Backend:** `20261115004853_reschedule_checked_in.sql` lets `reschedule_appointment` move a `checked_in` booking. The test now checks that the new booking is `booked` and that nobody stays checked in on the old session. `scripts/db-test.sh`: all 7 files pass (05: 89 passed).
- **App:**
  - `booking-detail.tsx` is the one Booking screen: ticket, phone row with Notify, timeline, note, fee; the next-step primary per the table, and Reschedule and Cancel in fixed slots (`canReschedule`, `canCancel`). `?booked=1` shows Confirmed.
  - `booking-view.tsx` and the six `slip.tsx` routes are removed. `BookingForm` replaces to `${root}/${id}?booked=1`.
  - `row-menu.tsx` (07g) sits at the end of each `QueueEntry` that has actions, on the board (and My Queue) and Today's cards. Its open state uses `useRecyclingState`. `undoCheckIn` was added to `use-booking.ts`, and `Undo2` to the icons.
  - Strings: `rowMenu.*`, `detail.confirmed`, `detail.bookAgain`, `detail.aheadCount`, `detail.checkInUndone`. Removed: `booking.bookedTitle`, `detail.token`, `detail.patientsAhead`, `detail.checkedOut`.
- **Checked in the simulator** as `staff@`: Booking with the doctor (10: NOW stub, With doctor, Notify in the phone row) and checked in (10b: Checked In, "4 patients ahead").
  - The stub keeps `token-hero` (64px). The mockup drew 52px, but DESIGN.md wins.
- **Not checked by Claude:** the buttons below the fold and the ⋮ menu. The simulator couldn't be scrolled from this session. They are in `TODO.md`.
