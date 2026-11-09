# 07b · Choose Hospital

Status: approved
Scope: frontend (merchant)

## Goal

Someone whose login belongs to more than one hospital signs in, picks the hospital they're working at today on Choose Hospital (design 02b), and lands on that hospital's Today, My queue or display. The choice holds until they sign out. Today they land on the dev tools (development) or a "coming soon" placeholder (production).

## Decisions

- Scope is 02b only (user, 9 Nov 2026). Forgot password (03a/03b) waits for custom email (plan 18). This is the second part of the roadmap's plan 07 row; plan 07 itself stays open for its manual checks.
- Flow F3: after the password, a login with several usable hospitals picks one; with exactly one it's skipped (already how `useCurrentMember` resolves). Usable = active membership in a hospital that isn't closed. Suspended hospitals are listed; once chosen, the existing read-only banner explains them. Removed and closed ones aren't listed.
- Route `src/app/choose-hospital.tsx`, top level like `sign-in.tsx`. `src/app/index.tsx` redirects the `choose-hospital` state there, replacing the dev-tools / placeholder fallback. Opened in any other state, the screen redirects to `/`.
- The first hospital is selected when the screen opens (as drawn in 02b), in `my_memberships()` order. **Continue** sets `useHospitalStore.hospitalId` (already saved, already cleared on sign-out) and `router.replace("/")`; the gate then routes by role. While that runs, the button shows its spinner.
- **Back** and **Use Another Account** both sign out (`signOutAndClear`) and go to `/sign-in`. There is no in-app switcher; to change hospital, sign out (product decision).
- Reuse `HospitalOption` (built for 04b on 9 Nov). Its role badge mapping moves into the component: it takes the role code (`owner | admin | doctor | staff | display`) and picks badge and label itself (Owner peach, Doctor sky, Staff mint, Admin lilac, Display neutral), so 04b and 02b can't drift. 04b and the gallery are updated to pass the role code.
- `AuthScreen` gets an optional `subtitle` shown 8px under the title (02b: "Signed in as …"). It's a new prop on the component, not classes on the screen.
- Strings go under a new `chooseHospital` namespace in `en`, `hi`, `mr`: title, signedInAs, oneAtATime, continue, useAnotherAccount. Claude drafts Hindi and Marathi; you review them at close-out.
- **Dev seed (needs your OK):** no demo login has two hospitals, so the screen can't be seen. Add a second demo hospital, *Sunrise City Clinic, Mumbai*, owned by the demo owner, with Dr Meera Iyer as a visiting doctor (a doctor row, no sessions). It goes in its own guarded block in `supabase/seed.sql` (skipped if the clinic exists) and is applied to the dev project with `supabase db push --include-seed`. No schema change. Side effect: the demo owner also sees two hospitals on 04b's Registered Hospitals.

### Design (02b Choose Hospital), from `code.html`

Top to bottom inside `AuthScreen` (16px gutter, 20px top padding, 16px gaps, Contact us footer):

1. **Header:** `AuthHeader` with back (signs out), mini mark + wordmark, EN▾.
2. **Title block** (8px gap): `page-title` "Choose Hospital"; `body` in `muted-foreground`: "Signed in as {email}".
3. **Hospitals** (radiogroup, 8px gap): one `HospitalOption` per usable membership. Card: 14px padding, `rounded-xl`, `shadow-rest`; selected is a 2px `strong` border on `selected-fill`. 42px peach tile (`tint` with `strong` hospital icon), name `row-title` (up to two lines), pin + city `caption` `muted-foreground`, role badge 6px below, radio on the right.
4. **Hint:** ⓘ 16px `muted-foreground` + `caption` "You can work at one hospital at a time. To switch, sign out and choose again." (8px gap, top-aligned).
5. **Continue:** primary, `auth` size (56px), arrow-right icon, 4px extra space above.
6. **Use Another Account:** tonal, user-round icon in `strong`.

No new tokens. Nothing on this screen animates beyond the existing card and button press feedback.

## Out of scope

- Forgot password (03a/03b), Welcome, and the "no access to any hospital" message on Sign In (later parts of plan 07).
- Switching hospital without signing out.
- Invite links choosing the hospital (plan 09).

## Steps

### 1. Dev seed: a second demo hospital

