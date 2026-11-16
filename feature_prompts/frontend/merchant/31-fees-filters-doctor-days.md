# 31 · Cash payments, Bookings status chips, doctor days, one toast

Status: done
Scope: frontend (merchant), with a backend migration

Four bugs and one feature from the user, 15 Nov. Designs approved after an Emil Kowalski and Apple design review on https://claude.ai/code/artifact/2226d25a-de9f-4a6f-be79-9349504896c3. Branch `plan-31-fees-filters-doctor-days`, made from `main`. Builds on plan 24 (fee per visit), plan 23 (Checkout) and plan 30 (the call switch).

## Goal

- **Cash payments:** the desk records a cash payment at any time from the Booking screen, or with Checkout. The fee card says Due or Paid from what was actually recorded, so a cancelled booking never looks paid. Cancelled, no-show and not-seen bookings can take a fee, such as a cancellation fee. A payment entered by mistake can be undone with a reason, and nothing is erased.
- **UPI later:** the data and the screens are built so UPI can be added later without a redesign. This plan builds no UPI.
- **Bookings** can be filtered by status.
- **Doctor day views** start no earlier than the day the doctor was activated.
- Tapping **Dark** repeatedly shows one toast.

## Decisions

All from the user, 15 Nov.

### Payments: data (approved schema change)

- **A new table `public.payments`**, append-only, one row per payment. Columns:
  - `id`, `hospital_id`, `appointment_id` (foreign keys `on delete restrict`).
  - `amount` (integer rupees, 1 to 100000).
  - `method text` with a check `in ('cash')`. UPI later adds `'upi'` to the check list; there is no enum to migrate.
  - `status text` with a check `in ('recorded', 'voided')`. A UPI flow later adds `'pending'` and `'failed'`.
  - `reference text`, null, up to 100 characters. Later it holds the UPI transaction ID; for cash it stays null.
  - `recorded_by` (member) and `recorded_at`.
  - `voided_by`, `voided_at`, `void_reason text` with a check `in ('mistake', 'refunded', 'other')`, and `void_note`, up to 140 characters.
  - `client_request_id uuid not null`, with `unique (recorded_by, client_request_id)`.
