# 18 · Today and the Session Board

Status: done
Scope: frontend (merchant), with a backend migration

Roadmap item 13 in `feature_prompts/product/merchant/05-v1-build-roadmap.md` ("Today and session board"). Plan numbers in this repo moved past the roadmap's, so this plan is file number 18. Until now, "plan 18" in the docs meant the roadmap's **launch readiness**. This plan renames those mentions to "launch readiness" (step 8).

## Goal

Reception, owners and admins open Today and see every doctor's session for the day, live:
- who is with the doctor;
- who is next;
- the Done, Waiting and Booked counts.

From a session card, or from that session's Session Board, they can:
- check a patient in, or book and check in a walk-in;
- call the next patient (which finishes the current visit), or check out the current one;
- start, pause and resume the session, or end it.

Every phone updates live.

## Decisions

**Screens** in `design/merchant-mobile/01 Screens/`, approved 14 Nov 2026:
- **06 Today** (unchanged).
- **07 Session Board** (changed): the search placeholder is now "Name, phone or Patient ID", matching plan 17. Only `code.html` changed; `screen.png` still shows the old text, because Quick Look can't render a page that long.
- **07b Session Board scrolled** (new, user 14 Nov, emil-design-eng recommendation): the session card and Now serving scroll away; the search box sticks under the inner header, on the `background` colour with a 1px `border` hairline once stuck. Rows pass under it, and the dock stays. At rest the board is exactly 07.
- **12d Walk In** (new): New Booking with the patient chosen as usual. Doctor, date and session are replaced by one locked Session card: doctor tile, name, specialty and chamber, status badge, part and times, x/limit booked, "Next token N · checked in on Book". Then the Consultation fee card, then the primary **Book and Check In** after the content. The section label's caption reads "Today, from the board", with a lock icon. The tab bar is Today.
- **18b End Session (interim)** (new):
  - A butter Notice: "{n} patients are still waiting / Ending now records them as not seen. This can't be undone."
  - A Session card (tile, "{Part} Session · {doctor}", times · chamber) with three tiles: Done (mint), Waiting (butter) and Not arrived (neutral).
  - "When the session ends": a white card of three rows, each a status badge plus text:
    - Done (mint, Check): "{name}, with the doctor now";
    - Not seen (neutral, TimerOff): "The {n} checked in and waiting";
    - No-show (neutral, UserX): "The {n} who never arrived".
  - Then a destructive **End Session** and a tonal **Keep Session Open** (ArrowLeft), after the content.
  - Rows with a zero count are left out. With nobody waiting, the Notice is left out.
  - The full 18 (moving waiting patients to another session) comes with the doctor's queue plan.
- Both new screens follow DESIGN.md's newer rule: buttons go after the content, not in a pinned dock. Only 07 keeps its BottomDock.

**Behaviour (user, 14 Nov)**
- **Call Next finishes the current visit and calls the next** in one tap. It is atomic on the server: `call_next(p_session, p_finish_current := true)` (step 1).
  - The dock reads "Call Next / Token {n} · {name}", using the first checked-in patient in call order.
  - It's disabled when nobody is checked in. Then Checkout alone closes the current visit.
- **Checkout** on the Now serving panel calls `mark_done` straight away. Screen 17 (Checkout + follow-up) replaces this in the appointment-management plan.
- **End Session** opens 18b, which calls `session_end(p_session, 'not_seen')`:
  - the patient with the doctor becomes completed;
  - checked-in and not-here patients become `not_seen`;
  - booked patients who never arrived become `no_show`.
  - That's existing server behaviour.
- **Walk In** opens 12d for that session. Book calls `book_appointment(..., p_check_in_now := true)` and opens the slip (13).
- **Owners and admins run the queue too**, as plan 03 says. Today the queue functions let in only the `staff` role or the session's own doctor. Step 1 adds `owner` and `admin`; other doctors are still refused.
- **`sessions.paused_at`** (new column): set by `session_pause`, cleared by `session_resume`. The paused card reads "Paused {n} min ago".
- **One-doctor clinics:** Today still shows the cards, and doesn't jump to the board (plan 03's shortcut is left for later).
- **Ended sessions** come last on Today, greyed, with their final counts, under a fifth chip, **Ended**. Cancelled sessions are hidden.

