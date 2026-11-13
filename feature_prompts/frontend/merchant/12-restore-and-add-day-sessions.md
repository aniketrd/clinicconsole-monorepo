# 12 · Restore a cancelled session and add a session for one date

Status: approved
Scope: frontend (merchant) + backend

## Goal

In Change a Day (22), owners, admins and the doctor can:
- restore a cancelled session that isn't over yet;
- add a session for a part (Morning, Afternoon, Evening) that has none on that date.

Both affect that date only. Closed session cards lose their Change button: tapping the card opens it.

## Decisions

- **Restore** reopens the session with no patients (user, 12 Nov 2026).
  - Patients moved or cancelled when it was cancelled stay where they are. The card says so.
  - Tokens are never reused: `next_token` keeps counting.
- **Which sessions can be restored:** any cancelled one in the booking window whose end time hasn't passed (in the hospital's time zone). That includes ones cancelled by hand and ones cancelled by a weekly edit (user).
  - A restored session becomes a one-date change (`is_custom = true`, `auto_cancelled = false`, `cancel_note` cleared), so weekly edits no longer touch it.
  - This replaces the rule "a day cancelled on purpose stays cancelled": it stays cancelled unless someone restores it in 22.
- **Add** asks for start, end and an optional token limit (user).
  - The fields are the same controls as 21. Start and end begin at the part's default hours (`PART_DEFAULTS`); the limit is off, and turning it on starts at 30.
  - The new session has no block (`block_id` null) and `is_custom = true`. Only that date gets it.
- **One session per part per date.**
  - Add is refused when the doctor already has a session of that part on that date, in any status (`session_exists`).
  - A cancelled one is restored instead.
- **Overlaps:** Add and Restore are refused when the times overlap another session of the doctor that day that isn't cancelled (`session_overlap`).
  - Change Time keeps today's behaviour (only the same start time is refused). Overlap checks for Change Time and weekly edits are listed in `docs/feature-ideas.md`.
- **The weekly generator** no longer creates a session on a date where the doctor already has one of that part.
  - This prevents a second Afternoon when a weekly Afternoon is added later.
  - It also means a part cancelled by hand on a date isn't recreated there. That was already true.
- **No Change button** (user): closed cards in 22 show only their caption, and tapping the whole card opens it. An open card keeps Close. This replaces plan 11's Change button.
  - The design changes are in 22 and the new 22b and 22c (approved drawings).
- **Cards in 22, in part order:**
  - A part with a session shows that session.
  - A part without one shows a "Not scheduled" card: muted title, caption "Tap to add a session on this date", no badge.
  - A session with an unknown part name comes after them.
- **Options when a card opens:**
  - Cancelled and not over: Keep Cancelled / Restore Session, then the note "Patients moved or cancelled before stay where they are." Badge when planned: mint **Restore** (RotateCcw). Closed caption: "Reopens for new bookings".
  - Not scheduled: Not Scheduled / Add Session. With Add Session, Start and End fields and a token limit SwitchRow + Stepper on a white panel follow. Badge: mint **New** (Plus). Closed caption: "Added for this date only"; the count shows "Limit {n}" when a limit is set.
  - Live, paused, ended, and cancelled sessions that are over can't be tapped, as now.
- **Apply:**
  - Restores and adds run first, then the existing changes, each group in start-time order. Each one counts as a change on the Apply button.
  - A restored or added session isn't offered as a Reschedule All target in the same Apply. The target list comes from what already exists.
  - A failure stops Apply as now.
- **29:** a cancelled session that isn't over can be tapped too, and opens 22 on it. 29 doesn't show Not scheduled cards: a doctor adds a session through Change a Day.
- **Roles:** the new functions use `private.require_doctor_or(doctor, owner/admin)` and the write rate limit, like `session_change_day`.
  - Retrying Add is safe because of the one-per-part rule, so no `client_request_id` is needed.
- **New strings** (en/hi/mr):
  - `changeDay.optKeepCancelled`, `optRestore`, `restoreNote`, `badgeRestore`, `willRestore`;
  - `notScheduled`, `tapToAdd`, `optNotScheduled`, `optAdd`, `badgeNew`, `addedThisDate`, `limitOnly`;
  - error codes `session_exists`, `session_overlap`, `invalid_date`, `invalid_part`.
- **No new tokens.** Mint badges and the white panel use existing variants.

## Out of scope

- Moving patients back into a restored session.
- Adding a part to 29 directly, and custom part names.
- Overlap checks for Change Time and weekly edits (listed in `docs/feature-ideas.md`).

## Steps

### 1. Design (done before approval)

- **22:** remove the Change buttons from closed cards.
- **22b** `22b_change_day_add_restore`: cancelled Morning open with Restore chosen; Afternoon Not scheduled.
- **22c** `22c_change_day_add_session`: Morning planned Restore (closed); Afternoon open with Add Session, times and token limit.
- Copy the PNGs to `02 PNG`, then update the README table, `index.html` (48 screens) and the DESIGN.md day-session-card row (mobile, copied to web).

### 2. Database

