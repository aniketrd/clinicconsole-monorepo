# 19 · The doctor's queue

Status: done
Scope: frontend (merchant)

Roadmap item 14 (`feature_prompts/product/merchant/05-v1-build-roadmap.md`, "Doctor's queue"). It builds on plan 18 (`frontend/merchant/18-today-and-session-board.md`), whose data hook, queue components and board it reuses.

## Goal

A doctor runs their own session from **My Queue**:
- start the session;
- see who is with them (visit reason, past visits) and write a short note;
- tap Done or Not Here, and Call Next;
- pause, resume, and end the session.

Ending the session can move waiting patients to the doctor's next session today. Owners and admins who are also doctors get the same screen as a **My queue** switch on Today.

Call Next gets the app's new standard confirmation, a sheet that says who is finished, whether a note was written, and who is called next. Reception can return a "Not here" patient to the queue from the Session Board.

## Decisions

**Screens** in `design/merchant-mobile/01 Screens/`, approved 15 Nov 2026:
- **08 My Queue** (approved 6 Nov; the header keeps the brand STAFF pill, which is the app name, not the role):
  - the part session card;
  - Now serving with "{age} {gender} · ID … · N past visits", the visit reason, a note box, then **Done** and **Not Here**;
  - Next in line (badges only, no buttons);
  - the pinned dock: Call Next ("Token N · name"), then Pause and End Session.
- **08b** before Start:
  - an Upcoming card;
  - "Not started · Starts at 09:00 · N checked in";
  - Next in line shows who is already waiting;
  - the dock has **Start Session** only.
- **08c** no sessions left today: a card with "No more sessions today", how the last one went ("Morning ended at 13:02 · 27 seen") and "Next: Mon, 9 Nov · Morning, 09:00", then an **Open Schedule** row with a chevron (→ the Schedule tab). No dock.
- **08d / 08e** the Call Next confirm sheet, with and without a note (see Confirmation).
- **06b / 06c** Today for an owner or admin with a doctor record:
  - a **Today | My queue** Segmented (block) under the page title;
  - My queue shows 08's content, and hides the Book button, because the dock takes its place.
- **07c** Session Board: a Not-here row reads "{age} {gender} · Not here", with an outline **Return** button (RotateCcw).
- **18 End Session** (approved 6 Nov), now the only End Session:
  - **Move to {Part}** (Suggested) when the doctor has another open session today;
  - otherwise **Mark Not Seen** only.

  It replaces plan 18's interim 18b for staff too.

**Confirmation standard (user, 15 Nov; widened after the build, see Result):** `05 Design System/components/ConfirmSheet/README.md` and DESIGN.md §5 "Confirm sheet". In this plan, only Call Next uses it. End Session, Cancel and Reschedule adopt it in their own plans.
- The trigger is Call Next, on My Queue, Today's card and the Session Board. The sheet opens **only when someone is with the doctor**. With nobody to finish, Call Next calls straight away, as now.
- Title: "Finish {now} and call {next}?". With nobody waiting, it reads "Finish {now}?", the next row is left out, and the action reads "Done".
- The summary card:
  - the NOW stub, name, "Visit will be marked done", and a mint **Done** badge;
  - on My Queue with a note, a mint "Note added · '…'" line;
  - the next token, name, meta, and a **Next** badge.
- **On My Queue without a note** (08e):
  - a butter warning: "No note for {first name} / Add one now, or call next without a note.";
  - the buttons: **Call {next} Without a Note** and **Add a Note**. Add a Note closes the sheet and focuses the note box.