**Data**
- One read feeds both screens. `useTodayBoard(hospitalId)` (`src/hooks/use-today.ts`) selects today's sessions, as Bookings (28) does in `fetchDayBookings` (`src/hooks/use-booking.ts`). Query key `["today-board", hospitalId, day]`:
  - session fields: `id, doctor_id, session_date, start_time, end_time, name, status, token_limit, started_at, paused_at, ended_at`, plus `block:schedule_blocks(name)`;
  - the doctor: `doctor:doctors!inner(id, full_name, specialty_code, specialty_other, chamber, consultation_fee)`;
  - its appointments: `id, token, status, booking_code, priority_at, priority_reason, queue_key, is_late, checked_in_at, called_at, patient:patients!inner(id, full_name, gender, dob, age_years, age_recorded_on, phone, patient_code, preferred_language)`.
  - It filters to `hospital_id`, `session_date = hospitalDay(...)` (`src/hooks/use-doctor.ts`) and `status <> 'cancelled'`.
  - No new read RPC. The architecture rule is "read with select, write through RPCs", and the select covers both screens.
- **Call order** is worked out on the phone with the server's order: `priority_at is null, priority_at, queue_key`, then token. Only for `checked_in` rows.
- **Counts** (`summarise(session)` in `use-today.ts`):
  - Done = `completed`.
  - Waiting = `checked_in`, which matches `private.session_summary`.
  - Booked = `HOLDING` (`booked`, `checked_in`, `in_consultation`, `skipped`, `completed`), shown as `/token_limit` when there is a limit. This is the plan 16 capacity rule.
  - Progress: done : waiting : booked-not-arrived : free.
- **Next in line:**
  - `checked_in` in call order, then `booked` by token, then `skipped` ("Not here") by token.
  - Today's card shows the first two. The board shows them all.
  - Completed, cancelled, no-show, not-seen and rescheduled rows are left out of Next in line; the counts carry them.
  - An ended session's board lists every row by token with `BookingStatusBadge`.
- **Patient data** stays in memory: no `meta.persist`.
- **Live:** both screens call `useLiveUpdates(todayTopic(hospitalId), [["today-board", hospitalId]])`. Every appointment and session change already broadcasts on the today topic (`20261031100400_realtime.sql`).
  - `useRefreshBookings` also invalidates `["today-board"]`, so a booking made anywhere refreshes Today.
  - A 60-second ticker refreshes "4 min" and "Paused 12 min ago" without refetching.

**Screens in detail**
- **Today (06)**, `/today`, FlashList v2 of session cards:
  - "Search doctor or chamber" is pinned above the list. It filters locally from the first letter, on the doctor's name or chamber, ignoring case.
  - Chips in `ListHeaderComponent`: All, Live, Paused, Upcoming, Ended, each with its count (`Chip`, selection = `strong` border). The row scrolls sideways.
  - Order: live, paused, upcoming (`scheduled`), then ended; within each, by start time, then doctor name.
  - The `Fab` "Book" opens `/today/new`.
