# 13 · Past sessions: locked after their end, a week of history, a session screen

Status: approved
Scope: frontend (merchant) + backend

## Goal

- Once a session's end time has passed, it can't be changed. This applies in the app and in the database.
- The Schedule tab (29) and Change a Day (22) show the last 7 days, read-only, to the left of Today.
- Tapping any session on 29 opens a session screen (30, interim). It shows the session's header card and a pencil **Edit** button that opens 22 on that session while it can still change. The queue itself (07/08) comes in a later plan.

## Decisions

- **The rule** (user, 13 Nov 2026): a session whose end time has passed can't be edited; before that it can, even after its start time.
  - "Passed" means the date is before today, or the date is today and the end time is at or before now, in the hospital's time zone.
  - Live and paused sessions follow the queue screens as before. This plan only locks `scheduled` sessions, and restore (plan 12) already uses the same rule.
- **The database:** `session_change_day` and `session_cancel_day` refuse a `scheduled` session whose end has passed, with `invalid_date`.
  - `session_cancel_day` on a live or paused session is unchanged, because ending a running day goes through it (18).
- **A missed session** (scheduled, end passed, never started):
  - It shows a neutral **Time passed** badge (TimerOff icon) and the caption "Not started · can't be changed now" (29b).
  - It can't be changed: 22 can't open it, and on 29 the tap opens the session screen without Edit.
  - The 23:00 job still closes it as Ended.
- **History** (user): 7 days back on 29 and 22.
  - The chips run from 7 days ago to the end of the booking window. The day before Today reads "Yesterday"; older days read weekday + date.
  - The strip opens on Today, scrolled so the Today chip is first in view, with the past chips a swipe to the left (29c).
  - The date picker in 22 allows the same range.
- **Session screen (30, interim; user, 13 Nov 2026)**, route `/schedule/view/[session]`:
  - Every session card on 29 opens it, in any state: Upcoming, Live, Paused, Ended, Cancelled, Time passed, or on a past date. This replaces plans 11 and 12's "29 opens 22".
  - The inner header reads "Session".
  - The header card follows 08's session card: part tile, "{Part} Session", times, then "{day, date} · Chamber {n}", and the status badge. Below that come the progress bar and Done / Waiting / Booked tiles. Done = completed, Waiting = checked in, Booked = booked/limit; the bar shows done : waiting : booked-not-arrived : free.
  - A tonal `sm` **Edit** (pencil) sits bottom right of the card. It shows only when 22 can change the session (upcoming or live/paused and not passed, or restorable) and opens `/schedule/day?date=&session=`.
  - Below the card, a card reads "Queue coming soon · Check-in, call next and the patient list for this session arrive in a later update."
  - Loading, error and not-found states use the existing patterns.
- **Live and Paused sessions** (user, 13 Nov 2026) can change their end time and token limit until the end time passes.
  - In 22 their card opens to No change / Change End Time / Change Token Limit.
  - Change End Time shows only the End field; the start is fixed. The new end must be later than now (hospital time zone) and later than the start.
  - The limit can't go below the number booked.
  - No start-time change and no cancel; ending stays with the queue's End Session.
  - The database: `session_change_day` accepts `live` and `paused` when the start time is unchanged and the new end is in the future (else `invalid_times` / `invalid_date`). Paused and live sessions are never auto-cancelled or moved.
  - The closed card's caption is "Ends at {time}" or "Token limit {n}". The badge stays Live/Paused with the planned-change badge rules as for upcoming sessions.
  - 22 shows no drawing for these options; they use the same radio list and fields as 22.
- **One rule for icons** (user, 13 Nov 2026):
  - A round tonal **pencil** in a card's top-right corner (or at a row's end) opens an **editor**:
    - 29's session cards → 22, only while the session can change (Upcoming, New Time, Live, Paused, restorable);
    - 29's Not scheduled card → 22 Add Session;
    - 29's weekly rows → 21;
    - 30's Edit → 22;
    - 19's and 20's profile pencils;
    - 20's weekly part cards → 21 (changed from chevrons).
  - A muted **chevron** stays only on list rows that open a details screen: 23, 25c and 26.
  - On 29, tapping a session card anywhere except its pencil opens the details (30), with no icon. Passed, ended and past cards show no pencil.
  - Add this rule to DESIGN.md, in the components section.
