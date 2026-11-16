# 30 · Check out without calling the next patient

Status: done
Scope: frontend (merchant)

Builds on plan 23 (one Checkout, call next mode) and plan 25 (session controls: Pause and End wait for checkout). Branch `plan-30-checkout-without-calling`, made from `main`. No backend change: `mark_done` already checks out without calling, and `call_next` checks out and calls.

## Goal

Whoever runs the queue can check out the patient with the doctor without calling the next one, for example to pause the session afterwards. In the Checkout sheet opened from Today's card or the board's dock, a "Call token N next" switch decides whether the next patient is called. It is on by default.

## Decisions

From the user, 15 Nov. The options page with the review (https://claude.ai/code/artifact/c96a7757-c652-4a02-9fe6-f23df389f4cc) showed A (switch), B (second button) and C (Pause checks out).

- **Option A: a switch on the next patient.** B and C were not chosen.
- **Where the switch appears:** in call next mode only (`?next=1`). That is the sheet opened from Today card's Checkout step and the dock's Checkout primary while someone is waiting and the session is live.
  - It replaces 17b's Next row with the same content: the next patient's token stub, then "Call token N next" with "Name · age G" under it, then the switch.
- **The switch is on each time the sheet opens.** It is never remembered, so a forgotten "off" can't stall the queue.
- **Off:**
  - The primary reads **Checkout** with the LogOut icon (on: **Checkout · Call N** with the megaphone, as now).
  - The caption under the title reads "Nobody is called. Pause from the controls after." (on: "Then token N is called", as now).
  - The save uses `markDone` instead of `call_next(p_finish_current)`.
  - The toast is the plain "checked out" one.
- **Unchanged:**
  - Pause and End still wait for checkout (plan 25).
  - After a checkout-only nobody is with the doctor, so Pause and End are available.
  - Checkout opened from the patient card (Now serving, Now seeing) stays checkout-only with no switch.
  - Follow-up, note and fee work the same in both states.
- **Motion:** none. Flipping the switch swaps the button label and caption in place. This is an everyday action, so it gets press feedback only.
- **Every role** sees the switch: owner, admin, staff, and the session's doctor.

## Out of scope

- Pause checking the patient out (option C).
- Remembering the switch between checkouts.
- Any backend change.

## Steps

### 1. Design first (`design/merchant-mobile/`)

Load `emil-design-eng` and `apple-design`.

- **17b:** the Next row becomes the switch row (on), as on the options page.
- **New 17d, "Checkout sheet, call switched off":**
  - The switch is off and the caption reads "Nobody is called. Pause from the controls after."
  - The primary reads "Checkout" with the LogOut icon.
- Render both with the WebKit snapshot tool (2×, as in plan 29) and copy them to `02 PNG/`.
- **DESIGN.md:** the Checkout sheet rule and the Bottom dock rule say the primary opens the sheet in call next mode with the switch on, and that off checks out only. Add 17d to the inventory.
- Update the README (17b row, new 17d row, status line) and `01 Screens/index.html`.

Show the screens to the user before building.

### 2. App (`components/booking/checkout-visit.tsx`)

- Add `const [callOn, setCallOn] = useState(true)`.
  - `next` stays the board's next patient in call mode.
  - The effective `calling = callMode && callOn && next`.
- Replace the Next row with a card row: `TokenStub`, the "Call token N next" title, the name and age caption, and `Switch` bound to `callOn`.
  - Use the existing `SwitchRow` look if it fits; otherwise build the row from `Card`, `TokenStub` and `Switch`.
  - Accessibility label: "Call token N next".
- `submit`: `callMode && callOn` uses `callNext(session_id)` as now; otherwise `markDone`.
- Title caption, primary label and icon, and the toast follow `calling`.
- Strings (`en`, `hi`, `mr`): `checkout.callNextSwitch` ("Call token {{token}} next") and `checkout.nobodyCalled` ("Nobody is called. Pause from the controls after.").

### 3. Check, then docs

- Run `npm run lint`, `npm run typecheck` and `npm run i18n:check`.
- In the simulator, compare the sheet with 17b and 17d.
- Update product flows, the design document and `TODO.md`.

## Verification

- ✅ Lint, typecheck and `i18n:check` pass.
- From Today's card (live, patient inside, someone waiting):
  - Checkout opens with the switch on, "Then token N is called" and "Checkout · Call N". Confirm: token N is with the doctor.
  - Again, switch off: the caption and button change; confirm: nobody is with the doctor, the waiting count is unchanged, and Pause is now available. Tap Pause: the session pauses.
- The same from the board's dock, for staff, owner, admin and the session's doctor.
- With the switch off, follow-up and fee changes are saved as with it on.
- Open the sheet again after an off checkout: the switch is on.
- Checkout from the Now serving / Now seeing card: no switch, checkout only, as now.
- Hindi and Marathi: the switch row and caption fit at 390pt.

## AGENTS.md updates

- `docs/product-flows.md` (Tokens, queue and Today): the call next Checkout has a "Call token N next" switch, on by default and never remembered; off checks out only (`markDone`), so Pause and End become available.

## Design document updates

- `docs/architecture.md`, Today and Session Board row: add a plan 30 note (the switch, `markDone` when off), status and `Last checked against`.

## Result

Built 15 Nov 2026 on `plan-30-checkout-without-calling`.

- **Design:**
  - 17b's Next row is now the "Call token 4 next" switch row (on).
  - New 17d shows the switch off: "Nobody is called. Pause from the controls after." and "Checkout".
  - Both are rendered with WebKit at 2× and match the approved option A screens.
  - DESIGN.md (Checkout sheet, Bottom dock, inventory), the README and the index are updated.
- **App:**
  - `checkout-visit.tsx`: `nextUp` is the board's next patient, and `next` is set only while the switch is on, so the caption, button label and icon, the save (`call_next` or `markDone`) and the toast follow the switch.
  - `SwitchRow` gets an optional `leading` slot for the token stub.
  - Strings `checkout.callNextSwitch` and `checkout.nobodyCalled` in all three languages.
- **Checked:**
  - Typecheck, lint (0 errors) and `i18n:check` pass.
  - Not checked in the simulator: there was no live session with a patient inside, and I can't tap. The checks are in `TODO.md`.