- **Migration** `supabase migration new restore_and_add_day_sessions`:
  - `public.session_restore_day(p_session uuid) returns public.sessions`. Run the role check and rate limit, then `private.lock_session`. The status must be `cancelled` (else `status_changed`). The date must be in the booking window and the session not over (else `invalid_date`), with no overlap (else `session_overlap`). Then `update … where id = p_session and status = 'cancelled'` setting `status = 'scheduled'`, `auto_cancelled = false`, `is_custom = true`, `cancel_note = null`.
  - `public.session_add_day(p_doctor uuid, p_date date, p_name text, p_start_time time, p_end_time time, p_token_limit smallint default null) returns public.sessions`.
    - Run the role check and rate limit.
    - Validate in this order: the part (`invalid_part`), the times (`invalid_times`), the limit 1–500 (`invalid_token_limit`), the window and not over (`invalid_date`), and that the doctor is active.
    - Lock the doctor row `for update`.
    - Refuse `session_exists` and `session_overlap`.
    - Insert with `block_id null` and `is_custom true`. A `unique_violation` returns `session_conflict`.
  - `private.generate_sessions`: the insert also skips a date when `exists (select 1 from public.sessions o where o.doctor_id = v_block.doctor_id and o.session_date = day::date and o.name = v_block.name)`.
  - Grants: execute to `authenticated` only, the same pattern as the plan 10 functions.
- **Tests** in `supabase/tests/03_schedule.sql`:
  - restore works and keeps `next_token`;
  - restoring a scheduled session gives `status_changed`;
  - restoring after its end gives `invalid_date`;
  - a `staff` role is refused;
  - add works;
  - adding the same part twice gives `session_exists`;
  - an overlap gives `session_overlap`;
  - after adding a weekly block of that part, the generator leaves the date's one-off session alone and creates none.
- `supabase db push`, `scripts/db-test.sh`, then regenerate `packages/db-types`.

### 3. 22: cards per part, no Change button

- **`DaySessionCard`:**
  - The closed caption row loses its min height when there is no `action`.
  - Add a `muted` look for the title line of a Not scheduled card.
- **`change-day.tsx`:**
  - Build `slots` in part order (session or empty).
  - `Plan.kind` adds `restore` and `add`; an add plan holds start, end and limit.
  - Add `canRestore(session, now)` and `canAdd`. A card can be pressed when it is scheduled, restorable or empty.
  - Remove the Change button; Close stays.
  - Apply runs `session_restore_day` / `session_add_day` first.
- Error codes go into the error strings.

### 4. 29

- `ScheduleScreen`: a cancelled session that isn't over can be tapped (`canRestore`).
- Move `canRestore` into `use-doctor` so 22 and 29 share it.

### 5. Close out

- Verification, `## Result`, and the `TODO.md` checks.
- `architecture.md`: functions, data rules, status and "Last checked against".
- AGENTS.md: replace the "stays cancelled" rule in Backend with "restored only in 22"; add restore and add to the Schedules flow decision.
- `feature-ideas.md`: overlap checks.

## Verification

- `scripts/db-test.sh` passes, including the new tests. Lint, typecheck and `i18n:check` pass.
- **Simulator**, compared with 22, 22b and 22c in English and Hindi:
  - A cancelled future session opens with Keep Cancelled / Restore Session. Restore + Apply makes it Upcoming on 29.
  - A missing part shows Not scheduled. Add Session 14:00–17:00 with limit 30 + Apply shows Afternoon on that date in 29 and in 22. It doesn't appear on other dates or in the weekly card.
  - Adding at an overlapping time shows the overlap error on that card.
  - A closed card has no Change button; tapping it opens it, and Close folds it.
- Supabase: the restored session has `is_custom = true` and keeps `next_token`. The added session has `block_id` null.

## AGENTS.md updates

- **Backend:** add "A cancelled session comes back only through `session_restore_day` (22) or, when it was cancelled automatically, a weekly edit. Its patients stay where they were moved." Remove "so a day cancelled on purpose stays cancelled" wording if present.
- **Flow decisions, Schedules:** add "In 22, tapping a card opens it (no Change button); a cancelled session can be restored and a part with no session added, for that date only (one per part per date, no overlaps)."

## Design document updates

- `docs/architecture.md`:
  - the functions table (`session_restore_day`, `session_add_day`);
  - the sessions rules (restore, one per part per date, overlap, generator skip);
  - the screens list (22b, 22c);
  - the status row for plan 12;
  - "Last checked against".

## Result

Built on branch `plan-12-restore-add-sessions`, on top of plan 11.

- **Design:**
  - 22 lost its Change buttons.
  - New 22b (restore) and 22c (add) screens: PNGs, the README table, `index.html` (48 screens) and the DESIGN.md card row (mobile and web).
- **Database** (`20261113070326_restore_and_add_day_sessions.sql`, pushed to dev):
  - `session_restore_day` and `session_add_day`;
  - the private helpers `day_session_ahead` and `day_session_overlaps`;
  - the generator skips a date that already has the block's part.
  - 15 new pgTAP tests; every DB test file passes. `db-types` regenerated.
- **App:**
  - `canRestore` and `hospitalTime` in `use-doctor`.
  - `DaySessionTimes` gets a `muted` look. The caption row has no min height without an action.
  - `change-day.tsx`:
    - cards in part order with Not scheduled cards (`AddSession`);
    - a `restore` plan; no Change button;
    - Apply runs restores and adds first;
    - `CloseButton` is shared.
  - `schedule-screen.tsx`: a cancelled session not yet over can be tapped.
  - Strings in en/hi/mr, including three error codes. RotateCcw icon.
- **Checks:**
  - Lint (0 errors), typecheck and `i18n:check` pass. All DB tests pass.
  - In the simulator as Meera, today's cancelled Evening opened to Keep Cancelled / Restore Session (22b). The Afternoon showed Not scheduled. The add state matched 22c (shown with a temporary patch, since removed).
- **Not checked:** real taps and Apply in the app. The Expo tap tool has no local device connection. These are in `TODO.md` under Plan 12.

## Remaining

The Plan 12 checks in `TODO.md`; set Status: done once they pass.
