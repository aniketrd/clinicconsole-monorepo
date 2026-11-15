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

## Part 2 · Choose, then lock, for reasons (user, 16 Nov)

The user asked for Mark Priority's reason to behave like the patient and doctor in New Booking, consistently across the app. The mockups and the review of every single-choice list are at https://claude.ai/code/artifact/8021643c-5a3f-48f1-95ea-a4a080b44505. The user chose **reasons only**.

**The rule** (New Booking 12 today): tap a choice and the list folds to that one card, with a strong border and `selected-fill`, and a `surface` icon × to change it. The section header shows a Lock icon and "Chosen" (`booking.chosen`). × brings the list back. Nothing is pre-chosen, and the screen's main button stays disabled until something is chosen.

**Applies to**
- **16 Mark Priority:** the reason. Choosing Other focuses the note, which is required. Prioritize stays disabled without a reason, as it is today.
- **15 Cancel Booking:** the reason. It no longer starts on Patient Request, and Cancel Booking stays disabled until a reason is chosen.

**Compact reasons (user: "too verbose, too much space"; chose A):** each reason is one row with no caption: a small tile (30pt, 15pt icon), the label on one line (wrapping only for long Hindi or Marathi labels), and the radio, at least 48pt tall with 6pt gaps. That's about half today's height. The chosen row folds the same way, with × in place of the radio. The hints move into the note's placeholder (16: "What happened? (needed for Other)"; 15 keeps "Optional. Saved in the activity log"). This needs a `compact` size on `OptionCard`, plus a `sm` size on the priority and cancel reason tiles; the values are listed as proposed tokens in the design update. The `priority.reasonHelp.*` and `booking.reasons.*.body` strings are removed.

**Fold motion (user approved, checked against apple-design and emil-design-eng):** the chosen row stays in place while the other rows fade out (150ms, ease-out, no bounce), and the content below glides up through a Reanimated layout transition (transform only). × reverses this in 200ms: the rows fade back in and the content moves down. Reduce motion keeps the fade and drops the movement. New Booking's patient and doctor folds get the same motion, so all four places match.

**Stays as is** (reviewed with the user; sessions stay open so times and fullness stay comparable): the session pick (12, 12b, 17), End Session's move or not seen (18), Change a Day's move or cancel (22), the staff role list, Choose Hospital (02b), and the date strips and chips.

**Build**
- Add `ChosenCard` to `src/components/ui/option-card` (or a `locked` variant of `OptionCard`): leading tile, title, caption and the × button. Move New Booking's doctor and patient locked markup onto it, so the three places share one look. Add a `ChosenHeader` (section title plus "🔒 Chosen") beside it.
- `mark-priority.tsx` and `cancel-booking.tsx`: when a reason is set, show `ChosenCard`; otherwise show the `OptionCard` list. Cancel's state starts at `null`.
- **Design first:** update `design/merchant-mobile/01 Screens/16_mark_priority` and `15_cancel_appointment` (nothing chosen), and add `16b_mark_priority_reason_chosen` and `15b_cancel_reason_chosen`. Add the rule to DESIGN.md's components table, then the README and index.
- **Check:** in the simulator, 16 and 15 before and after choosing, and × reopening the list; New Booking's patient and doctor look unchanged.
- **AGENTS.md:** Design system rules: "a list choosing one item that the flow continues from (patient, doctor, a reason) folds to the chosen card with × and '🔒 Chosen'; nothing is pre-chosen; two-way decisions, form fields and chips stay open".

## Part 3 · View and Undo priority in the ⋮ menus (user, 16 Nov)

Mockups: https://claude.ai/code/artifact/75b9fb88-9876-4e60-8647-517ccc7a716d (approved).

- **Queue rows (07g):** **View booking** (Eye) comes first in every live queue row's ⋮, and opens Booking (10), the same as tapping the row. Rows on upcoming and history boards keep their chevron, since opening the booking is their only action. A priority row shows **Undo priority** (ZapOff) where the others show Mark priority. It has no confirmation (easily redone): a "Priority removed" toast, and the row goes back to its token place.
- **Session cards (29d, 20d):** **Session settings** (SlidersHorizontal) comes first in `SessionMenu` (user, 16 Nov: "the session config page instead of view session"). It opens Change a Day (22) on that date with this session's card open and no option chosen (`${base}/day?date=…&session=…`). Tapping the card still opens the Session Board. A cancelled card shows Session settings, then Restore.
- **Booking (10):** for a checked-in booking with priority, the primary is **Undo Priority** (user's choice) instead of Mark Priority, with the same toast. Reschedule and Cancel keep their slots.
- **Backend:** migration `clear_priority(p_appointment)`, which mirrors `mark_priority`: `private.open_appointment` with the same roles, rate key and limit; `update … set priority_at = null, priority_reason = null, priority_note = null where id = … and status = 'checked_in' and priority_at is not null`, else `private.status_changed`; and `log_event(…, 'checked_in', 'clear_priority', actor, null)`. Tests: clearing puts the patient back in token order; clearing a booking without priority is refused; a display login can't clear.
- **Strings:** `rowMenu.view`, `rowMenu.undoPriority`, `schedule.sessionSettings`, `detail.undoPriority`, `detail.priorityRemoved`.
- **Design first:** add View booking and Undo priority to 07g, View session to 29d, and update the README rows (10b note) and DESIGN.md's Booking screen row.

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
- **Part 2 (choose, then lock; compact reasons):**
  - Design: 15 and 16 updated (compact rows, nothing chosen), 15b and 16b added, the "Choose, then lock" row added to DESIGN.md, and the README and index updated.
  - App: `OptionCard` takes `compact`; `ChoiceHeader`, `ChosenCard`, `Fold` and `ChoiceGroup` are in `option-card`, along with the fold motion (`FadeIn` 200, `FadeOut` 150 with `ReduceMotion.Never`, and `LinearTransition` 200, which reduce motion drops). The 30pt `xs` tile and `PatientIcon` sizes are added. Mark Priority and Cancel use `ChoiceGroup`, and Cancel starts with no reason. New Booking's patient and doctor use `ChoiceHeader` and `ChosenCard` with `Fold`. The captions and help strings are removed.
  - Checked in the simulator: 16 and 15 before choosing match the designs. The folded state and the motion weren't checked (no taps from this session); they are in `TODO.md`.
- **Part 3 (View, Undo priority, Session settings):**
  - Backend: `20261115120000_clear_priority.sql` (`clear_priority`), with tests for token order, the event log, refusal without a priority, and display.
  - Design: 07g (View booking) and 29d (Session settings) updated; README and DESIGN.md rows updated.
  - App: `RowMenu` takes `RowMenuActions` (`onUndoCheckIn`, `onUndoPriority`) and lists View booking first, then Undo priority in place of Mark priority on a priority row. `SessionMenu` starts with Session settings. Booking's primary is Undo Priority for a priority booking. `clearPriority` and the `ZapOff` and `SlidersHorizontal` icons are added.
  - Formatting: a stray default-width Prettier run had rewrapped the Part 2 files in commit a409d5a. They are restored to the repo's hand formatting, with only the intended edits.
  - Not checked by Claude: the menus open, Undo priority and Session settings (no taps from this session). They are in `TODO.md`.