In `supabase/seed.sql`, after the main block, add a guarded `do $$` block: if a hospital named Sunrise City Clinic doesn't exist, act as the demo owner, `create_hospital('Sunrise City Clinic', 'Mumbai', <phone>, false, gen_random_uuid())`, insert Dr Meera Iyer as `doctor` in `hospital_members`, and add her `doctors` row (`general_medicine`). Apply with `supabase db push --include-seed`; run `scripts/db-test.sh` (must still pass). Done when `owner@` and `meera@` each have two memberships. Commit "Seed a second demo hospital (plan 07b)".

### 2. Components

- `HospitalOption`: takes `role` as the role code and maps badge and label inside (`useTranslation`, `register.role*` keys). Update `register/hospital.tsx` (drop its `ROLE_LOOK`) and the gallery samples.
- `AuthScreen`: optional `subtitle` under the title, 8px gap.
- Gallery: no new section; the existing hospital cards cover it.

Done when typecheck and lint pass and 04b looks the same.

### 3. Strings

`chooseHospital.*` in `en`, `hi`, `mr`; `npm run i18n:check` passes.

### 4. Choose Hospital screen and routing

- `src/app/choose-hospital.tsx`: reads `useCurrentMember()`; if `state !== "choose-hospital"`, `<Redirect href="/" />`. Lists usable memberships (same filter as `isUsable`), first selected, Continue / Use Another Account / Back as decided.
- `src/app/index.tsx`: `default` case (choose-hospital) → `<Redirect href="/choose-hospital" />`; remove the dev-tools / coming-soon fallback and its now-unused imports.

Done when, signed in as `meera@`, a cold start shows 02b, Continue opens My queue for the chosen hospital, and a restart goes straight there. Commit "Choose Hospital screen (plan 07b)".

### 5. Design check

Simulator screenshots in en, hi and mr (dev route `/dev?email=…&password=…&open=/` run by you, or a signed-in simulator) compared against 02b's `screen.png`; list and fix differences. `break-ui`: a long hospital name, a long city, five hospitals (scrolls), Hindi and Marathi.

## Verification

- Typecheck, lint, `npm run i18n:check`, `scripts/db-test.sh` pass.
- Signed in as `meera@` (two hospitals): Choose Hospital shows both with Doctor badges, the first selected. Pick Sunrise City Clinic → Continue → My queue for Sunrise City Clinic (header shows its name).
- Kill and reopen: straight to that hospital. Sign out, sign in: Choose Hospital again.
- Back and Use Another Account each sign out to Sign In.
- `staff@` (one hospital): no picker, straight to Today.
- Remember unticked, sign in as `meera@`, choose, kill and reopen: Sign In.
- Opening `/choose-hospital` with one hospital or signed out goes to `/`.
- End to end: `owner@` signs in → Choose Hospital (two Owner cards) → Sahyadri Demo Hospital → Today; Register Hospital now lists both hospitals.

Taps and typing go to `TODO.md` for you to run, as with plans 07 and 08.

## AGENTS.md updates

- Flow decisions: "Staff … pick a hospital after the password" gains the route: several usable hospitals → `/choose-hospital` (02b), first selected, Back or Use Another Account signs out.
- Components list: `HospitalOption` takes the role code. Keep the file under 150 lines (it's at 152; trim the Expo or Commands section by two lines).

## Design document updates

- Status table: Sign-in row lists Choose Hospital as built; password reset still waits for SMTP.
- Start-up / routing text and the route table: `choose-hospital` state → `/choose-hospital`.
- `Last checked against` line.
- DESIGN.md: 02b row gets a note (first selected; Back and Use Another Account sign out).

## Remaining

Built 9 Nov 2026; stays open until your checks in root `TODO.md` pass, then gets `## Result` and `Status: done`.

- Commits: `4a3e5e7` seed, `9c9aba9` screen, then the docs close-out.
- Checked: typecheck, lint (nothing in changed files), `i18n:check`, `scripts/db-test.sh` (all pass). The seed ran on the dev project (`owner@` and `meera@` each have both hospitals; the clinic's code is `MUM-SC-3352`). Simulator, signed in as `meera@`: 02b in en, hi and mr matches `screen.png` (back button hidden under the dev gear, as on other screens). As `owner@`, 04b shows both hospitals with Owner badges. Long names: the gallery card wraps to two lines and ends in "…".
- Not checked (taps): Continue, the choice holding across restarts, Back / Use Another Account signing out, Remember unticked.
- Changes from the plan: `supabase db push --include-seed` only updated the seed's hash, so the seed was run with `supabase db query --linked -f supabase/seed.sql` (now in AGENTS.md). Continue saves the choice synchronously, so it has no spinner; Use Another Account shows one while signing out.
