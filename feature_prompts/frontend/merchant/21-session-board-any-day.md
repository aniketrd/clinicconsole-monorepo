# 21 · Session Board for any session

Status: done
Scope: frontend (merchant)

A follow-up to plans 18 (Session Board) and 20 (Booking detail). User report, 15 Nov 2026: a session card on Schedule opened the wrong screen, the interim Session (30), which still said "Queue coming soon".

## Goal

There's one rule for every role and every date: **a session card opens the Session Board for that session.** The board shows what fits the date:
- the live queue today (07);
- a later day's bookings (07e);
- an ended or past session's history (07d), where you can see how a session went.

Screen 30 is retired.

## Decisions

**Screens** in `design/merchant-mobile/01 Screens/`, approved 15 Nov 2026:
- **07** (unchanged): today's open session (upcoming, live or paused). Now serving, search, next in line, and the dock.
- **07e** (new), a later day: the board header ("Session"). An **Upcoming** card with the date in place of "Today" ("Mon, 9 Nov · 09:00 – 13:00"), chamber, progress and counts. Then **Bookings / By token**: each booking as a QueueRow with a neutral **Booked** badge (or its status badge) and a chevron to Booking detail. No Now serving, search or dock.
- **07d** (new), ended today or a past day: an **Ended** card (or Cancelled, or the status it has) with the date and final counts. Then **Visits / By token**: every visit with its status badge (Done, Not seen, No-show, Cancelled, Rescheduled, Not here). The meta line is the visit times for done visits ("10:45–11:02"), "checked in HH:MM" for not-seen ones, or the priority reason. Each row has a chevron to Booking detail. No dock, no search.
- **30 Session (interim):** retired. Its card duplicates 29/20d, "Change this session" is the card's ⋮ menu (29d), and the queue now exists.

**Behaviour (user, 15 Nov)**
- The rule is "consistent experience": on Schedule (29, the doctor) and on a doctor's days (20d: staff, owners, admins), every session card opens the Session Board for that session.
  - This includes the doctor's own session today. The server lets the session's own doctor do everything on the board.
  - My Queue stays the doctor's home tab.
  - A Not scheduled card still opens 22 (Add Session). The ⋮ menu still opens 22 on an option.
- **Which state:** `boardStatus` plus the date.
  - Live mode: the session is today and not ended or cancelled.
  - Upcoming mode (07e): a later date.
  - History mode (07d): ended or cancelled, a past date, or a passed session that never started.
- **Read-only modes** have no dock, no Now serving and no search. Rows never show Check In, Call Next or Return; they show the status badge and open Booking detail, where the actions allowed for that status still apply (Reschedule and Cancel for a later day's booking).
- **"Other sessions today"** shows only in live mode.
- **Live updates:** the board subscribes to its session's topic (`sessionTopic`, which already receives every change to that session's bookings) as well as today's topic. Upcoming boards update when someone books or cancels.

**Data**
- `useBoardSession(sessionId)` in `src/hooks/use-today.ts`: the same select as `useTodayBoard`, for one session by id (any date), returning a `BoardSession`. Query key `["today-board", "session", id]`, so the existing `["today-board"]` invalidations refresh it too.
- The board uses `useBoardSession` for its session. It uses `useTodayBoard` only for "Other sessions today" (live mode).

**Routes.** The board's links depend on the stack it's in, because doctors have no Today tab:
- `BoardScreen` takes a `paths` object: `board(id)`, `end(id)`, `walkIn(sessionId)` and `bookingRoot`. Today keeps its current paths: `/today/session/[id]`, `/today/session/[id]/end`, `/today/walk-in`, `/today/booking`.
- The Schedule stack (doctor) and the doctor's stack under Staff (`/staff/doctor/[doctor]`) each get a `board/` route set:
  - `board/[session]/index.tsx` (the board) and `board/[session]/end.tsx` (End Session);
  - `board/walk-in.tsx` (12d);
  - `board/booking/[appointment]/index.tsx` (10), plus `slip`, `reschedule`, `cancel`, `priority` and `checkout`.

  Each is a thin file passing the stack's paths, as the plan 18 and 20 routes do.
- `BookingForm` takes `walkInPath` instead of building `/today/walk-in?session=` itself. New Patient's `then` allow-list accepts the new walk-in and new-booking paths.
- The old `schedule/view/[session].tsx` and `staff/doctor/[doctor]/view/[session].tsx` are deleted. `DoctorDays` pushes `${base}/board/${id}`.

