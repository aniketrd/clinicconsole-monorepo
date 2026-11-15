# 25 · Session controls: one control row, Pause↔Resume in place, and safe session actions

Status: done
Scope: frontend (merchant), with a backend migration

Builds on plan 18 (Today and the Session Board), plan 21 (the dock rule, My Queue as the board), plan 23 (Checkout) and plan 24 (short Today cards). Branch `plan-25-session-controls`, made from plan 24's branch.

## Goal

The session controls look and behave the same on Today's cards, the Session Board and My Queue: one row of four in a fixed order. Pause and Resume flip in one slot, and cards never move when their status changes. The server refuses session actions that would lose a visit.

## Decisions

Raised by the user on 16 Nov:
- Pause and Resume replaced Call Next or Check In instead of each other.
- Cards moved after a status change.
- A session could be paused while a patient was with the doctor.

Reviewed with apple-design and emil-design-eng. The review pages:
- https://claude.ai/code/artifact/d2c7c659-5339-4d38-b7ed-f78ce1200d69 (controls and edge cases)
- https://claude.ai/code/artifact/e6bc5540-ee84-486e-9372-e73570a207b2 (one control row)

The user chose the recommended options throughout.

**One control row (all three places).**
- `SessionControls` (in `src/components/queue/`): **Walk In · Check In · Pause/Resume · End**, in that order. Each button has the icon above a short label, tonal, at least 48pt tall. End is rose (`destructive`) and opens End Session (18), the confirmation.
- The board dock (07) and My Queue (08) render it under the primary. Today's open card (06) renders the same component.
- **Session Board** leaves the row. On Today's open card it becomes a link at the foot: "Open Session Board ›", `strong`, at least 44pt.
- **The primary says the next thing that happens** (user, 16 Nov). It's the small outline button on the short card and the big dock button, always in the same place:
  - **Checkout** while a patient is with the doctor. It opens the Checkout sheet, which in call next mode reads "Checkout · Call 8" when someone is waiting, so checking out and calling the next patient is still one tap. The dock's subtitle reads "Token 8 · then token 11".
  - **Call Next** when nobody is with the doctor. It greys while paused or when nobody is checked in.
  - **Start** before the session starts.
  - This fixes checking out a session's last patient from Today: the short card had a NOW row but no Checkout.
- **Pause and Resume share the third slot.** Pause becomes Resume (Play icon) while paused, and back. No motion: press feedback only.
- This replaces the plan 21 dock rule ("the primary is the next step: Start, Call Next, Resume"). The primary is now Start or Call Next; Resume lives in Pause's slot.

**Cards stay put.** `sortSessions` orders by start time, then by the doctor's name, never by status. The Live, Paused, Upcoming and Ended chips still filter.

**Restrictions** (server first, then the app shows why):

| # | Action | Situation | Rule |
| --- | --- | --- | --- |
| a | Pause | A patient is with the doctor | Refused (`consultation_active`). Pause greys with "Check out the patient first". |
| b | End Session | A patient is with the doctor | Refused (`consultation_active`) instead of marking them Done. End greys with the same line. Checkout or Not Here comes first. |
| e | Start | The same doctor has another live or paused session today | Refused (`doctor_busy`): "Dr X's Morning session is still running". The message offers that session's board. |
| g | Resume | The session's end time has passed | Allowed. A butter line under the controls says "Past its end time · End when the last patient is seen". |

- Already in place, unchanged:
  - Call Next is refused while paused (`session_paused`).
  - Reschedule, Cancel and Undo check-in are refused while the patient is with the doctor.
  - Check In and Walk In stay allowed while paused.
- A greyed control always has a one-line reason under the row. Colour is never the only signal (DESIGN.md clinical-warning rule). Tapping a greyed control does nothing.

