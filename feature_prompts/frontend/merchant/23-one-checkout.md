# 23 · One Checkout for finishing a visit

Status: done
Scope: frontend (merchant)

Builds on plan 19 (My Queue, the doctor's note), plan 20 (Checkout 17, Booking 10) and plans 21 and 22 (one Session Board, the row ⋮). Branch `plan-23-one-checkout`, made from `plan-22-booking-slip-and-row-menu` because that PR isn't merged yet.

## Goal

Every way a visit ends goes through the same Checkout: the doctor's note, the fee due and Book follow-up. It opens as a sheet over the queue, so it costs no more taps than today's confirm sheet. A tab also stays highlighted when you add a new patient in the middle of a booking.

## Decisions

The user reported (16 Nov) that Call Next marks the patient done without a checkout, that Checkout should let the doctor add notes, and asked whether Done should be Checkout. They also asked for a consistent workflow across the app, and noted that tabs light up on the wrong screen. Review page: https://claude.ai/code/artifact/11b9a8ce-2cac-4386-ba50-2af979e96ec5. The user chose every recommended option.

**Audit (before):** two ways of finishing go through Checkout (17): Checkout on Now serving (board and Today card), and Booking (10) with the doctor. Three mark the patient done from the confirm sheet and skip the fee and follow-up: Call Next on the board dock and Today cards, the doctor's Done, and the doctor's Call Next.

**The rule:** every finish is called **Checkout** and opens the **Checkout sheet** (17).
- **Now serving (staff), Now seeing (doctor) and Booking (10):** the button reads **Checkout** (the doctor's "Done" is renamed) and opens the sheet.
- **Call Next** with someone still with the doctor (board dock, My Queue dock, Today card row) opens the same sheet in *call next* mode. With nobody to finish, Call Next calls straight away, as today.
- `CallNextConfirm` (08d, 08e) is removed: Checkout is the confirmation. ConfirmSheet stays for End Session, Reschedule and the other confirmations.

**The Checkout sheet (17, updated; 17b new):**
- **Presentation:** a native form sheet (`presentation: "formSheet"`, a 0.92 detent, grabber visible) on the `booking/[appointment]/checkout` route in every stack. The queue stays behind it, and swiping down cancels. It's still one route per stack, so the links don't change.
- **Title:** "Checkout token 3?". In call next mode, the subtitle is "Then token 4 is called".
- **Patient row:** the NOW stub, the name, and "35 F · with you 14 min" for the doctor or "35 F · Dr Ravi Kumar" for staff.
- **Doctor's note:**
  - The session's own doctor edits it in a textarea (up to 2000 characters, the note limit), prefilled from what was typed in Now seeing.
  - Everyone else sees it read-only on `selected-fill`, or not at all when they can't read notes (as today).
  - An empty note shows the doctor the butter "No note for {name}" warning, as 08e does now.
- **Fee** card (Due) when the doctor has a fee, and the **Book follow-up** switch with its date strip and sessions, both as 17 is today.
- **Next row** (call next mode only): the next token, name, age and gender, and a peach "Next" pill.
- **Buttons:**
  - The primary reads "Checkout", "Checkout and Book Follow-up", "Checkout · Call 4" or "Checkout, Book · Call 4".
  - The tonal secondary is "Not yet".
  - The action ignores taps for 250ms, as ConfirmSheet does.
- **On confirm:**
  1. The doctor's note is saved (`note_save`) if it changed.
  2. In call next mode, `call_next(p_session, p_finish_current := true)`; otherwise `mark_done`.
  3. The follow-up is booked with `p_follow_up_of`, as 17 does today. A follow-up that fails after the visit closed keeps today's "followUpFailed" retry state.
  4. The toast says "3 done · 4 called" or "Checked out", plus "Follow-up booked".

**The note draft:** what the doctor types in Now seeing is kept in a small Zustand store, `useNoteDraft` (`src/stores/note-draft.ts`), keyed by appointment id. It isn't persisted and holds no patient data beyond the note text in memory. The sheet reads and edits the same draft, and it's cleared after Checkout. This replaces BoardScreen's local `noteText`.

**Tabs:** New Booking's "New patient" pushes `/patients/new`, which belongs to the Patients tab, so Patients lights up in the middle of a booking.
- Each stack that has New Booking gets its own `new-patient` route rendering the same `PatientForm`:
  - `/today/new-patient`;
  - `/bookings/new-patient`;
  - `${base}/new-patient` for the board stacks (Schedule, Queue, Staff → doctor);
  - Patients keeps `/patients/new`.
- `BookingForm` builds the path from its `root`, and `PatientForm`'s `then` allow-list (RETURN_PATHS) accepts these paths. Save returns to the booking in the same tab.
- The Today | My queue switch for owner-doctors stays inside Today (06c), on purpose.

**Skills (user asked):**
- apple-design: one name for one action (Familiarity); no path skips the fee or follow-up (Purpose); a sheet for a scoped task keeps the queue behind it in view; a sub-task never moves you to another tab.
- emil-design-eng: Call Next happens 40–60 times a day, so the sheet costs the same taps as the confirm sheet it replaces. No added motion beyond the native sheet.

## Out of scope

- A separate "with the doctor → at the desk" status. Checkout stays one step.
- Collecting or recording payment. The fee is still shown only as due.
- Changing End Session (18), Not Here, or the row ⋮ menu.

## Steps

### 1. Design first
- **17:** update to the sheet, with the staff view (read-only note, fee, follow-up on).
- **17b (new):** the Checkout sheet from Call Next, as the doctor sees it: editable note, fee, follow-up off, the Next row, and "Checkout · Call 4".
- **08 and 08f:** Done becomes Checkout.
- **08d and 08e:** retired. Their note warning moves into 17b's empty-note state.
- **DESIGN.md:** the Rules line on finishing ("every finish uses it…") becomes "every finish is Checkout: the Checkout sheet (17) is its confirmation; Call Next with someone with the doctor opens it in call next mode".
- Update the README and the index.

### 2. Note draft and the Checkout sheet
- Add `src/stores/note-draft.ts`.
- `CheckoutVisit` (`src/components/booking/checkout-visit.tsx`) takes the call next mode from `?next=1`, and gains the editable note for the session's doctor, the Next row and the new button labels. Its submit order is as above.
- Set `presentation: "formSheet"`, `sheetAllowedDetents: [0.92]` and `sheetGrabberVisible: true` on the checkout route in the six stack layouts (Today, Bookings, Patients, and the Schedule, Queue and Staff → doctor boards). Read the Expo Router v58 Stack docs first.
- Typecheck.

### 3. Every finish opens it
- `BoardScreen`: Now seeing's Done becomes Checkout (push `${paths.bookingRoot}/${id}/checkout`). Call Next with someone with the doctor pushes `…/checkout?next=1`.
- `TodayCard`: Call Next with someone with the doctor pushes `/today/booking/${id}/checkout?next=1`.
- `NowSeeing` writes to `useNoteDraft`.
- Remove `CallNextConfirm`, its strings (`confirm.markedDone`, `doneAndCall`, `callWithoutNote`, `doneWithoutNote`, `doneOnly`, `notYet` where unused) and `myQueue.done`, after checking each one's use.

### 4. New Patient stays in the tab
- Add the `new-patient` routes.
- Point `BookingForm`'s New patient (both buttons) at them.
- Widen `RETURN_PATHS`.

### 5. Check, then docs
In the simulator:
- as `ravi@`: My Queue → Call Next with someone with the doctor → the sheet, with the note carried over → Checkout · Call → the next patient is with the doctor;
- as `staff@`: board → Checkout → the sheet, with the note read-only;
- New Booking on Today → New patient: Today stays highlighted.

Compare with 17, 17b and 08. Then AGENTS.md, the design doc, the Result and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck` and `npm run i18n:check` pass. There's no backend change; `scripts/db-test.sh` still passes.
- Simulator screenshots compared with 17, 17b and 08.
- **Flows** (in `TODO.md` where they need taps):
  1. As the doctor: type a note, then Call Next. The sheet shows the note and "Checkout · Call 4". Confirm: 3 is done with the note saved, 4 is with the doctor, and the toast reads "3 done · 4 called".
  2. As the doctor with an empty note: the sheet warns "No note for …", and Checkout still works.
  3. As staff from the board dock: Call Next opens the sheet with the note read-only. Turn on follow-up and pick a session: 3 is done, the follow-up is booked, and 4 is called.
  4. Checkout from Now serving and from Booking (10): the same sheet without the Next row.
  5. Swipe the sheet down: nothing changes.
  6. Today card: Call Next with someone with the doctor opens the sheet in the Today tab.
  7. New Booking → New patient from Today, Bookings and a Session Board: the tab stays, and Save returns to the booking with the patient chosen.

## AGENTS.md updates

- **Flow decisions (Today and Session Board):** replace "Call Next finishes the current visit and calls the next (`call_next(p_finish_current)`); Checkout opens 17 for staff, owners and admins…; the doctor's Done keeps the confirm sheet" with:

  > "Every finish is Checkout: the Checkout sheet (17, a form sheet on the stack's checkout route) with the doctor's note (the session's doctor edits it, a `useNoteDraft` draft carried from Now seeing; others read it), the fee due and Book follow-up; Call Next with someone with the doctor opens it in call next mode (`?next=1`, `call_next(p_finish_current)`); with nobody to finish Call Next calls straight away"

  Also remove "only the doctor sees the note line and missing-note warning" from the Rules, and keep the rule that the doctor alone writes notes.
- **Design system → Rules:** "every finish uses it (the doctor's Done, Call Next with someone with the doctor; Checkout's confirmation is screen 17 …)" becomes "every finish is Checkout (17's sheet is its confirmation)".
- **Rules (navigation):** "A sub-task opens inside the current tab's stack; never push another tab's route (New Patient has a route in each stack)."

## Design document updates

- **Status table:** the Today and Session Board row, and the Appointment management row (one Checkout).
- **Routes:** the `new-patient` routes; checkout as a form sheet.
- **State:** the `useNoteDraft` store.
- `Last checked against`.

## Result

Built on `plan-23-one-checkout` (16 Nov 2026). No backend change.

- **Design:**
  - 17 is now the Checkout sheet (staff; follow-up on), and 17b (doctor, from Call Next) is new.
  - 08's Done is Checkout.
  - 08d and 08e are retired.
  - DESIGN.md has a "Checkout sheet" component row, and the Confirm sheet row no longer covers finishing.
  - The README and index are updated (79 screens).
- **App:**
  - `CheckoutVisit` is the form sheet: title, NOW row, the doctor's note (editable for the session's doctor, read-only for others), the no-note warning under the box, fee, follow-up, the Next row and the new labels in call next mode (`?next=1`). The action waits 250ms after the sheet opens, using a timer rather than `Date.now()` in render (React Compiler purity).
  - Call next mode refuses with `status_changed` when someone else is now with the doctor, so `call_next` never finishes the wrong visit.
  - `src/stores/note-draft.ts` (`useNoteDraft`, memory only) carries the note from Now seeing.
  - `CHECKOUT_SHEET` (`src/lib/sheet-options.ts`) is set on the checkout route in all six stacks.
  - The board, My Queue and Today's cards push the sheet; Now seeing's Done is Checkout. `CallNextConfirm` and its unused strings are removed.
  - New Patient: `NewPatientScreen` (`src/components/patient/new-patient-screen.tsx`) with a `new-patient` route in Today, Bookings and the three board stacks. `BookingForm` uses it, and `PatientForm` returns with `router.dismissTo`.
- **Checked in the simulator:**
  - As `ravi@`: My Queue shows Checkout. Call Next's sheet shows "Checkout token 7? / Then token 8 is called", "with you 78 min", the no-note warning, the fee, follow-up and the Next row. Fixed after checking: the warning sat above the note but said "Write it above", so it moved under the box.
  - As `staff@`: the board's Checkout sheet (doctor's name, fee, follow-up, Checkout / Not yet).
- **Not checked by Claude** (the simulator can't be tapped from this session): confirming a checkout, typing a note, swipe to dismiss, and New Patient keeping the tab. They are in `TODO.md`.

