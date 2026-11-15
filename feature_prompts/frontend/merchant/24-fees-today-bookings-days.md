# 24 · Fee per visit, short Today cards, a flat Bookings list, and other days on Today

Status: done
Scope: frontend (merchant), with a backend migration

Builds on plan 16 (fee per doctor, New Booking), plans 17 and 21 (Bookings 28, the board for any day) and plan 23 (the Checkout sheet). Branch `plan-24-fees-today-bookings-days`, from `main`.

## Goal

1. Staff can change the fee for one visit wherever it's shown.
2. Today shows every session at a glance.
3. Bookings search results say whose booking each row is.
4. Staff can look at sessions on other days.

## Decisions

The user asked (16 Nov) for these four changes. The review page is https://claude.ai/code/artifact/85c6c28a-9e0e-46c2-8ed8-b0dc5083b884; the user chose option A for all four.

**1 · Fee per visit (schema change approved by choosing 1A)**
- **Column:** `appointments.fee integer null check (fee between 0 and 100000)`, in whole rupees, like `doctors.consultation_fee`. `null` means no fee.
- **New bookings:** a `before insert` trigger sets `fee` to the doctor's `consultation_fee` when it isn't given. `reschedule_appointment` copies the old booking's `fee` to the new one.
- **Existing rows:** backfilled from their doctor's current fee.
- **New RPC** `set_fee(p_appointment uuid, p_fee integer)`, written like `clear_priority`:
  - `private.open_appointment` with `private.staff_roles()` and the `queue` rate limit;
  - allowed for `booked`, `checked_in`, `in_consultation`, `skipped` and `completed`, so the desk can adjust it after the visit;
  - a `null` fee means no fee; values outside 0–100000 return `invalid_fee`;
  - logged as `log_event(…, 'set_fee', actor, p_fee::text)`;
  - tests cover the default, the reschedule copy, editing, the refused statuses and the display role.
- **Reads:** `useBooking`, the board select and the day bookings select add `fee`. Everything that showed the doctor's fee now shows the visit's `fee`.
- **Where it's edited:**
  - **One `FeeCard`** on New Booking (12), Booking (10) and Checkout (17), identical:
    - **At rest:** "OPD Consultation · ₹400", "Collect at the desk", a Due badge, and an explicit **Edit** link (small, `strong`). Tapping the amount does nothing (apple-design: never hide editing).
    - **Editing:** a ₹ field (Latin digits; Devanagari digits converted; the same Input as 20b), the hint "Dr Ravi's fee ₹400", chips "Free" and "₹400", and "Reset to ₹400" when the value differs from the doctor's fee. No motion: the field swaps in place.
  - **Checkout sheet (17):** the edited value is saved with `set_fee` before checkout.
  - **Booking (10):** there's no save button on the screen, so the editing card adds Save and Cancel.
  - **New Booking (12):** the fee card becomes editable before Book, and `set_fee` is called after `book_appointment` when it changed.
  - A visit with no fee shows "Add fee" (tonal, small) on 10 and 17.
  - The doctor's fee on 20b stays the default.
- **Who:** staff, owners and admins. The doctor sees the fee read-only.

**2 · Today: short cards that expand (06 updated). Revised with apple-design and emil-design-eng (user, 16 Nov): https://claude.ai/code/artifact/30e8453a-d210-4c85-81f2-127208a5f21c**
- **Collapsed card** (`SessionCard` look, with status edge):
  - first line: specialty tile, doctor name, part and times, status chip;
  - second line: the NOW stub with the name of who's with the doctor, "N waiting · N done" and a chevron;
  - upcoming sessions show "N booked" instead;
  - **one button, the next step**, as on the dock: Call Next (it opens the Checkout sheet when someone is with the doctor), Start or Resume. Call Next happens 40–60 times a day, so it never sits behind expanding (emil-design-eng).
  - The short card uses the same look as Schedule's session card (29, 20d): status edge, part or specialty tile, times and status badge.
- **Tap to expand:** the card opens in place into today's content (progress bar, the next two in line with their buttons and ⋮, then Walk In, Check In, Pause and Session Board). **Several cards can stay open**: opening one never closes another (apple-design, Agency). The open ids are kept for the app session in memory. A live session opens by itself the first time when it's the only live one.
- Expanding uses a Reanimated height-free reveal: the content fades in (200ms, ease-out) and the list moves with `LinearTransition`. Reduce motion keeps the fade.
- The open ids live in the screen's state (a Zustand store, `useTodayOpen`), never in a recycled cell, and are passed through `extraData`, as the FlashList rules require.