- **Session card:** `SessionCard` (`src/components/ui/session-card`), with these children:
  - **Now serving panel** (`NowServing`, new in `src/components/queue/`):
    - live with a patient: the NOW `TokenStub`, "Now serving", name, then "{age} {gender} · {n} min" from `called_at`, with a tonal **Checkout** (LogOut icon);
    - live with nobody: the `--` stub, "No one with the doctor", "{n} waiting";
    - paused: "Doctor on break", "Paused {n} min ago";
    - upcoming: "Not started", "Starts at {time}";
    - ended: "Session ended", "Ended at {time}".
  - **Next in line** (first two), as `QueueRow`s. The trailing slot holds one of:
    - **Call Next** (`sm`, orange outline, megaphone icon) on the first checked-in row, when live or upcoming;
    - a **Checked In** mint badge on other checked-in rows;
    - a **Priority** rose badge with a star when `priority_at` is set;
    - **Check In** (`sm`, outline, ClipboardCheck) on booked rows;
    - a **Not here** neutral badge on skipped rows.

    It's hidden when empty.
  - **Buttons**, a 2 × 2 grid of tonal buttons:
    - live: Walk In, Check In, Pause Session, Session Board;
    - paused: Walk In, Check In, **Resume Session**, Session Board;
    - upcoming: Walk In, Check In, **Start Session**, Session Board;
    - ended: Session Board only.

    Check In opens the board with its search focused (`?find=1`).
  - Ended cards use the `upcoming` edge and are dimmed like 29's passed cards. SessionCard gets an `ended` status variant with a neutral "Ended" badge.
- **Session Board (07)**, `/today/session/[session]`:
  - Inner header: hospital name, "Session Board", Back.
  - FlashList v2. The header items, in order:
    - the `SessionSummary` card (`src/components/ui/session-summary`), with "Today · {times}", chamber and status badge;
    - in its footer slot, "Other sessions today" with a chevron. It opens an inline list of today's other sessions (doctor, part, status badge); a tap replaces the route with that session;
    - the Now serving panel;
    - the search box, "Name, phone or Patient ID". It narrows the rows locally with `parsePatientQuery` / `matchesPatientQuery` (`src/components/patient/patient-format.ts`). Every row is already loaded, so there's no server search;
    - "Next in line / In order of call".
  - Rows are `QueueRow`s as on Today. Only booked rows have an action button. A row tap opens the slip `/today/booking/[id]`.
  - `BottomDock` above the tab bar:
    - live: primary Call Next; secondaries Walk In, Check In (focuses the search), Pause and End Session (destructive);
    - paused: primary **Resume Session**; secondaries Walk In, Check In, End Session;
    - upcoming: primary **Start Session**; secondaries Walk In, Check In;
    - ended: no dock.

    These variants aren't drawn separately; they reuse 07's parts.
  - **Sticky search (user, 14 Nov).** AGENTS.md says a FlashList screen pins its search box above the list, but 07 places it after the session card and Now serving. The approved compromise (07b):
    - The list's data starts with three header items: `summary` (session card), `now` (Now serving) and `search`, then `heading` ("Next in line"), then the rows. These are kinds in `getItemType`, not `ListHeaderComponent`.
    - `stickyHeaderIndices={[2]}` makes the search stick under the inner header once it reaches the top.
    - The stuck search sits on `bg-background` with a bottom hairline only while stuck: `onScroll` compares the offset with the measured height of the first two items. It has no shadow and no animation.
    - The dock's Check In and Today's `?find=1` only focus the search, and never scroll the list. If the list hasn't scrolled, the search is on screen; if it has, it's stuck.
    - `maintainVisibleContentPosition` is off. Filtering only shrinks the rows; the header items stay.
    - The `TextInput` lives in a component outside `renderItem`, with its value in screen state passed through `extraData`, so a recycled cell never loses focus. Verify on device that typing keeps focus while the rows change.
- **Walk In (12d)**, `/today/walk-in?session=`:
  - `BookingForm` gains a `walkInSessionId` prop. With it, the doctor, date and session sections are replaced by the locked Session card, the button reads "Book and Check In", and `bookAppointment` passes `checkInNow`.
  - Patient search, family tiles, + Add, duplicate handling and the retry-safe `client_request_id` stay as in plan 16.
  - If the session is full or closed by the time Book is tapped, the server's error code shows in the form's error Notice, as today.
- **End Session (18b)**, `/today/session/[session]/end`:
  - counts from `summarise`;
  - End Session (destructive, `ButtonSpinner`) calls `session_end` and then dismisses to `/today`;
  - Keep Session Open goes back.
