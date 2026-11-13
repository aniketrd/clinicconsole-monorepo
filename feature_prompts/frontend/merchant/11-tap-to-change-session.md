# 11 · Tap a session to change it

Status: approved
Scope: frontend (merchant)

## Goal

A doctor taps a session on their Schedule tab (29), or a one-day change, and lands in Change a Day (22) with that date chosen and that session's options open. In 22, an open session can be folded again with a Close button, and tapping a closed card opens it.

## Decisions

- Tapping a session on 29 opens 22, not an inline editor. 22 keeps owning booked patients, Apply and Discard (user, 12 Nov 2026).
- 22 takes optional route params `date` (YYYY-MM-DD) and `session` (session id). The date is chosen if it is inside the booking window; the session opens if it is on that date and changeable (scheduled). Otherwise the param is ignored and 22 opens as it does today.
- Only changeable sessions are tappable on 29. Live, paused, ended and cancelled cards stay plain, with no press feedback.
- While a card is open in 22, the corner action reads **Close**, a tonal `sm` button with an X icon, in the slot where **Change** was. Tapping it, or the card's header row, folds the card (user's choice was "Change becomes Close").
  - Default: the button sits at the bottom right of the open card, where Change sits on a closed card, so it doesn't jump. The header keeps the design's badge.
- Folding keeps the planned change. The closed card shows its badge and caption (New Time, "Starts 1 hour late"), and Apply still counts it. Choosing **No change** is how a plan is undone.
- Tapping anywhere on a closed, changeable card in 22 opens it, the same as **Change**. Press feedback goes through `PressableScale`.
- Default: rows under "Coming up" (29) and "Changes to one day" (20) are tappable too.
  - A New Time row opens 22 on that date with the session open.
  - A cancelled row opens 22 on that date only, because a cancelled session can't be changed.
  - On 20, staff go to the staff route and the doctor goes to their own route, using the base path 20 already has.
- No new tokens, strings beyond `changeDay.close` and an accessibility hint (`changeDay.tapToChange`) in en/hi/mr, and no backend change.

## Out of scope

- Editing a session inline on 29.
- Changing live or paused sessions. The database still allows only scheduled ones.
- Tapping sessions in the patient queue or booking screens.

## Steps

### 1. Design first

- `design/merchant-mobile/01 Screens/22_change_one_day/code.html`: in the open Morning card, add the tonal `sm` **Close** button (X icon) under the radio list, right-aligned. Re-render `screen.png` with the same headless render used in plan 10 step 8.
- `29_schedule`: no visual change. Add a note to README row 29 that a changeable card opens 22 on that session.
- DESIGN.md (mobile, then copy to web): one line on the DaySessionCard row: "pressable when changeable; open card folds with Close".

### 2. Change a Day (22) takes a date and a session

- `src/components/doctor/change-day.tsx`: `ChangeDay` gains `initialDate?` and `initialSession?`.
  - The initial `day` is `initialDate` when it is a chip key.
  - `openId` is `initialSession` when that session is on the chosen date and `isOpen(session)`. Apply this once, after the sessions load.
  - If the opened card is below the fold, scroll it into view.
- Read `date` and `session` with `useLocalSearchParams` in both 22 routes: `schedule/day.tsx` and `staff/doctor/[doctor]/day.tsx`.

### 3. Close and tap-to-open in 22

- `DaySessionCard` (`src/components/ui/day-session-card`):
  - Optional `onPress` makes a closed card pressable through `PressableScale`, with `accessibilityRole="button"` and a hint.
  - Optional `onHeaderPress` lets the open card fold.
  - An open card renders `action` after its children, in the same right-aligned slot.
- `SessionChange`:
  - Closed and changeable: `action` is **Change** and `onPress` opens the card.
  - Open: `action` is **Close** (`ButtonIcon as={X}`) and `onClose` sets `openId` to null.
  - Both are disabled while applying.

### 4. Tap a session on 29 and change rows on 20 and 29

- `schedule-screen.tsx`: a changeable `ScheduleSession` gets `onPress` that pushes `/schedule/day?date=<session_date>&session=<id>`.
- `DayChangeRow`: optional `onPress`, wrapped in `PressableScale`.
  - 29 "Coming up" pushes the doctor's own 22.
  - 20 "Changes to one day" pushes `<base>/day?…`.
  - Add `session` only for New Time rows.
- Gallery "Day sessions": show a pressable card and an open card with Close.

### 5. Close out

Run Verification, then:
- add `## Result` to this plan and set Status;
- update `TODO.md`, `architecture.md` and AGENTS.md (below).

## Verification

- `npm run lint`, `npm run typecheck` and `npm run i18n:check` pass.
- Simulator as `meera@`, screenshots compared with the design:
  - On 29, tapping today's upcoming Morning opens 22 on Today with Morning open.
  - A Live or Ended card does nothing when tapped.
  - On 29, tapping a New Time row under "Coming up" opens 22 on that date with the session open.
  - A cancelled row opens 22 on that date with nothing open.
- On 22:
  - Close folds the open card, and its planned change stays (badge, caption, Apply count).
  - Tapping the header of an open card folds it.
  - Tapping a closed card opens it, and the open card's Close sits where Change was.
  - Discard and Back still leave without changes.
- As `owner@`, tapping a row under "Changes to one day" on 20 opens the staff 22 on that date.
- Hindi: the Close label and long part names fit.

## AGENTS.md updates

Under Flow decisions, Schedules: "Tapping a changeable session on 29, or a one-day change on 20/29, opens 22 on that date and session; an open session in 22 folds with Close and keeps its plan."

## Design document updates

- `docs/architecture.md`: the routes table (22 takes `date` and `session`), the plan status row for plan 11, and "Last checked against".

## Result

Built on branch `plan-11-tap-to-change-session`.

- **Design:** 22's open card has a tonal Close (X) button at its bottom right. Changed in code.html, screen.png and 02 PNG. The DESIGN.md card row is updated (mobile and web), and so is README row 29.
- **`DaySessionCard`:**
  - `onPress` makes a closed card pressable through `PressableScale` (.98).
  - `onHeaderPress` folds an open card.
  - An open card puts `action` bottom right.
- **22 (`change-day.tsx`):**
  - It takes `initialDate` and `initialSession` from the `date` and `session` route params, in both routes.
  - The tapped session opens without an effect: `openId` stays undefined until the user opens or closes a card.
  - A date outside the booking window falls back to Today.
  - Close and the header fold the card and keep its plan; tapping a closed card opens it.
- **29:** a scheduled session pushes `/schedule/day?date=&session=`. `DayChangeRow` takes `base`, so it is tappable on 20 and 29; cancelled rows open only the date.
- **Strings:** `changeDay.close` and `changeDay.tapToChange` in en/hi/mr. The gallery shows Close and a pressable card.
- **Checks:**
  - Lint (0 errors), typecheck and `i18n:check` pass.
  - Simulator as Meera: opening `/schedule/day` with Mon 16 Nov's Evening chooses Mon 16 Nov and opens Evening. The open card's Close matches design 22.
- **Not checked:** real taps. The Expo tap tool had no local device connection. They are in `TODO.md` under Plan 11.

## Remaining

The Plan 11 checks in `TODO.md`; set Status: done once they pass.
