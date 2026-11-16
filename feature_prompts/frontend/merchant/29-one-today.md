# 29 · One Today for every role

Status: done
Scope: frontend (merchant)

Builds on plans 18, 19, 21, 24 and 25 (Today, My Queue, the board for any session, short cards, session controls). Branch `plan-29-one-today`. No backend change: doctors already pass `private.staff_roles()` for booking and queue actions.

## Goal

Every role starts on the same Today screen. Doctors lose the My Queue tab. Their tab bar becomes Today · Schedule · Patients, and Today opens on a **Mine** chip. Their own live session opens by itself with Call Next or Checkout and the session controls on the card. The Session Board, with the note, is one tap away. Owners and admins who are also doctors lose the Today | My queue switch.

## Decisions

From the user, 15 Nov, after reviewing the options page https://claude.ai/artifact/D7Bxfvus4vk47Gi1idNQYx:

- **Option A2:** one Today for everyone, and the doctor's own live session open on it. A1 (short cards only) and B (doctors land on the board) were not chosen.
- **Tab bars:**
  - Doctor: Today · Schedule · Patients.
  - Owner and admin: Today · Bookings · Staff · Patients, unchanged.
  - Staff: Today · Bookings · Patients, unchanged.
  - The My queue tab, its `/queue` routes and the Today | My queue switch (06b, 06c) are removed.