- **Slip, Reschedule, Cancel and New Booking** under `/today`: `today/new.tsx` (`BookingForm root="/today/booking"`), `today/booking/[appointment]/index.tsx`, `reschedule.tsx` and `cancel.tsx`, with `root="/today/booking"`. This follows the Patients stack.
- Every action button that calls an RPC is disabled and shows `ButtonSpinner` until it settles. Errors show the translated code through the existing toast and error mapping, then refetch.
- Press feedback only, through `PressableScale`: no motion on Call Next, Check In, Checkout or tab switches. The Other sessions disclosure fades and slides in 200 ms, ease-out, with no movement under reduce motion.
- **States:**
  - first load: skeleton session cards;
  - error: `StatusScreen` with Try again;
  - no sessions today: an empty state, "No sessions today", with the body "Doctors' sessions for today show here.";
  - a board for a session that's gone or cancelled: `StatusScreen` with Back to Today.

**Languages:** new keys under `today.*`, `board.*` and `walkIn.*`, plus `endSession.*`, in `en.json`, `hi.json` and `mr.json`. Tokens go through `formatToken`, times through `format-date.ts`. The error codes involved (`consultation_active`, `session_paused`, `not_today`, `session_closed`, `status_changed`, `not_allowed`, `session_full`) already have text.

## Out of scope

- My Queue (08) and the full End Session (18) with moving patients: the doctor's queue plan.
- Booking detail (10), Mark Priority (16), Checkout + follow-up (17), Not here and Return to queue from the board: the appointment-management plan. Priority and Not here are only shown here.
- The owner overview card on Today, and the owner-doctor "My queue" segment.
- Opening the board directly in a one-doctor clinic.
- The doctor's interim Session (30) keeps "queue coming soon".

## Steps

### 1. Migration: queue roles, atomic Call Next, paused time

Load the `supabase` and `supabase-postgres-best-practices` skills. Run `supabase migration new today_board_queue`. In it:
- `alter table public.sessions add column paused_at timestamptz;`
- **Queue roles:** `private.open_queue_session` passes `array['staff','owner','admin']` to `private.require_doctor_or`. `mark_done`, `mark_not_here` and `session_end` pass the same array. `create or replace` each function with its body unchanged otherwise: copy the current body from `20261031100300_appointments.sql`, or from a later migration if one redefines it.
- **`session_pause`** sets `paused_at = now()`; `session_resume` sets `paused_at = null`.
- **`call_next(p_session uuid, p_finish_current boolean default false)`:**
  - Drop the old one-argument function first, then create the new one and re-grant `execute` to `authenticated`, as the original migration grants it.
  - When `p_finish_current` is true and a row is `in_consultation`, update it to `completed`, with `completed_at = now()`, `where status = 'in_consultation'`, and `private.log_event` it as `done`. Then carry on as before.
  - The paused, closed and not-today checks still come first.
  - It returns the called row, or `null` when nobody was waiting; the finished visit stays finished.
- Tests in `supabase/tests/05_booking_queue.sql` and `06_session_end.sql`:
  - owner and admin can start, pause, resume, call next, mark done, mark not here and end;
  - a different doctor is still refused (`not_allowed`), and display is refused;
  - `p_finish_current` completes the current row and calls the next, in one event pair;
  - with nobody waiting, it completes the current row and returns null;
  - without the flag, `consultation_active` is still raised;
  - `paused_at` is set and then cleared.
- Run `supabase db push`, `scripts/db-test.sh` and `node scripts/realtime-check.mjs`, then `supabase gen types typescript --linked > packages/db-types/src/database.types.ts`.

Done when every test passes and the types show `paused_at` and `p_finish_current`.

### 2. Today data and the queue helpers

- Write `src/hooks/use-today.ts` with:
  - `useTodayBoard`;
  - `summarise(session)` (counts, progress parts, `nowServing`, `nextInLine`, `callOrder`);
  - the RPC wrappers `startSession`, `pauseSession`, `resumeSession`, `callNext(sessionId)` (always `p_finish_current: true`), `markDone`, `endSession`;
  - `useMinuteTick()`.