- **29's bottom buttons removed** (user, 13 Nov 2026): no Change a Day and no Edit Weekly button. Their jobs move to these entry points:
  - **Not scheduled cards on 29**, on today and future dates, one for each part with no session:
    - The card is greyed: a `field` fill, no shadow, the part tile and name at reduced opacity, "Not scheduled" muted, and a round pencil (label "Add session").
    - The whole card opens `/schedule/day?date=<date>&add=<part>`: 22 on that date with that part's Add Session card open. This works like 20's "Not set" rows, with no toast.
    - 22 learns an `add` param, so the open card can be `add:<part>`.
    - Past dates show none.
    - DaySessionCard gets a `look="empty"` variant and a trailing slot (chevron or pencil) beside the badge (no hardcoded colours).
  - **The doctor's own profile moves to Account** (user, 13 Nov 2026): 29 has no pencil by the chamber.
    - Design 26 gets a "My doctor profile" row (sky stethoscope tile, "Details, chamber, late arrivals", chevron → their 20) for doctors. It is built with the Account plan.
    - For now, the avatar on every app header opens a placeholder Account screen: route `/account`, `PlaceholderScreen` titled "Account", with its Sign out.
    - Until Account is built, doctors' details and late-arrival gap are edited by owners and admins from Staff.
  - The weekly rows (21) stay, and each session's edit goes through 30.
- **Weekly schedule rows on 29** (user, 13 Nov 2026): each row (Morning, Afternoon, Evening) is pressable, with a small round pencil (32pt, `HIT_SLOP`, label "Edit {part}") after its caption. It opens that part's editor `/schedule/session/<part>` (21). A part that isn't set opens 21 to add it.
- **Change a Day (22)** keeps tap-to-open on its own cards (plans 11–12). Its passed cards can't be tapped.
- **On a past date:**
  - Cards keep their status badges (Ended, Cancelled with its note and counts). In 22 nothing can be tapped; on 29 each opens the session screen.
  - 22 shows no Not scheduled cards, no "Set a change for each" and no "Only this date changes" note. Apply stays "No change".
  - With no sessions, the empty text shows ("No sessions on this day." on 29, "No sessions on this date." on 22).
- **Removed** (user, 13 Nov 2026): "Coming up" on 29 and "Changes to one day" on 20. The date strip and each card's badge already show every date's exceptions.
  - On 20, the Change a Day button stays where the list was.
  - `DayChangeRow` and its strings are deleted if nothing else uses them.
  - The designs 20, 29, 29b and 29c are updated.
- **Unchanged:** today's Not scheduled cards stay; Add is refused by the database when the chosen end has passed (plan 12).
- **New strings** (en/hi/mr): `schedule.yesterday`, `doctor.badgeTimePassed`, `changeDay.timePassed`, `sessionView.title`, `sessionView.name` ("{{part}} Session"), `sessionView.done`, `sessionView.waiting`, `sessionView.booked`, `sessionView.edit`, `sessionView.soonTitle`, `sessionView.soonBody`. **New icon:** TimerOff.
- **No new tokens.**
  - The design changes are 29b, 29c and 30 (approved drawings). 22 on a past date uses the same cards and needs no new drawing.
  - The progress bar and tiles use the status colours as on 08 (mint done, butter waiting, peach booked, tonal free).

## Out of scope

- History beyond 7 days, and per-patient history (Bookings 28 and the patient screens, later plans).
- Changing live or paused sessions from 22.
- The real queue on the session screen (07/08: patient list, check-in, call next, pause, end); a later plan replaces 30's placeholder card.
- Opening the session screen from the staff side (20/22); only 29 links to it for now.

## Steps

### 1. Design (drawings approved)