**3 · Bookings (28): one flat list**
- No session headers and no "Show all N".
- Each row is the existing `BookingRow` plus a second line: a small specialty tile (18pt), the doctor's name, and the part with its start time (`Dr Ravi Kumar · Morning 10:00`).
- Sorted by session start time, then token. The doctor chips, date strip and search are unchanged. `getItemType` is no longer needed (one item type).
- **The same row everywhere doctors are mixed:** `BookingRow` takes `showDoctor`. Bookings (28) and a patient's visits (19) use it; single-session lists (the boards, My Queue) don't.

**4 · Other days on Today (06d new)**
- **Date strip:** a `DateChipStrip` under the Today header, from 7 days back to the booking window, with Today selected. Past chips are muted, as on 29.
  - The header title stays "Today" on today. Another day shows "Sessions · Mon 16 Nov", so the screen never claims to be today. Opening the tab always starts on today.
  - The status filter chips and search apply to the chosen day.
- **Another day:** that day's sessions as short cards with the date in the second line and "N booked of N →". A tap opens the Session Board for that session (`/today/session/[id]`, which already shows upcoming 07e and history 07d). Nothing else on those cards is actionable.
- For every role with Today: staff, owners and admins.
- **Data:** `useDaySessions(hospitalId, day)`, the board select for one date, with query key `["today-board", "day", day]` so today's invalidations refresh it too. Today keeps `useTodayBoard`.

**Skills:**
- apple-design:
  - one fee per visit is the user's mental model;
  - progressive disclosure (short cards, expand for detail) fits Simplicity;
  - each row names its doctor (no context lost on scroll);
  - date strips match Schedule and Bookings (Familiarity).
- emil-design-eng:
  - expand is occasional, so a short fade is fine;
  - no motion on the date strip or the list.

## Out of scope

- Recording payments (paid, unpaid, mode). The fee stays "Due".
- Discounts as a separate concept: changing the amount covers them.
- Actions on other days' cards beyond opening the board.
- The doctor's Schedule tab (it already has days).

## Steps

### 1. Design first
- **10, 12, 17:** the editable fee (17 with the field open).
- **06:** short cards, one expanded.
- **06d (new):** another day selected.
- **28:** the flat list.
- **DESIGN.md:** rows for "Fee per visit", "Session card, short" and "Bookings row with doctor".
- Update the README and the index.

### 2. Backend
- Migration with the column, backfill, trigger, `reschedule_appointment` copy, `set_fee` and grants.
- Tests in `05_booking_queue.sql`.
- `supabase db push --linked`, `scripts/db-test.sh`, then generate the types.

### 3. Fee in the app
- Add `fee` to the selects and a `setFee` helper.
- Build a `FeeCard` with edit mode (in `booking-form.tsx`, where `FeeCard` lives, or move it to `src/components/booking/fee-card.tsx`).
- Use it on 17, 10 and 12.

### 4. Today short cards and other days
- `TodayCard` gets `collapsed` / `onToggle`.
- `TodayScreen` gets the date strip, `useDaySessions` and the expanded id.

### 5. Bookings flat list
- In `bookings-screen.tsx`, flatten the items.
- Add the doctor line to `BookingRow` (or a `BookingRow` prop).

### 6. Check, then docs
In the simulator as `staff@`:
- Today collapsed and expanded;
- another day, then tapping a session;
- Bookings search "sun";
- Checkout and Booking with the fee edited.