- `bookAppointment` gains an optional `checkInNow` argument.
- `useRefreshBookings` also invalidates `["today-board"]`.
- Unit-free check: typecheck, plus a dev-only log in `/dev` of `summarise` for the seeded day. Remove the log before the commit.

### 3. Today stack and routes

- Replace `src/app/(app)/(tabs)/today.tsx` with a `today/` folder:
  - `_layout.tsx` (Stack, `headerShown: false` for inner screens, as `bookings/_layout.tsx` does);
  - `index.tsx`;
  - `session/[session]/index.tsx`, `session/[session]/end.tsx`;
  - `walk-in.tsx`, `new.tsx`;
  - `booking/[appointment]/index.tsx`, `reschedule.tsx` and `cancel.tsx`.
- The tab keeps its name `today`, title and icon. Check that the tab header still shows on `/today` only, as on Bookings.
- Placeholders render until steps 4–7 fill them.

### 4. Today screen (06)

- Add `NowServing` and `NextInLine` to `src/components/queue/`.
- `SessionCard` gets an `ended` variant: neutral badge, upcoming edge, dimmed. It shows in the dev gallery (`?section=session-card`).
- Build `today/index.tsx` as described under Decisions, including the chips, search, Fab, states, live updates and minute tick.
- Compare in the simulator with `06_today_staff_home/screen.png`, after starting Dr Ravi Kumar's seeded session from the card.

### 5. Session Board (07)

- Build `today/session/[session]/index.tsx` as described under Decisions: header list, Other sessions today, search with `?find=1` focus, rows, dock variants and the ended view.
- Compare with `07_session_board/screen.png` (with the new placeholder text) at rest, and with `07b_session_board_scrolled/screen.png` scrolled.

### 6. Walk In (12d)

- Add `walkInSessionId` to `BookingForm` (`src/components/booking/booking-form.tsx`), plus the locked Session card (`WalkInSession` in `src/components/booking/`).
- `today/walk-in.tsx` passes `root="/today/booking"`.
- Compare with `12d_walk_in/screen.png`.

### 7. End Session (18b)

- Build `today/session/[session]/end.tsx`. Compare with `18b_end_session_confirm/screen.png`.

### 8. Languages, docs and checks

- Add English, Hindi and Marathi strings for every new key; run `npm run i18n:check`.
- Run `break-ui` on Today and the board: long doctor and patient names, Hindi and Marathi, 3-digit tokens, 100 waiting, no limit.
- Rename the roadmap's "plan 18" mentions to "launch readiness" in `AGENTS.md`, `docs/architecture.md` and `feature_prompts/product/merchant/05-v1-build-roadmap.md`. Add a line to the roadmap table noting that item 13 was built as plan 18.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check`, `scripts/db-test.sh` (full suite) and `node scripts/realtime-check.mjs` all pass.
- Simulator screenshots, signed in as `staff@demo.arogyasetu.test`, each compared with its design and every difference listed:
  - 06 with one live, one upcoming and one ended session;
  - 07 live;
  - 07 paused;
  - 12d;
  - 18b;
  - 06 in Hindi;
  - 07 in Marathi.
- Flows in the simulator:
  1. Start Dr Ravi Kumar's session from Today: the badge turns Live.
  2. Call Next: token 1 is now serving. Call Next again: token 1 is done and the next checked-in token is serving; Done goes up by 1.
  3. Check In a booked row on the board: it moves into call order and Waiting goes up.
  4. Walk In a new patient: the slip shows a new token, checked in, and the board lists them last in call order.
  5. Pause: the card reads "Doctor on break / Paused 0 min ago" and Call Next is replaced by Resume. Resume.
  6. Checkout: Now serving clears to "No one with the doctor".
  7. End Session → 18b counts match the board → End Session: Today shows the card under Ended with final counts; the board is read-only.
  8. Sign in as `owner@…`: steps 1, 2 and 5 work (no `not_allowed`).