- Copy 20, 26, 29, 29b, 29c and 30 to `02 PNG` (20 and 29 lose their change lists; 20's part cards use pencils).
- Update the README table, `index.html` (51 screens) and DESIGN.md (mobile and web): the day-session-card row (Time passed badge, history chips) and a Session header card row (interim 30).

### 2. Database

- **Migration** `supabase migration new lock_passed_sessions`:
  - `private.session_passed(p_session public.sessions) returns boolean`: the date is before today, or the date is today and the end is at or before local now.
  - Redefine `public.session_change_day` and `public.session_cancel_day` from their latest definitions.
    - Both: after the session lock, add `if v_session.status = 'scheduled' and private.session_passed(v_session) then perform private.fail('invalid_date'); end if;`.
    - `session_change_day` also accepts `live` and `paused`, only with an unchanged start and an end later than local now. A passed live session gives `invalid_date`. The `where status = <locked status>` guard stays.
    - Keep everything else the same.
  - Keep the grants.
- **Tests** in `03_schedule.sql`:
  - change_day and cancel_day on a past scheduled session give `invalid_date`;
  - change_day on a live session: a later end or a new limit works, a new start gives `invalid_times`, and an end in the past gives `invalid_date`;
  - they still work on a future one.
  - For today's passed case, insert a session for yesterday as status `scheduled`.
- `supabase db push` and `scripts/db-test.sh`. Regenerate the types if the signatures change; they shouldn't.

### 3. App

- **`use-doctor`:** add `isPassed(session, tz)`. `canRestore` stays as is.
- **`SessionStatusBadge`:** `scheduled` + passed → the neutral Time passed badge. It needs the time zone, so add a `timeZone` prop.
- **`DateChipStrip`:** an optional `scrollTo` key, scrolled into view on mount without animation (the Today chip).
- **`schedule-screen.tsx`:**
  - Sessions load from `hospitalDay(tz, -7)`. Chips run from −7 to the end of the window, with Yesterday.
  - A passed session gets the caption and isn't tappable.
  - Remove the Coming up section.
- **`change-day.tsx`:**
  - Same range and chips; the picker's `minimumDate` is 7 days back.
  - `editable` adds `&& !isPassed`.
  - On a past date: no missing-part cards, no setEach caption, no info note.
  - Keep the `noSessions` empty text for past dates.

### 4. Session screen (30)

- `src/components/doctor/session-view.tsx`: a `SessionView` that reads one session with its appointment statuses, plus the doctor's chamber and the hospital time zone.
  - Build the card from `Card`, `SessionTile`, `SessionStatusBadge`, the tiles and the bar. If a "session summary" component doesn't fit `src/components/ui`, add one there (`ui/session-summary`) so 08/07 can reuse it later.
  - Edit is shown when `editable`.
  - The placeholder notice.
- Route `src/app/(app)/(tabs)/schedule/view/[session].tsx` inside `MyDoctor`. A session that isn't the doctor's shows not found.
- `schedule-screen.tsx`: every card's `onPress` pushes `/schedule/view/<id>`. Changeable session cards and Not scheduled cards show the pencil (its own press target, pushing 22); the rest of a session card pushes 30.
- `schedule-screen.tsx`: remove the Change a Day / Edit Weekly buttons. Add Not scheduled cards for missing parts on today and future dates (they push `/schedule/day?date=&add=<part>`).
- `src/app/(app)/account.tsx`: `PlaceholderScreen` (title `account.title`). `AppHeader` defaults `onAvatarPress` to `router.push("/account")`.
- `change-day.tsx` + both 22 routes: the `add` param opens that part's Add Session card.
- `schedule-screen.tsx` `WeeklyRow`: `PressableScale` (.98) with the pencil, pushing `/schedule/session/<part>`.
- `doctor-screen.tsx` (20): remove "Changes to one day", keeping the Change a Day button. The part cards' (`PartCard`) chevron becomes the round pencil, in the card's top-right corner like the profile card's pencil.

### 5. Close out

- Verification, `## Result` and `TODO.md`.
- `architecture.md`: data rules, functions, screens and "Last checked against".
- AGENTS.md: the rule in the Schedules flow decision.

## Verification

- `scripts/db-test.sh` passes with the new tests. Lint, typecheck and `i18n:check` pass.
- Simulator as Meera, compared with 29b and 29c:
  - 29 opens on Today, with Yesterday and older chips to the left.
  - Yesterday shows its sessions read-only.
  - A scheduled session today whose end has passed shows Time passed. Tapping it opens 30 without Edit.
  - Tapping an Upcoming session opens 30 with Edit; Edit opens 22 on it. Ended, Live and past sessions open 30 without Edit.
- In 22 on a past date, cards are read-only and there are no Not scheduled cards.
- Hindi: the Yesterday chip and the Time passed badge fit.

## AGENTS.md updates

Schedules flow decision: add "A session can be changed until its end time; after that, and on past dates (shown 7 days back on 29 and 22), it is read-only."

## Design document updates

- `docs/architecture.md`: the session rules (passed sessions locked, enforced by the database), the functions note, the screens (29b, 29c), the status row for plan 13 and "Last checked against".

## Result

Built on branch `plan-13-past-sessions`, on top of plan 12.

- **Design:**
  - 20 (part pencils, no change list), 26 (My doctor profile row) and 29 (no buttons or Coming up; pencils; Not scheduled card).
  - New 29b, 29c and 30.
  - DESIGN.md (mobile and web) has the "Pencil vs chevron" rule and the updated day-session-card row. The README, index (51 screens) and PNGs are updated.
- **Database** (`20261113080922_lock_passed_sessions.sql`, pushed to dev):
  - `private.session_passed`.
  - `session_change_day` refuses a passed session, and accepts live or paused for the end and limit only.
  - `session_cancel_day` refuses a passed scheduled session.
  - 7 new tests; all DB tests pass. Types regenerated.
- **App:**
  - `use-doctor`: `isPassed`, `canChange`, `partOf` (shared) and `useDaySession`. `isDayChange` and `DayChangeRow` are removed.
  - New UI components: `EditButton` and `SessionSummary`. `DaySessionCard` gets the `empty` look and the `trailing` slot; `DateChipStrip` gets `scrollTo`. `SessionStatusBadge` shows Time passed.
  - `schedule-screen.tsx` rewritten. `change-day.tsx` adds history, live options and the `add` param.
  - `session-view.tsx` and route `schedule/view/[session]`. `/account` placeholder; the avatar opens it by default. 20's part cards get pencils.
  - Strings in en/hi/mr. Unused change-list strings are removed.
- **Checks:**
  - Lint (0 errors), typecheck and `i18n:check` pass.
  - Simulator: 29 as Meera at 13:24 showed Time passed on the Morning, a greyed Afternoon with a pencil, and a restorable Evening with a pencil (29b). 30 for the Evening matched design 30. 20 as owner showed the part pencils.
- **Not checked:** taps, Apply on a live session, and Hindi/Marathi on screen. These are in `TODO.md`.

## Remaining

The Plan 13 checks in `TODO.md`; set Status: done once they pass.

## Change after review: chevrons, no pencils (user, 13 Nov 2026)

The round pencil buttons looked too heavy. This replaces every pencil decision above:
- **Each card or row has one destination, marked with a muted chevron** (DESIGN.md "Chevron"):
  - 29: session card → 30; Not scheduled card → 22 Add Session; weekly row → 21.
  - 20: profile card → 20b (the pencil button is gone); part cards → 21 (chevron level with the part name).
  - 30: Edit becomes a "Change this session ›" row under a divider in the session card. It shows only while the session can change and opens 22.
- **Removed:** `EditButton` (`ui/edit-button`), the `schedule.editSession`, `addSession` and `editPart` strings, and `sessionView.edit`.
- **Added:** the `sessionView.changeSession` string. `SessionSummary`'s `action` slot becomes `footer`.
- **Design:** 20, 29, 29b, 29c and 30 re-drawn, and the PNGs copied. DESIGN.md's "Pencil vs chevron" row is now "Chevron".

## Change after review: ⋮ menu on 29's session cards (user, 13 Nov 2026)

On the Schedule page, changing a session is a main job, so it gets quicker access than two levels deep:
- **The ⋮ menu:**
  - A vertical ⋮ sits beside the badge on cards that can still change. The card itself still opens 30. Cards that can't change show no icon.
  - The menu lists only what applies: upcoming → Change time, Change token limit, Cancel this date (rose, after a divider); live or paused → Change end time, Change token limit; cancelled and not over → Restore session.
  - Each item opens `/schedule/day?date=&session=&option=<time|limit|cancel|restore>`, and 22 preselects that option. It is only a plan, so nothing changes until Apply.
- **Built with gluestack's `Menu`** (already installed), restyled in the component: a white card, 16 radius, `shadow-card`, 44pt rows; it enters at 0.95 scale over 160ms and exits in 120ms.
- **New strings:** `schedule.cancelThisDate` and `schedule.sessionOptions`. **New icon:** `EllipsisVertical`.
- **Design:** 29, 29b and 29c redrawn, plus the new 29d (menu open). DESIGN.md gains a "Menu (⋮)" row (mobile and web).
- **Back to Today** (user, 13 Nov 2026): tapping the "Schedule" title selects Today and scrolls the date strip back to it, animated. This adds `AppHeader` tab `onTitlePress`/`titleHint`, `DateChipStrip` `scrollNonce`, and the string `schedule.backToToday`.