**Clean-up:** remove `src/components/doctor/session-view.tsx` and the `sessionView.*` strings it alone used. My Queue's `sessionView.name` ("{Part} Session") moves to `myQueue.sessionName`.

**Languages:** new keys `board.titleAny` ("Session"), `board.bookings`, `board.byToken`, `board.checkedInAt` ("checked in {{time}}"), plus the `myQueue.sessionName` move, in English, Hindi and Marathi.

## Out of scope

- Changing a session from the board; that stays in the ⋮ menu → 22.
- A session history list outside Schedule and 20d. Bookings (28) already lists any day's bookings.
- My Queue for other days.

## Steps

### 1. Data and the board's modes
- Add `useBoardSession`.
- Give `BoardScreen` its `paths` prop and the three modes: live is the current behaviour; upcoming and history have no dock, Now serving or search, with status-badge rows.
- History rows show visit times.
- Subscribe to the session's topic.
- The Today routes pass today's paths.

Typecheck.

### 2. Routes in the Schedule and Staff stacks
- Add the `board/` route set to both stacks.
- Make `BookingForm` take `walkInPath`, and widen New Patient's allow-list.
- Point `DoctorDays` at `board/`.
- Delete the `view/` routes, `SessionView` and its strings.

### 3. Check, then docs
In the simulator, as `ravi@` (doctor) and `staff@`:
- today's session from 29 (live board);
- a later day's session (07e);
- an ended or past session (07d);
- a row opening Booking detail inside the same tab.

Compare with 07, 07e and 07d. Then update the docs below, the Result and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck` and `npm run i18n:check` pass. There's no backend change.
- Simulator screenshots compared with 07, 07d and 07e: from 29 as the doctor, and from 20d as staff.
- **Flows** (in `TODO.md` where they need taps):
  1. As `ravi@`: Schedule → today's session → the live board; Call Next works there; Back returns to Schedule.
  2. Schedule → a later day's session → 07e; a booking → Booking detail → Reschedule works, all within the Schedule tab.
  3. Schedule → a past day (29c) → a session → 07d with outcomes; a visit → Booking detail.
  4. As `staff@` via Staff → doctor → Schedule (20d): the same three.
  5. The ⋮ menu and Not scheduled still open 22.

## AGENTS.md updates

- In the Schedules flow decision, replace "a session card opens Session (30, interim; Change this session → 22)" with "a session card opens the Session Board for that session (live today, a later day's bookings 07e, history 07d), for every role; 30 is retired".
- Under the Today/board decision, add: "BoardScreen takes the stack's paths (Today, Schedule, Staff → doctor)".

## Design document updates

- Status table: the Doctors and schedules row (30 retired; cards open the board), and the Today and Session Board row (any session, three modes).
- Planned routes: the `board/` sets under Schedule and Staff.
- `Last checked against`.

## Result

Built on `plan-21-session-board-any-day` (15 Nov 2026). No backend change.

- **App:**
  - `useBoardSession` (one session by id, any date; the session's live topic) shares its select with `useTodayBoard`;
  - `BoardScreen` takes `BoardPaths` (`TODAY_BOARD_PATHS`, `stackBoardPaths`) and three modes: live, upcoming (07e) and history (07d, with visit times);
  - `BoardCard` shows the date off-day;
  - read-only rows show a chevron;
  - the `board/` route sets under Schedule and Staff → doctor (board, end, walk-in, new, and six booking screens);
  - `BookingForm` takes `walkInPath`, and New Patient's return allow-list covers the board stacks;
  - `DoctorDays` opens `board/`;
  - `SessionView` (30), its two routes and its strings are removed; `myQueue.sessionName` replaces `sessionView.name`.
- **Checked** in the simulator as `ravi@`, through the Schedule stack: today (live board, inside the Schedule tab), a later day (07e: Upcoming, "Mon, 16 Nov", Bookings with Booked) and a past session (07d: Ended, "Fri, 6 Nov", Visits with Done).

  Fixed after comparing: read-only rows were missing the chevron. The seeded past visit has no call times, so its "10:45–11:02" doesn't show; real visits have them.
- **Not checked by Claude:**
  - tapping a card on 29 or 20d;
  - Booking detail and its actions inside the Schedule and Staff stacks;
  - Walk In and End from those stacks;
  - Hindi and Marathi.

  The tap-through checks are in `TODO.md`.