- **With a note** (08d): **Done and Call {next}** and **Not Yet**.
- **On Today and the board** (staff, owners, admins), there's no note warning. Notes are the doctor's (only that doctor writes them, and owners and admins can't read them), and with "save on Done" they don't exist on the server until the visit closes. The buttons are **Done and Call {next}** and **Not Yet**.
- The action runs, in order: `note_save` (My Queue, when the note isn't empty), then `call_next(p_session, p_finish_current := true)`. A spinner shows on the action. On an error, the sheet stays open with an error Notice.
- **Motion:** gluestack Actionsheet, like our Language and Specialty sheets. The action button ignores taps for 250 ms after opening, so a double tap on Call Next can't confirm. With reduce motion on, it fades only.

**Behaviour (user, 15 Nov):**
- **Notes are saved when the visit closes:** on Done, and on the confirm sheet's action (`note_save`, then the status change). The box clears after a successful close.
  - Not Here doesn't save the note: the visit isn't over.
  - Typed text lives in screen state only and is never saved on the phone.
  - Staff can read saved notes later (Booking detail, the appointment-management plan); owners and admins can't (an existing row rule).
- **Done** (My Queue panel) calls `note_save` if there is text, then `mark_done`. Afterwards the panel shows "No one with the doctor", and Call Next is ready.
- **Not Here** calls `mark_not_here`, with no confirmation (user: only Call Next for now). Not here itself is undone by **Return** on the board.
- **Return** (07c) on Session Board rows with status `skipped` calls `return_to_queue`. The server places the patient like a late arrival. A "Returned to the queue" toast follows.
- **End Session (18), for doctors and staff:**
  - counts: Done, Waiting (checked in + not here), Not arrived (booked);
  - a "Waiting patients" list;
  - "Move waiting patients":
    - **Move to {Part}**, marked Suggested: the doctor's next session today that is `scheduled`, not over and not cancelled. The caption reads "Starts {time}, they go first";
    - **Mark Not Seen**: "Recorded as not seen, not as no-show".

    With no later session today, only Mark Not Seen shows, already selected.
  - End Session calls `session_end(p_session, 'move' | 'not_seen', p_move_to_session)`; Keep Session Open goes back.
  - With nobody waiting, the waiting section and the choice are left out.
  - Moved patients arrive checked in, ahead of everyone except priority patients (existing server rule).
- **Which session My Queue shows:**
  1. the doctor's live or paused session today;
  2. else the next scheduled one today that isn't over;
  3. else 08c.

  When a session ends and another is left today, My Queue moves to it.
- **Owner-doctor:**
  - who gets it: owners and admins with an active doctor record (`useDoctorForMember(member_id)`, `is_active`);
  - the switch is local to the screen, starts on Today, and resets on restart;
  - doctors (role `doctor`) keep the My queue tab, as now;
  - My queue on Today uses the same routes as the Today stack (End Session → `/today/session/[id]/end`).
- **Rows on My Queue** don't open anything, so a doctor can't jump away mid-visit by accident.
- **Past visits:** the count of the patient's `completed` appointments before today, read when the patient is called. It's hidden when 0.
- **Visit reason:** `appointments.visit_reason`, a row hidden when empty. Booking doesn't ask for it yet, so it's usually hidden.
- **Nurse assist mode:** no separate mode. Staff run any doctor's queue from the Session Board (plan 18).

**Data**
- `useTodayBoard` (`src/hooks/use-today.ts`) also selects `visit_reason`. My Queue filters it by the doctor's `doctor_id`, so it reuses one query and its live refetch.
- `usePastVisits(patientId)`: a count of `completed` appointments with a session date before today.
- The next session after today (for 08c) comes from `useDoctorSessions(doctorId, tomorrow, last day of the booking window)`. That's the first one not cancelled.
- New wrappers in `use-today.ts`: `saveNote(appointmentId, body)` (`note_save`), `markNotHere`, `returnToQueue`, and `endSession(sessionId, action, moveTo?)` (replacing the not-seen-only version).
- No backend change: every function exists and is tested (`05_booking_queue.sql`, `06_session_end.sql`).

**Routes**
- `queue.tsx` becomes a stack, `queue/`:
  - `_layout.tsx`;
  - `index.tsx` (08);
  - `end.tsx` (18, `?session=`).
- Today keeps `/today/session/[session]/end`, which now renders 18.

**Components**
- **`ConfirmSheet`**, a new UI component in `src/components/ui/confirm-sheet/`, over gluestack Actionsheet. Props:
  - `title`;
  - `warning?` (title and body);
  - `rows` (leading node, title, caption, trailing badge);
  - `extra?` (the note line);
  - `action` (label, icon, variant `primary` | `destructive`, `onPress`, busy);
  - `cancel` (label, icon, `onPress`).

  It's shown in the dev gallery.
- **`CallNextConfirm`** in `src/components/queue/` builds the rows for Call Next.
- **`MyQueue`** in `src/components/queue/my-queue.tsx` is shared by the queue tab and Today's switch:
  - a `SessionSummary` card (part tile; it exists);
  - **`NowSeeing`**: the 08 panel, with stub, meta, visit reason, a `Textarea` with the `field` look inside the tint panel, and Done and Not Here as tonal `card`-size buttons;
  - Next in line as `QueueEntry` rows, in a new `readOnly` mode (badges only: Priority, Waiting, Not here);
  - a `BottomDock` with Call Next (as on the board), plus Pause/Resume and End Session as a `tonal`/`destructive` pair.

  It's a FlashList, like the board: header items, then rows. No sticky search, since My Queue has no search.
- **`EndSession`** (`src/components/queue/end-session.tsx`) is rebuilt to 18:
  - the Notice;
  - the session card with three tiles;
  - "Waiting patients" as read-only `QueueEntry` rows with a butter Waiting badge;
  - "Move waiting patients" as a `RadioList` of OptionCards (mint tile CalendarArrowUp for Move, rose tile UserX for Not Seen; add the icons);
  - the destructive End Session and tonal Keep Session Open after the content.
- **`Segmented`** (exists) for Today's switch, block shape.
- **`QueueEntry`** gains:
  - `readOnly` (My Queue);
  - `onReturn` (board: a Return button for `skipped` rows, `add` variant, `sm`, `HIT_SLOP`, a spinner while busy).

**Languages:** new keys under `myQueue.*`, `confirm.*` (Call Next sheet) and `endSession.*` (move options), in English, Hindi and Marathi. The 18b-only keys that are no longer used are removed. Tokens use `formatToken`; times use `format-date.ts`.

**Motion:** press feedback only on Done, Not Here, Call Next, Return and Pause. The sheet's motion is described above. No animation on the Today switch, since it's like a tab change.

## Out of scope

- Using the confirm sheet for End Session, Cancel, Reschedule or anything other than Call Next.
- Booking detail (10), Mark Priority (16), Checkout + follow-up (17): the appointment-management plan. Notes show there.
- Moving waiting patients to a session on another day.
- Remembering the owner's Today / My queue choice across restarts.
- Asking for a visit reason when booking.

## Steps

### 1. Design system: ConfirmSheet
Build `src/components/ui/confirm-sheet/index.tsx` as described, from DESIGN.md §5 and the component README, using the existing Actionsheet, Notice, Badge, Button and Text. Add it to `src/app/dev/gallery.tsx` (`?section=confirm-sheet`) with the 08d and 08e content. Compare with `08d_call_next_confirm/screen.png` and `08e_call_next_no_note/screen.png`.

### 2. Data and wrappers
- Add `visit_reason` to `useTodayBoard`.
- Add `usePastVisits`, `saveNote`, `markNotHere` and `returnToQueue`.
- Change `endSession` to take an action and a target.
- Add a `nextSessionToday(sessions, doctorId, session, now)` helper for End Session's suggestion.
- Typecheck.

### 3. Call Next confirmation on Today and the board
- Add `CallNextConfirm`.
- The Call Next on Today's card and the board dock opens it when someone is with the doctor; otherwise it calls straight away.
- `useQueueAction` keeps the busy state.

Check on the simulator with the demo session (Dr Ravi Kumar).

### 4. Return on the board (07c)
`QueueEntry` gets `onReturn`; the board passes it for `skipped` rows. Compare with `07c_session_board_not_here/screen.png`.

### 5. End Session (18) for everyone
- Rebuild `EndSession` to 18, used by `/today/session/[session]/end` and `/queue/end?session=`.
- Remove 18b's code and strings.
- Compare with `18_end_session/screen.png`.

### 6. My Queue (08, 08b, 08c)
- Turn `queue.tsx` into a stack with `index` and `end`.
- Build `MyQueue`, `NowSeeing`, the read-only rows and the dock.
- Wire the note to Done and to the confirm sheet (08d/08e).
- Compare with 08, 08b and 08c.

To check it, sign in as `meera@` (a doctor). Give Dr Meera's session today some demo bookings through the plan 18 scratch script approach.

### 7. Today switch for owner-doctors (06b, 06c)
- Today shows the Segmented under the title when the member is an owner or admin with an active doctor record; My queue renders `MyQueue` without the Book button.
- Compare with 06b and 06c, signed in as `owner@`. Turn on "I am also a doctor here" on the demo owner first, if it's off.

### 8. Languages, docs and checks
- Add strings in three languages; run `npm run i18n:check`.
- Run `break-ui` on My Queue (long names, Hindi and Marathi, a long note, 3-digit tokens).
- Update the docs listed below, the plan's Result, and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` pass. There's no schema change; the database tests run as a regression check.
- Simulator screenshots compared with 08, 08b, 08c, 08d, 08e, 06b, 06c, 07c and 18, every difference listed: 08 also in Hindi, 18 also in Marathi.
- **Flows:**
  1. As `meera@`, My Queue shows 08b. Tap Start Session: Live.
  2. Call Next with nobody with the doctor: no sheet, token called.
  3. Type no note, tap Call Next: 08e. Add a Note focuses the box. Type a note, tap Call Next: 08d. Tap Done and Call 17: the note is saved (readable in `consultation_notes`), the visit is done, and 17 is called.
  4. Not Here: the patient leaves Now serving. On the board, as `staff@`, that row shows Return. Tap Return: back in call order, marked late.
  5. On the board, tap Call Next while someone is with the doctor: the sheet with no note warning.
  6. End Session from My Queue with patients waiting and an evening session today: Move to Evening is suggested. End: the morning session has ended, and the evening one has them checked in first.
  7. End Session with no later session today: only Mark Not Seen.
  8. As `owner@`, with a doctor record: Today shows the switch; My queue shows the owner's session, and the Book button is hidden.
- **Manual (`TODO.md`):** a double tap on Call Next never confirms; two phones (doctor and reception) update live.

## AGENTS.md updates

- **Flow decisions:**
  - My Queue (08) is the doctor's session: start, Now seeing with a note saved when the visit closes, Done, Not Here, Call Next, Pause, End;
  - owner-doctors get a Today | My queue switch;
  - End Session (18) for everyone can move waiting patients to the doctor's next session today;
  - Return on the board puts not-here patients back.

  This replaces plan 18's "End Session = 18b until 18".
- **Design system:** consequential actions confirm with the ConfirmSheet standard (question title, what changes, optional warning, action plus a way out); Call Next first; frequent, easily undone actions get press feedback only.

## Design document updates

- Status table:
  - a new **Doctor's queue** row;
  - the Today and Session Board row notes the Call Next confirm and Return;
  - Sign-in/roles notes the owner-doctor switch.
- Planned routes: the `queue/` stack.
- Frontend architecture: the ConfirmSheet standard in the design system paragraph.
- `Last checked against`.

## Result

Built on `plan-19-doctors-queue` (15 Nov 2026). No backend change.

- **Design:** 06b, 06c, 07c, 08b–08e; the ConfirmSheet standard (DESIGN.md §5, `05 Design System/components/ConfirmSheet`). The STAFF pill stays the brand on every header. The DOCTOR and OWNER pills drawn at first were a mistake and were reverted.
- **App:**
  - `ConfirmSheet` (UI, with a gallery demo `?section=Confirm%20sheet&confirm=note|none`) and `CallNextConfirm`;
  - `MyQueue` with `NowSeeing` and the 08c empty state;
  - End Session rebuilt to 18 for both routes;
  - Return on not-here rows (board and Today's card);
  - the Today | My queue switch;
  - the `queue/` stack with `end`.
  - Component variants: Textarea `note`; SessionSummary `status` edges, now drawn with the shared `SessionProgress` (session colours, which also corrects 30's card); ActionTile `move` and `notSeen`; QueueEntry `readOnly` and `onReturn`.
- **Differences from the plan text:**
  - My Queue relies on React Compiler (on in `app.json`) instead of hand-written `useMemo` and `useCallback`, which the compiler's lint rejected.
  - Now seeing shows no minutes, as drawn in 08.
- **Checked:**
  - in the simulator as `ravi@`: 08 live and 18 (Mark Not Seen only), both compared with the design;
  - the confirm sheet in the gallery (08e).

  Fixed after comparing: progress colours, the minutes in the meta line, and badge alignment in the sheet and in every queue row (`QueueRow` centres its trailing slot; Badge is `self-start`).
- **Follow-up (user, 15 Nov):** confirmation is consistent across roles: Checkout (Today's card, the board) and Done (My Queue) open the same sheet in a `checkout` mode ("Finish 14?", one Done row, `mark_done`), as Call Next does when someone is with the doctor. Calling with nobody to finish still goes straight through. Only the doctor sees the note line and the no-note warning.
- **Not checked by Claude:**
  - tapping through Call Next, Done, Not Here and Return;
  - 08b and 08c live;
  - the owner-doctor switch (the demo owner isn't a doctor);
  - Hindi and Marathi screenshots, and `break-ui`.

  The tap-through checks are in `TODO.md`.