- Live, in `TODO.md` for you: two devices on Today, where an action on one shows on the other within a couple of seconds.

## AGENTS.md updates

- **Flow decisions:**
  - add a Today and board bullet: cards per session (live, paused, upcoming, then ended; cancelled hidden), chips, Now serving, next two;
  - Call Next finishes the current visit and calls the next (`call_next(p_finish_current)`); Checkout = `mark_done` until 17; End Session = 18b (`not_seen`) until 18;
  - Walk In = 12d (`p_check_in_now`); routes under `/today`.
- Replace "Doctor or staff can mark a visit done" with "The session's doctor, staff, owners and admins run the queue; other doctors can't."
- **Who owns what → Long lists:** add the board's exception: the search scrolls in with the session card and sticks under the header (`stickyHeaderIndices`); Check In only focuses it.
- Replace "until plan 18" with "until launch readiness".

## Design document updates

- Status table: new **Today and Session Board** row (built), evidence and manual checks; remove the "Other merchant screens" mention of 06/07.
- Planned routes: the `(app)/(tabs)/` row gains the today stack; drop the `(app)/session/[id]` row.
- Public functions: `call_next(p_session, p_finish_current)`. The Doctor's room row notes owners and admins.
- Data model: `sessions.paused_at`.
- Domain behaviour: Session states note `paused_at`. Queue order notes that the app computes the same order from the select.
- Frontend architecture, Lists: the board's header exception.
- "plan 18" → "launch readiness" throughout; `Last checked against` updated.

## Result

Built on `plan-18-today-board` (15 Nov 2026).

- **Backend:** migration `20261114182844_today_board_queue.sql` adds `sessions.paused_at`, `private.queue_roles()` (staff, owner, admin; used by `open_queue_session`, `mark_done`, `mark_not_here` and `session_end`), and `call_next(p_session, p_finish_current)`. 21 new tests in `05_booking_queue.sql`; one old test changed from "owners can't close visits" to "another doctor can't". Full suite: 578 passed, races passed.
- **App:** `use-today.ts` (one select, call order, counts, RPC wrappers, minute tick). `src/components/queue/`: `BoardCard`, `NowServing`, `QueueEntry`, `TodayCard`, `TodayScreen`, `BoardScreen`, `EndSession` and `useQueueAction`. `WalkInSession`, plus walk-in mode in `BookingForm`. The `/today` stack has the board, end, walk-in, new and booking routes.
- **Component variants:** TokenStub `empty` (NOW over "--"); SessionCard `ended`, a null limit, and a hidden chamber when there is none; Button sizes `card` (48pt) and `tile` (icon over a 13px label); the done toast gains an `error` tone (alert icon plus the translated code) for one-tap queue errors.
- **Differences from the plan text:**
  - The board's header is `SessionCard` (via `BoardCard`), as drawn in 07, not `SessionSummary`.
  - Ended cards aren't dimmed, to keep text contrast; their neutral badge and grey edges mark them.
  - Today's chips hide statuses with no sessions, as the design shows only the ones present.
  - Today's header shows the hospital's day, not the phone's.
  - FlashList draws the stuck search as a separate copy. The board keeps a ref for each copy, focuses the visible one, and adds room below the rows while there's text, so a stuck search can't snap back mid-typing.
  - New Patient returns to `/today/new` and `/today/walk-in?session=` as well, through an allow-list.
- **Checked:** 06, 07 (at rest), 12d and 18b in the iOS simulator (Expo Go) against a live demo session. Fixed after comparing: the End Session tile label was cut off (tiles now use the 13px `badge` style), the Other sessions chevron, the missing chamber, and the header date.
- **Not checked by Claude:**
  - the scrolled board (07b) and tapping through the actions, because the simulator can't be scrolled or tapped from here;
  - Hindi and Marathi screenshots and `break-ui`.

  The first two are in `TODO.md`.