Compare with the designs, then update AGENTS.md, the design doc, the Result and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` pass.
- Simulator screenshots compared with 06, 06d, 28, 10 and 17.
- **Flows** (in `TODO.md` where they need taps):
  1. Edit the fee on a Booking to ₹0: Checkout shows ₹0. A new booking starts at the doctor's fee. Rescheduling keeps the edited fee.
  2. Edit the fee on New Booking, then Book: the Booking shows it.
  3. Today: cards are short, a tap expands one and closes the other, and the buttons on the expanded card work.
  4. Today → Mon: that day's sessions; a tap opens the upcoming board. Today → a past day opens the history.
  5. Bookings: search "sun" → a flat list, each row naming its doctor and session.

## AGENTS.md updates

- **Flow decisions (booking):** replace "Optional fee per doctor (`consultation_fee`, ₹, edited on 20b); nothing about payment is recorded" with:

  > "Each booking has its own fee (`appointments.fee`, ₹), starting at the doctor's fee (`consultation_fee`, edited on 20b) and changed per visit with `set_fee` on Checkout, Booking (10) and New Booking; nothing about payment is recorded"
- **Today/board flow:** "Today: short session cards that expand one at a time; a date strip (7 days back to the booking window) shows other days' sessions, which open their board."
- **Bookings (28):** a flat list where each row names its doctor and session.

## Design document updates

- **Data model:** `appointments.fee`; **public functions:** `set_fee`.
- **Status table:** the Booking, Today and Bookings rows.
- `Last checked against`.

## Result

Built on `plan-24-fees-today-bookings-days` (16 Nov 2026).

- **Design:**
  - 06 (short cards, one open), 10, 12, 17, 17b and 28 are updated; 06d (another day) and 17c (fee being edited) are new.
  - DESIGN.md has rows for "Fee card", "Session card, short" (with the chevron rule: down/up opens here, right opens another screen) and "Booking row with doctor".
- **Backend:** `20261116090000_fee_per_visit.sql` adds `appointments.fee` (backfilled), a default-fee trigger, reschedule copying the fee, and `set_fee` with grants. Tests in 05 (103 passing); all 7 test files pass. Types regenerated.
- **App:**
  - **Fee:** `FeeCard` (`src/components/booking/fee-card.tsx`) on New Booking (form), Booking (save) and Checkout (form, Due), plus `setFee`.
  - **Today:** `SessionCard short`; `TodayCard` short or open with the next step and a turning chevron; `useTodayOpen`; `TodayScreen` gets the date strip and `useDaySessions`, and another day's title is "Sessions" with the date.
  - **Lists:** Bookings is a flat list with `BookingRow`'s doctor line, and a patient's visits show the doctor tile (new `mini` tile size).
  - Unused strings are removed.
- **Checked in the simulator** as `staff@`: Today's short cards (Call Next, NOW, chevrons), the flat Bookings list with doctor lines, and the Checkout sheet with ₹400 and Edit.
- **Not checked by Claude** (no taps from this session): opening cards, other days, and editing and saving a fee. They are in `TODO.md`.
- **Follow-up (user, 16 Nov): other-day cards showed › instead of ⌄/⌃.** The user chose option A (https://claude.ai/code/artifact/5423e4fb-a46a-457c-87ae-aee2b2a5a1cd): every card on Today opens in place, whatever its day. Other days and today's ended sessions are read-only when open: progress, the first two bookings by token (past: visits with outcomes; tap → Booking) and Session Board. 06d and DESIGN.md are updated. Not tapped through in the simulator; it's in `TODO.md`.
- **Fix (user, 16 Nov): pressing the Today tab now shows today.** The picked day moved into `useTodayOpen` (`day`, `resetDay`), and the Today tab's `tabPress` resets it, which also scrolls the strip back (`scrollNonce`). Not tapped in the simulator; it's in `TODO.md`.
- **Follow-up (user, 16 Nov): the session's part wasn't clear on the doctor's session cards.** The user chose option A (https://claude.ai/code/artifact/bf7488b7-bf21-4198-873e-263263e8bca9): a part tag (`PartTag` in `person-icon`, with the same icons and tones as `SessionTile`) on its own line, then the times and chamber. It's on Today's cards (every day) and the Session Board card, through `SessionCard part`. DESIGN.md has a "Part tag" row, and 06 and 06d are updated. Checked in the simulator: Today and the Session Board show "☀ Morning 10:00 – 23:00".
- **Follow-up (user, 16 Nov): the token stub on Booking (10) was half the ticket's height.** The user chose option A (https://claude.ai/code/artifact/15186454-ec59-4715-923c-8a0f67d86688): the stub stretches to the full height of the ticket's upper half (`self-stretch`, details centred), as both skills recommended. 10–10d and DESIGN.md are updated. Checked in the simulator on a done booking.
- **Follow-up (user, 16 Nov): Bookings rows' stub didn't fill the card.**
  - One rule now (DESIGN.md "Token stub in a row card"): in every list row card that leads with a token stub, the stub runs the card's full height. That covers Bookings 28 (`BookingRow`, restructured so the name, caption and badge sit above the doctor line), queue rows (`QueueRow`: board, My Queue, Today's cards) and a patient's visits (19). The Booking ticket (10) already did. Stubs inside summary cards (15, 16, 17) keep their size.
  - Design 28 is updated.
  - Checked in the simulator on Bookings. Queue rows and visits weren't seen (below the fold); they are in `TODO.md`.
- **Follow-up (user, 16 Nov): the part icon on booking rows, consistent across the app.** The user chose option A (https://claude.ai/code/artifact/4a093d23-df77-4f7a-9c26-be24df2a1f13): a small icon in the part's colour, no pill.
  - One `PartIcon` (in `person-icon`) replaces four copies of a part-icon map, which used three different colours (session options, Walk In, Schedule rows, day session cards).
  - Added to: Bookings rows, a patient's visits, the Booking ticket's part line, Cancel's and Reschedule's session line (instead of a clock) and the board's "Other sessions today".
  - DESIGN.md has a "Part icon, everywhere" rule, and design 28 is updated.
  - Checked in the simulator: Bookings rows and the Booking ticket.
- **Follow-up (user, 16 Nov): one look for Morning, Afternoon and Evening across the app.** Approved (https://claude.ai/code/artifact/1d84b9ec-6341-4500-9b16-1c3c314e7424): the Part tag pill everywhere, replacing the bare coloured icon from the previous follow-up.
  - `PartTag` takes `size` (`md` regular, `sm` small).
  - Regular on session cards, session options (12, 12b, 12d, 17), Schedule's weekly rows and day cards without a tile. Small on Bookings rows, the Booking ticket, Cancel and Reschedule (with the new `sessionWhen`: day and times without the part), a patient's visits and "Other sessions today".
  - `PartIcon` is removed. Schedule's round part tiles stay.
  - DESIGN.md's "Part tag, everywhere" replaces "Part icon, everywhere", and design 28 is updated.
  - Checked in the simulator: Bookings rows and the Booking ticket.
- **Follow-up (user, 16 Nov): Bookings rows don't need the session time.** The doctor line is now the doctor's name and the small Part tag. Design 28 and DESIGN.md are updated.
- **Follow-up (user, 16 Nov): the Bookings row, reviewed with both skills.**
  - Findings: Priority was plain text (it breaks the clinical warnings rule); three coloured shapes per row; the tag sat in a different place on each row.
  - Alternatives: https://claude.ai/code/artifact/e8edf8c7-d805-4704-895a-1316348ca611. The user chose B.
  - The layout: name, age with a rose ★ Priority, and the doctor on the left; the status badge over the small Part tag on the right. No doctor tile.
  - `BookingRow` and a patient's visits share it. DESIGN.md's "Booking row" and design 28 are updated.
  - Checked in the simulator on Bookings.
- **Follow-up (user, 16 Nov): no colour fill on Morning, Afternoon and Evening.** The part tags reused status and identity colours (Morning was butter, as Checked In and Waiting are). Option A (https://claude.ai/code/artifact/f4c8ad03-f9bd-485d-a82b-125ccf9f6e3b), as both skills recommend: one neutral pill (`bg-neutral`, `text-neutral-foreground`) for every part, with only the icon tinted. It's a single change in `PartTag`, so it applies everywhere. Schedule's round tiles keep their tones. DESIGN.md and designs 06, 06d and 28 are updated. Checked in the simulator: Bookings and Today.
- **Fix (user, 16 Nov): the part tag and badge alignment on Bookings rows.** `PartTag` had `self-start`, and badges align to the start by default, so in the right column a wider badge (Checked In) left the tag, and a narrower one (Done), out of line. `PartTag` no longer sets its own alignment, and the badge sits in a wrapper, so both are flush right on Bookings and a patient's visits. Checked in the simulator.
- **Follow-up (user, 16 Nov): completed bookings weren't shown during a session.** The live board and My Queue listed only who was still to be seen. The user chose option A (https://claude.ai/code/artifact/11d1235f-356d-4485-a227-b13b919a18bb):
  - The board has a folded "Done today · N" section under Next in line: finished visits, latest first, with times and status; tap → Booking.
  - Today's open card has a "N done today ›" link that opens the board with the section open (`?done=1`).
  - DESIGN.md has a "Done today" row. Design 07's image isn't redrawn; that's left for a design pass.
- **Follow-up (user, 16 Nov): every tab press goes to today.** `useTabResets` (`src/stores/tab-resets.ts`) counts each tab's presses. Today, Bookings and Schedule show today again when it changes, and scroll their strip back. This replaces Today's own reset. DESIGN.md has a "Tabs show today" row.
- **Follow-up (user, 16 Nov): Done today fixes.**
  - Removed the link on Today's card (not needed).
  - The section didn't appear: every finished row had the same list key (`"doneRow"`), and the open state wasn't in `extraData`. Both are fixed: rows are keyed `done-<id>`.
  - The heading now matches Next in line ("Done today" on the left, "8 visits ⌄" on the right, no card).
  - Checked in the simulator on Dr Ravi's live board.
- **Follow-up (user, 16 Nov): token stub colour consistent everywhere.** Peach NOW while with the doctor, tint TOKEN otherwise. Bookings rows and a patient's visits now follow it; they showed a tint stub next to a "Now" badge. DESIGN.md has a "Token stub colour" row.