**Backend (migration `session_controls`):**
- `session_pause` and `end_session`: refuse with `consultation_active` when the session has an `in_consultation` appointment. Check after the session lock, so the check and the change see the same state.
- `session_start` (and `call_next`'s auto-start from `scheduled`): refuse with `doctor_busy` when another session of the same doctor on the same date is `live` or `paused`.
- Tests in `06_session_end.sql` and `05_booking_queue.sql` for each rule, plus the allowed paths.
- New error codes `consultation_active` (if not yet translated) and `doctor_busy`, in three languages.

**Skills (user asked):**
- apple-design:
  - spatial consistency: a tapped control and its card stay put;
  - Familiarity: one play/pause toggle, and the same controls in the same order everywhere;
  - Responsibility: prevent losing a visit, and say why a control is off;
  - actions are kept apart from navigation.
- emil-design-eng:
  - no layout shift on frequent actions;
  - one component, not three hand-built rows;
  - short labels;
  - no motion beyond press feedback.

## Out of scope

- Limits on starting early (option f was not chosen).
- Changing End Session's screen (18) itself.

## Steps

### 1. Design first
- **06:** the open card has the control row and the Session Board link.
- **07 and 08:** the dock row reads Walk In · Check In · Pause · End; a paused state shows Resume in slot 3 and Call Next greyed.
- **New 07h:** the controls with a patient with the doctor (Pause and End greyed, with the reason line).
- **DESIGN.md:**
  - Bottom dock rule: the primary is Start or Call Next; Pause and Resume share slot 3; greyed controls state their reason.
  - A new "Session controls" row.
  - Today's order is by start time.
- Update the README and the index.

### 2. Backend
- The migration and its tests, then `supabase db push --linked`, `scripts/db-test.sh` and the types.

### 3. App
- Build `SessionControls` and use it in `BoardScreen`'s dock (both viewers) and `TodayCard`.
- Change `sortSessions`.
- Wire the reason lines from the session state: with the doctor, paused, nobody waiting, past the end time.
- Add the error strings.

### 4. Check, then docs
In the simulator, as `staff@` and `ravi@`:
- live, paused, and with a patient with the doctor, on Today and the board;
- Pause a card on Today: it doesn't move.

Then update AGENTS.md (the dock rule), the design doc, the Result and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` pass.
- Simulator screenshots compared with 06, 07, 07h and 08.
- **Flows** (in `TODO.md` where they need taps):
  1. With a patient with the doctor, Pause and End are greyed with the reason. After Checkout, both work.
  2. Pause: the button turns into Resume in the same place, and Call Next greys. Resume brings it back.
  3. Pausing on Today keeps the card in the same place.
  4. Starting a doctor's second session while their first is live is refused, with the message.
  5. Resume past the end time shows the note; End works.

## AGENTS.md updates

- **Design system → Rules:** replace "the queue dock's primary is the next step (Start, Call Next, Resume) and its row never changes shape (unavailable buttons grey in place)" with "session controls are one row everywhere (Walk In · Check In · Pause/Resume · End; Today's card adds an Open Session Board link); the primary is Start or Call Next; Pause and Resume share one slot; unavailable controls grey in place with a one-line reason".
- **Flow decisions (Today/board):**
  - Today's cards are ordered by start time.
  - Pause and End are refused while a patient is with the doctor.
  - A doctor runs one session at a time.

## Design document updates

- Status table: the Today and Session Board row.
- Public functions: the new refusals.
- `Last checked against`.

## Result

Built on 16 Nov 2026.

- **Backend:** migration `20261116120000_session_controls` pushed to dev. `session_pause` and `session_end` refuse `consultation_active` with a patient with the doctor; `session_start` and `call_next`'s auto-start refuse `doctor_busy` (`private.require_doctor_free`, with an advisory lock per doctor and day, since each start only locks its own session). Function signatures are unchanged, so the generated types are unchanged.
- **Tests:** new cases in `05_booking_queue.sql` and `06_session_end.sql`; older fixtures that ran two of a doctor's sessions at once now close the first (`tests.close_session`). Full suite and races pass (one earlier run had three race timeouts; the re-run passed).
- **App:** `SessionControls` (`src/components/queue/session-controls.tsx`) on the board dock, My Queue and Today's open card; the primary is Checkout, Call Next or Start; `sortSessions` is by start time; Start greys with a link when `doctorBusyWith` finds the doctor's running session.
- **Design:** 07, 07b, 07c, 08 and 08f showed Pause and End available with a patient inside; they now match DESIGN.md and 07h (user approved the review). Their PNGs come from a WebKit render, so their type is slightly larger than older screens'.
- **Checked:** lint, typecheck, i18n:check, db-test.sh; the simulator board (staff) matches 07h. Paused, Today's open card, doctor busy and past end time are in `TODO.md`.
- **Left:** End Session (18) still says the patient with the doctor "will be marked done"; it can't be reached in that state now. Change the copy when 18 is next touched.