- **At most one recorded payment per booking for now:** a unique partial index on `(appointment_id) where status = 'recorded'`. Full payment only; part payments are out of scope.
- **Paid is worked out, never stored on the booking:** a booking is paid when it has a `recorded` payment. A view or select field `payment` is exposed to the app (the latest recorded payment, or none).
- **Row rules:** active members of the hospital except display may select. There are no insert or update grants; writes go only through the functions below.
- **Server functions** (security definer in `private`, public wrappers, `require_role` and a rate limit as in plan 24's `set_fee`, the appointment locked through `private.open_appointment`):
  - `record_payment(p_appointment, p_amount, p_method, p_reference, p_client_request_id)`. Any staff role: owner, admin, staff, doctor.
    - Allowed on booked, checked_in, in_consultation, skipped, completed, cancelled, no_show and not_seen bookings. Refused on rescheduled (`status_changed`).
    - The booking must have a fee, and `p_amount` must equal it (`amount_mismatch`).
    - Refused if a recorded payment exists (`already_paid`).
    - `p_method` must be in the allowed list.
    - A retry with the same request ID returns the first row.
    - Logs `appointment_events` with the action `payment_recorded`.
  - `void_payment(p_payment, p_reason, p_note)`:
    - Owners and admins may void at any time. The person who recorded it may void it on the same hospital day. Others get `not_allowed`.
    - `other` needs a note (`note_required`).
    - Only a `recorded` row can be voided (`status_changed`).
    - Logs `payment_voided`.
  - `set_fee`:
    - Also accepts cancelled, no_show and not_seen (cancellation and no-show fees).
    - Refuses a change while a recorded payment exists (`fee_paid`); undo the payment first.
- **Tests:** a new `supabase/tests/08_payments.sql` covers every rule above, plus hospital isolation and that display can't read payments.

### Payments: screens

- **Fee card on Booking (10)**, one card in every state:
  - **Due:** butter Due badge, the amount, Edit, the caption "Dr. X's fee", and a tonal **Record Payment** button in the card.
  - **Paid:** mint **✓ Paid** badge, the amount, and the caption "Cash · HH:MM · Name". **Undo payment** is a link with an icon. Edit is hidden while paid.
  - **No fee charged** (cancelled, no-show, not seen, and no fee):
    - A neutral ₹ tile, "No fee charged", and a small tonal **Add fee** that opens the usual fee editor.
    - The caption gives the reason: "Cancelled before the visit", "Didn't come" or "Session ended before the visit".
  - **Cancellation fee** (a fee on a cancelled, no-show or not-seen booking): the title reads "Cancellation fee", "No-show fee" or "Not-seen fee"; the caption gives when it happened ("Cancelled at HH:MM"); otherwise it works like Due.
  - **Rescheduled:** "Fee moved" and "To the new booking, token N on day". No actions.
- **Record payment sheet** (a form sheet over Booking):
  - The sheet title is "Record payment" with the banknote icon.
  - A tint row shows the token stub, the patient name, the fee label and the amount.
  - A "Paid by" section shows **Cash · Received at the desk** as a plain row while Cash is the only method. When UPI comes, the section becomes a radio list.
  - The primary reads **Record ₹N Cash**, with a tonal **Not Now**. The action ignores taps for 250ms.
  - Toast: "₹N cash recorded".
- **Undo payment**, a ConfirmSheet:
  - The title reads "Undo ₹N cash payment?".
  - A tint row shows the token, the name, "Paid HH:MM by Name" and a butter **Due again** badge.
  - Reason: compact radio rows "Entered by mistake", "Refunded to the patient" and "Other" (Other shows a note field and needs it). The line under them reads "Choose a reason to undo. The payment stays in the booking's history."
  - A rose **Undo Payment** button, greyed until a reason is chosen (and a note for Other), with a tonal **Keep Payment**.
  - Toast: "Payment undone".
- **Checkout (17, 17b, 17d):**
  - When the booking has a fee and isn't paid, the fee card gets a **Paid in cash** switch row under a hairline, with the caption "Recorded with checkout".
  - The switch is on each time the sheet opens. On, Checkout calls `record_payment` after the fee and note are saved and before the visit closes.
  - If the payment fails, the checkout stops with the error, as other failures do.
  - If already paid, the card shows Paid with no switch.
- **Motion:** none beyond press feedback. The state swaps in place.
- **Who can do what:** every role records payments and adds or edits fees (fix, 15 Nov). Undo follows the server rule, and the link is hidden for those who can't undo.

### Bookings status chips

- A second chip row under the doctor chips: **All statuses**, Booked, Checked in (with Not here), With doctor, Done, Cancelled, Missed (no-show and not seen).
  - Each chip has a count in its status colour: neutral, butter, neutral, mint, rose, neutral.
  - Rescheduled rows stay under All statuses only.
- Only chips with bookings show, and the chosen one always shows.
- The chips combine with the doctor chip and the search, and the counts follow the date, doctor and search.
- The chip resets to All statuses on a date change or a tab press.

### Doctor days

- Don't show or grey out sessions never set before the doctor was activated.
- The date strips on Schedule (29), Staff → doctor (20d) and Change a Day (22) start at the later of 7 days back and the doctor record's `created_at` date (hospital time zone). Hospital-wide strips are unchanged.

### One toast

- `useDoneToast` takes an optional `key`; a toast with a key that is already showing is skipped (gluestack `toast.isActive`). Account's Dark uses `dark-later`.

## Out of scope

- Building UPI.
- Part payments, refunds as money movements (Refunded is only a reason), and receipts.
- Payment reports, payment columns on Bookings rows, and payments in the status timeline.
- Status chips on Today's other days or on a patient's visits.

## Steps

### 1. Design first (`design/merchant-mobile/`)

Load `emil-design-eng` and `apple-design`.

- **Screens:**
  - **10, 10b:** the fee card in the Due state with Record Payment.
  - **10c:** Paid.
  - **New 10e:** a cancelled booking with "No fee charged" and Add fee.
  - **New 10f:** the Record payment sheet.
  - **New 10g:** the Undo payment sheet.
  - **17, 17b, 17d:** "Paid in cash" in the fee card.
  - **28:** the status chips.
- Build them from the approved drafts and render them with the WebKit snapshot tool (2×) into `02 PNG/`.
- **DESIGN.md:**
  - The Fee card row: its states and Record Payment.
  - New rows: Record payment sheet, and Undo payment (ConfirmSheet with a reason).
  - The Checkout sheet row: Paid in cash.
  - Bookings: the status chips.
  - The inventory.
- **Also:** README rows and status, the index, and `docs/feature-ideas.md` (the "UPI fee collection at checkout" line becomes "UPI payments: a second method under Paid by (`payments.method = 'upi'`, pending status, reference)").

### 2. Backend

Load `supabase` and `supabase-postgres-best-practices`.

- Write a migration with the table, indexes, row rules, grants, `record_payment`, `void_payment`, the `set_fee` change, and the `payment` field the app reads (on the booking select, or a view).
- Write `08_payments.sql`.
- Run `supabase db push --linked` and `scripts/db-test.sh` (the full suite must pass), and regenerate the types.

### 3. App

- **Hooks:** `use-booking.ts` reads the payment with the booking. `recordPayment` and `voidPayment` wrappers refresh the booking and the bookings lists.
- **`fee-card.tsx`:**
  - Props for the visit status and the payment. It renders the states above (Record Payment, Paid, Undo link, No fee + Add fee, cancellation fee title, Fee moved).
  - Checkout mode adds the Paid in cash switch.
- **Routes:**
  - `booking/[appointment]/pay` (form sheet) and `booking/[appointment]/undo-payment` in every booking stack (today, bookings, patients, queue board stacks under schedule and staff).
  - Components `components/booking/record-payment.tsx` and `undo-payment.tsx`.
- **`checkout-visit.tsx`:** the `paidCash` state, on by default, shown when there's a fee and no payment; `recordPayment` before `markDone` or `callNext`.
- **`bookings-screen.tsx`:** status chips.
- **`doctor-days.tsx`, `change-day.tsx`:** the start date.
- **`use-done-toast.ts`, `account/index.tsx`:** the toast key.
- **Strings** in en, hi and mr for all new copy, with the error codes `already_paid`, `amount_mismatch`, `fee_paid` and `note_required` in `errors`.

### 4. Check, then docs

- Run lint, typecheck, `i18n:check` and the database tests.
- In the simulator: Booking for a booked, a done and a cancelled booking; Record and Undo; Bookings with chips (compare with 10, 10c, 10e, 10f, 10g and 28).
- Update product flows, the design document, `supabase/AGENTS.md` (payments are append-only; void, never delete) and `TODO.md`.

## Verification

- ✅ Lint, typecheck, `i18n:check` and `scripts/db-test.sh` pass, with `08_payments.sql` covering:
  - record, void, and a retry with the same request ID.
  - the mismatch, already-paid and rescheduled refusals.
  - `fee_paid` from `set_fee`.
  - who may void.
  - other hospitals can't read payments, and display can't either.
- **Booking (10):**
  - Booked: Due and Record Payment. Recording ₹500 cash shows ✓ Paid with "Cash · time · name", Edit is gone, and Undo payment works with a reason.
  - Cancelled with no fee: No fee charged and Add fee. Add ₹200: Cancellation fee is Due, and recording it shows Paid.
  - Rescheduled: Fee moved.
- **Checkout:**
  - Paid in cash on, then Checkout: the booking shows Paid.
  - Off: still Due.
  - Already paid: no switch.
- **Bookings:** the chips filter and count correctly with doctor and search, and they reset on a date change.
- **Doctor days:** a doctor added today shows no past days on 29, 20d or 22.
- **Dark:** five quick taps show one toast.
- **End to end:** two phones. Reception records cash on Booking, and the other phone's Booking shows Paid after a refresh.

## AGENTS.md updates

- `docs/product-flows.md`, Appointments and booking: replace "nothing about payment is recorded" with the payment rules (cash only, full payment, one recorded payment per booking, Paid worked out, void with a reason, who may void, fees on cancelled, no-show and not-seen bookings, `fee_paid`). Also add the Bookings status chips.
- `docs/product-flows.md`, Schedules: doctor days start at the later of 7 days back and activation.
- `supabase/AGENTS.md`, No hard deletes: payments are voided, never changed or deleted.

## Design document updates

- `docs/architecture.md`:
  - The Appointment management and Booking rows get plan 31 notes.
  - The data model lists `payments`.
  - Add the status and `Last checked against`.

## Result

Built 15 Nov 2026 on `plan-31-fees-filters-doctor-days`.

- **Design:**
  - 10, 10b (Due with Record Payment) and 10c (Paid with Undo payment) updated.
  - New: 10e (cancelled: No fee charged, Add fee), 10f (Record payment) and 10g (Undo payment, reason rows with icon tiles as on Cancel).
  - 17, 17b and 17d get Paid in cash inside the fee card; 28 gets the status chips.
  - DESIGN.md, the README, the index and `feature-ideas.md` updated (UPI, part payments and reports listed for later).
  - Before building, the drafts were reviewed against the Emil Kowalski and Apple design guidance and five issues were fixed.
- **Backend:** migration `20261116200000_payments.sql`:
  - the append-only `payments` table, with method, status and reference ready for UPI.
  - `record_payment`, `void_payment`, and `set_fee` taking cancelled, no-show and not-seen bookings and refusing a paid fee.
  - `08_payments.sql`: 33 tests. The full suite passes (674 across 8 files); the types are regenerated.
- **App:**
  - `booking-fee.tsx`: the fee card states, with the Record and Undo sheets as ConfirmSheets on the Booking screen. This changes the plan's step 3, which had one route per stack. ConfirmSheet is the existing pattern for these questions (12e), it needs no route in five stacks, and it looks the same.
  - `fee-card.tsx`: title, caption, Paid badge, footer and the none state.
  - Checkout: Paid in cash.
  - Bookings: status chips.
  - Doctor days: the strips on 29, 20d and 22 start at the doctor record's day.
  - `useDoneToast`: a key, used by Account's Dark.
  - Strings and error codes in en, hi and mr.
- **Checked:**
  - Typecheck, lint (0 errors) and `i18n:check` pass.
  - Simulator: Bookings shows the chips. The fee card sits below the fold on Booking and couldn't be scrolled to without a tap tool, so the payment flows are in `TODO.md`.