- **Mine chip:** whoever has an active doctor record gets a **Mine** chip, first in the chip row, before All.
  - It shows that doctor's sessions on the selected day, with a count.
  - The status chips keep counting all sessions, as now.
  - Plain doctors open on Mine.
  - Owners and admins who are doctors open on **All** (user's choice).
  - A tab press resets the chip to that default.
  - Under Mine, a muted line under the cards reads "Other doctors' sessions are under All." It appears only when other doctors have sessions that day.
- **Opens by itself:** the doctor's own live or paused session today opens by itself, whichever chip is selected, until they toggle it. The existing rule stays too: the only live session opens by itself.
  - Cards are never reordered by status (plan 25). The doctor's own session is first under Mine because it's the only kind there.
- **Card actions:** no new actions on the open card. It already has the next step (Checkout / Call Next / Start), the next two in line, the control row (Walk In · Check In · Pause/Resume · End) and "Open Session Board ›".
  - Call Next with a patient inside opens Checkout in call-next mode, where the session's doctor edits the note (plan 23).
- **The doctor sees their tools on their own board, wherever they open it:** `BoardScreen` works out who is looking.
  - The doctor's view (part card, Now seeing with the note, Checkout, Not Here) shows when the signed-in member's active doctor record is that session's doctor.
  - It applies on Today, Schedule and Staff → doctor alike, and shows for owner-doctors as well.
  - The `viewer` and `top` props are removed.
- **No "No more sessions today" card (user, 15 Nov; replaces "keep the 08c card"):** a doctor can have up to three sessions today (Morning, Afternoon, Evening; custom parts later), and their ended cards already say the day is done.
  - Schedule is in the doctor's tab bar, and the date strip shows the next session.
  - Under Mine, with no sessions at all today, Today shows its normal empty text (`today.noSessions`).
  - 08c and its `NoneLeft` component are retired. A drawn 06f with the card was dropped.
- **Before Start (was 08b):** the doctor's upcoming session is a short card with Start, as for staff.
  - Start stays greyed with the "doctor busy" link while another of their sessions is live (plan 25).
- **The Book button stays for doctors** (in the sketch). New Booking opens at `/today/new`, as for staff.
- **Start-up:** `/` sends every role to `/today` (display still goes to its screen).
- **Defaults picked:**
  - The `myQueue.*` string keys that Now seeing and Checkout still use keep their names, to limit churn.
  - `tabs.queue`, `myQueue.title`, `myQueue.switchToday` and `myQueue.switchQueue` are removed in all three languages.
  - The Mine chip has no count tone; it is identity, not status.

## Out of scope

- Any backend or schema change.
- Bookings or Staff tabs for doctors.
- Changing the board's doctor view itself (Now seeing, dock, Done today).
- Web, tablet and TV layouts beyond copying the shared rule changes to `design/merchant-web/`.

## Steps

### 1. Design first (`design/merchant-mobile/`)

Load `emil-design-eng` and `apple-design`.

- **New 06e, "Today, doctor (Mine)":**
  - Draw it from 06's `code.html`, as in the approved A2 sketch: Mine 1 selected, then All, Live, Paused; Dr. Rajesh Varma's Morning card live and open with Call Next, the next two, the control row and Open Session Board; the "under All" line; Book; the tab bar Today · Schedule · Patients.
  - Render `screen.png` the same way as 07h (WebKit) and copy it to `02 PNG/`.
- **07i, "Session Board, doctor":** 08's content under the board's inner header (Back, hospital, "Session Board"), in the Today tab with the doctor's tab bar. It replaces 08 and 08f.
- **Retire** 06b, 06c, 08, 08b, 08c and 08f.
  - Delete their folders and PNGs.
  - Note the retirement in the inventory, as 13 was.
  - 08d and 08e are already gone.
- **`DESIGN.md`:**
  - Tab bar row: Doctor reads Today, Schedule, Patients.
  - Session controls and Done today rows: "My Queue" becomes "the board's doctor view".
  - New row, "Mine chip": the rules above.
  - Screen inventory: 06e and 07i added; 06b, 06c, 08, 08b, 08c and 08f retired; "My queue" in the Where column becomes Today.
- **Also update:** `design_rules_summary.md`, the README (screen table, tabs by role) and `01 Screens/index.html`.
- **`design/merchant-web/`:** copy the changed shared rules.

Show the new screens to the user before moving on.

### 2. Board viewer

- In `components/queue/board-screen.tsx`, remove the `viewer` and `top` props.
  - `doctorView` = `useDoctorForMember(member.member_id).data` is active and its `id === session.doctor_id`.
  - Update the comments that mention My Queue.
- Check the change on the Schedule and Staff → doctor boards: the doctor sees Now seeing there too.

### 3. Today for doctors

- **`components/queue/today-screen.tsx`:**
  - Drop the Segmented switch and `MyQueue`.
  - Load the member's doctor record for every role, and set `isDoctor` when it is active.
  - Add `"mine"` to `Filter`. Mine shows `session.doctor_id === doctor.id`. The default is `"mine"` for role doctor, `"all"` otherwise, and it resets when `useTabResets` fires for today.
  - The Mine chip comes first, shown only when `isDoctor`.
- **Opens by itself:** `isOpen(id)` = `openMap[id] ?? (id === autoOpen || id === mineLive)`, where `mineLive` is the doctor's live or paused session today. Today only, not other days.
- **"Under All" line:** a `ListFooterComponent` shown under Mine when the day has sessions from other doctors.
- Delete `my-queue.tsx` (with `NoneLeft`) and the `myQueue.noneLeft`, `lastEnded`, `nextSession` and `openSchedule` strings.
- **Empty state:** Mine with no sessions on the selected day shows `today.noSessions`, not the "noMatch" text.

### 4. Routes, tabs and strings

- `app/(app)/(tabs)/_layout.tsx`:
  - The doctor's tabs are `["today", "schedule", "patients"]`.
  - Remove `queue` from `TAB_ICONS` and from the header list.
- Delete `app/(app)/(tabs)/queue/` (the stack, its board, booking, walk-in, new and end routes).
- In `app/index.tsx`, send every member role to `/today`.
- Strings in `en`, `hi` and `mr`:
  - Add `today.mine` and `today.othersUnderAll`.
  - Remove `tabs.queue`, `myQueue.title`, `myQueue.switchToday` and `myQueue.switchQueue`.
  - Make sure every key still in use exists (`npm run i18n:check`).
- Search for `/queue`, `"queue"` and `MyQueue` and fix every hit. The gallery and `/dev` routes may reference them.

### 5. Check, then docs

- Run `npm run lint`, `npm run typecheck` and `npm run i18n:check`.
- In the simulator, compare against the design screens:
  - As `meera@` (doctor): Today opens on Mine with her live session open (06e); the board shows Now seeing (07i); with every session ended, only the ended cards.
  - As `staff@`: unchanged (06).
  - As `owner@` (owner-doctor): opens on All, with no switch and a Mine chip.

## Verification

- ✅ Lint, typecheck and `i18n:check` pass.
- **Doctor (`meera@`):**
  - Sign in: lands on Today, and the tab bar reads Today · Schedule · Patients.
  - Mine is selected and her live session card is open with Call Next or Checkout and the controls. The line about All shows when others have sessions.
  - Call Next calls the next patient. With a patient inside, the card's Checkout opens the sheet with an editable note.
  - Open Session Board shows the part card, Now seeing with the note, Checkout and Not Here. Back returns to Today.
  - All shows every doctor's sessions. Their boards show the staff view (Now serving).
  - Schedule → her session opens the board in the doctor's view.
  - With every session today ended: only her ended cards, no extra card; Schedule is in the tab bar.
  - Book opens New Booking inside the Today tab.
- **Owner-doctor (`owner@`):** Today opens on All, with no Today | My queue switch. Mine filters to their sessions. Their own live session opens by itself.
- **Staff (`staff@`):** no Mine chip and nothing else changed.
- **Display:** still opens its screen.
- **Deep links:** `/queue` no longer exists; `/` redirects to `/today` for doctors.
- **End to end:** two phones, the doctor on Today (Mine) and reception on Today (All). Check-ins, Call Next and Checkout update live on both.

## AGENTS.md updates

- `docs/product-flows.md`, "Tokens, queue, Today and My Queue": rename the section to "Tokens, queue and Today" and replace the My Queue sentences with: one Today for every role; the Mine chip and its defaults; the doctor's own live session opens by itself; the board's doctor view whenever the viewer is that session's doctor, on any stack; no none-left card (ended cards say it); Book for doctors.
- `apps/merchant/AGENTS.md`: in the component lists, replace "My Queue" mentions ("Single-session lists (boards, My Queue)", FlashList screens).
- `design/merchant-mobile/04 Design Rules/DESIGN.md` as in step 1.

## Design document updates

- `docs/architecture.md`:
  - Fold the "Doctor's queue" row into "Today and Session Board", with plan 29 marked Built.
  - Roles and tabs table: the Doctor row reads Today, Schedule, Patients. Remove the owner-doctor segment sentence.
  - Realtime topics table: "Session board, My queue" becomes "Session board".
  - Update the status line and `Last checked against`.

## Result

Built 15 Nov 2026 on `plan-29-one-today`.

- **Design:**
  - New 06e (Today, doctor, Mine) and 07i (Session Board seen by its doctor), rendered with WebKit at 2×.
  - 06b, 06c, 08, 08b, 08c and 08f retired.
  - The doctor's tab bar on 17b, 17c, 18, 29, 29b, 29c and 29d reads Today; 17b and 17c sit over the board, not My Queue.
  - DESIGN.md has a Mine chip row, and the README, the summary, the component READMEs and the web copies are updated.
- **Changes from review (user, 15 Nov):**
  - The drawn 06f ("No more sessions today" under Mine) was first redrawn in Today's card layout and with all three parts, then dropped: the ended cards say the day is done.
  - The doctor's view on the board shows only on today's board. A past or later day's board (07d, 07e) looks the same for everyone, so its date and final counts stay.
- **App:**
  - `TodayScreen` gives anyone with an active doctor record the Mine chip and opens their own live or paused session by itself. It waits for the doctor record, so All never flashes first.
  - `BoardScreen` decides the doctor's view itself, and its `viewer` and `top` props are removed.
  - Removed: `MyQueue` and `NoneLeft`, the `/queue` stack, the queue tab, and the switch strings; `/` opens Today for every role.
- **Checked:**
  - Typecheck, lint (0 errors, the 25 warnings `main` already has) and `i18n:check` pass.
  - In the simulator, `ravi@` lands on Today with Mine selected (matches 06e, with his session upcoming), and `staff@`'s Today is unchanged.
  - The rest is in `TODO.md` (plan 29).
