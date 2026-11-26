# 08 · Hospital registration

Status: approved
Scope: frontend (merchant), with one backend migration

## Goal

A new owner taps **Register Hospital** on Sign In, creates their account (or signs in to an existing one), enters the hospital's details, optionally lists their team, and lands on a "Hospital Registered" summary with a short hospital ID. "Go to Dashboard" opens Today for the new hospital. Someone who stops after creating their account resumes at the hospital step the next time they open the app.

## Decisions

- All five screens in one plan: 04a Owner, 04a2 Owner with existing account, 04b Hospital, 04c Team, 04d Registered (user, 7 Nov 2026).
- **Checkpoints:** after each screen is built and checked, commit it and push to `main` (user, 7 Nov 2026). Steps below end with their commit.
- **Hospital ID** (user, 7 Nov 2026): a new short code on `hospitals`, shown and copyable on 04d. Format `AAA-BB-NNNN`: three letters from the city, two from the hospital name, four random digits (e.g. CareWell Health Centre, Pune → `PUN-CH-4821`; user, 7 Nov 2026). Devanagari names go through `private.translit_latin` first; missing letters become `X`. Made once by `create_hospital`, unique, never changed, and not used for access.
- **Team step** (user, 7 Nov 2026): "Invite Team" saves each person with `invite_create` as a pending invite. No email is sent; v1 has no invite email until plan 18. 04d lists them, with a one-line note that invites are saved and shared later from Staff (plan 09).
- **Today checklist:** deferred to the Today plan (user, 7 Nov 2026). "Go to Dashboard" opens the current Today screen.
- **Owner account (04a):** `supabase.auth.signUp` with email, password and `full_name` in user metadata (`create_hospital` reads it for the owner's name). Email confirmation is off in v1 (flow F1 step 3), so sign-up returns a session. Password rules match Supabase: at least 8 characters with letters and digits. Email is trimmed and lower-cased.
- **Existing account (04a2):** the "I already have an account" switch swaps Name/Email/Password for Email/Password + Forgot password? and "Sign In as Owner". It uses `signInWithPassword`, then goes to step 2. A person who already belongs to hospitals can register another (the database allows up to 3 unverified).
- Sign-up errors: `user_already_exists` → "An account with this email already exists. Turn on 'I already have an account'."; `weak_password` → the password rule; `invalid_credentials`, network and rate limits as on Sign In; anything else → `errors.unknown`.
- **Hospital (04b):** Name, City and Phone are required (`create_hospital`). Address, State and PIN are optional, as in the design. They're sent in the same call: the migration adds `p_address_line`, `p_state` and `p_pin` (default null) to `create_hospital`, so it stays one atomic write. Phone is shown with a fixed `+91` prefix; the person types 10 digits.
- "I am also a doctor here" → `p_i_am_doctor`. "Invite team members now" on → step 3; off → straight to 04d with no Team section.
- **Retry safety:** one `client_request_id` per registration, made with `expo-crypto` `randomUUID()` and saved in `savedStorage` until 04d, so a retry or restart returns the same hospital instead of a second one.
- **Team (04c):** cards in the design's tinted style: Name, Email, Role chips (Doctor · Staff · Admin; Display is added later from Staff). Starts with one empty card; **Add Team Member** adds one; × removes one. Empty cards are ignored. Before sending: invalid email, email listed twice, and the owner's own email are shown inline on the card. Each invite is sent in turn; server errors (`already_member`, `invite_exists`) show on that card, and cards already saved aren't sent twice.
- **Skip on 04c:** a "Skip for now" text button under Invite Team finishes without inviting (flow F1a step 4). Added to design 04c first.
- **Back button:** 04a → back to Sign In. 04b → signs the new owner out and returns to Sign In; signing in again resumes at 04b. 04c → no back button (the hospital exists; Skip is the way out). 04d has no back button, as designed.
- **Resume:** the start gate sends a signed-in person with no hospital (`no-hospital`) to `/register/hospital` instead of the dev screen. Plan 09 adds "Join with code" there.
- **Language:** the auth header's EN▾ pill opens a small sheet with English, हिंदी, मराठी (gluestack `actionsheet` + `OptionCard`), writing `useLanguageStore`.
- **Routes:** `src/app/register/_layout.tsx` (stack, no header), `index.tsx` (04a/04a2), `hospital.tsx` (04b), `team.tsx` (04c), `done.tsx` (04d). Steps after 04a read the hospital id from `useHospitalStore` (set on creation).
- **04d data:** owner from the session (name from metadata, email), hospital row (now includes `code`), invites for the hospital (admins can read them). Copy uses `expo-clipboard` and a toast "Hospital ID copied". "Go to Dashboard" refetches memberships and replaces to `/`.
- New installs: `expo-crypto`, `expo-clipboard` (both work in Expo Go); gluestack `actionsheet` via the CLI.
- Strings under a new `register` namespace in `en`, `hi`, `mr`. Claude drafts Hindi and Marathi; you review them.

### Design (from `01 Screens/04*/code.html`)

Shared frame: auth `AppHeader` (back circle, mini logo, Clinic Console + STAFF, EN▾), `page-title` "Register Hospital", 16px gaps, `ContactFooter` at the bottom, scrollable with keyboard insets.

1. **Steps card** (new `Steps` component): white card, three circles 36px with labels under them (13/18) and 3px lines between. Current: `primary` fill with a 5px `tint` ring, `foreground` label 600. Done: `mint` fill, `mint-ink` check and label 600, line `mint`. Upcoming: `tonal` circle with a 1.5px border, `muted` number and label.
2. **04a:** a card with the "I already have an account" `SwitchRow`; Name (IdCard icon), Email (Mail), Password (Lock + eye) on white inputs; 14px between fields; primary `auth` button UserPlus "Register Owner".
3. **04a2:** switch on; Email, Password; "Forgot password?" link right-aligned; primary LogIn "Sign In as Owner".
4. **Summary card** (new `InfoList` component): section heading (`section`) with a mint "Completed" badge (Check icon) on the right; white card, 14/16 padding, rows of icon (User, Mail, Hospital, MapPin, Phone in `strong`) + text, 1.5px dividers; the first row 600.
5. **04b:** Owner summary; "Hospital" heading; Name (Hospital icon), Address (MapPin, placeholder "e.g. 42, Senapati Bapat Road"), City (Landmark) and State (MapPin) side by side, PIN code (RectangleEllipsis), Phone (Phone, `+91`); a card with two `SwitchRow`s and a divider: "I am also a doctor here" / "Patients can be booked with you", "Invite team members now" / "Add doctors and staff in the next step"; primary Hospital "Register Hospital".
6. **04c:** Owner and Hospital summaries (address joined as "line, city, state PIN"); "Team" heading; member cards (`tint-2` fill, no shadow, 16px padding, 12px gaps): "Team Member N" (label 600) with an X icon button (44px), Name (User), Email (Mail), Role chips in three equal columns (Stethoscope, IdCard, ShieldCheck; selected = white with `strong` ring, as `Chip`); outline button UserPlus "Add Team Member" (new `outline` Button variant: white, 1.5px `strong` border, `strong` text); primary Send "Invite Team"; "Skip for now" link.
7. **04d:** header without back; centred mint circle 96px with a 12px pale-mint ring and a 52px `mint-ink` circle with a white check; `page-title` "Hospital Registered"; `muted` body "{name} is ready for live queue operations."; Hospital ID card (IdCard icon, caption "Hospital ID", code in `strong` 17px bold with 0.06em tracking, tabular, 40px `tint-2` copy button); Owner, Hospital and Team lists (team rows: role icon, name 600 + email caption, role badge: Doctor `sky`, Staff `mint`, Admin `lilac`); the "not sent yet" note; primary LayoutGrid "Go to Dashboard".

Proposed values with no token (approve or map):

| Value | Where | Proposal |
| --- | --- | --- |
| 36px circles, 3px lines, 5px ring | Steps | Fixed in `Steps` |
| `#F7F1EA` card fill | Team cards | `tint-2` |
| 96px / 52px circles, 12px ring | 04d hero | Fixed in a `SuccessMark` inside `done.tsx` |
| 17px code, 0.06em tracking | Hospital ID | `section` style + `tracking-wider` |
| Outline button | Add Team Member | New `Button variant="outline"` |

Copy (English, from the design): Register Hospital · Owner · Hospital · Team · I already have an account · Name · Email · Password · Register Owner · Forgot password? · Sign In as Owner · Completed · Address · City · State · PIN code · Phone · I am also a doctor here · Patients can be booked with you · Invite team members now · Add doctors and staff in the next step · Team Member {n} · Role · Doctor · Staff · Admin · Add Team Member · Invite Team · Skip for now · Hospital Registered · {name} is ready for live queue operations. · Hospital ID · Go to Dashboard · Contact us.

## Out of scope

- Welcome screen and "Join with invite code" (plan 09), sending or sharing invites (plans 09 and 18), email verification (v1.5), the Today checklist, hospital type, logo and time zone (Hospital settings, plan 17).
- Resuming at step 3 after a restart: once the hospital exists the gate opens Today; the team can be invited from Staff (plan 09). Skipping loses nothing (flow F1a).

## Steps

Each step: build, open it in the iOS simulator in English and Hindi, compare with the design, fix differences, run lint and typecheck, then commit and push to `main`.

### 1. Backend: hospital code and optional address

`supabase migration new hospital_code` from the repo root:
- `alter table public.hospitals add column code text`, a `private.new_hospital_code(p_city text, p_name text)` helper (Latin letters via `private.translit_latin`, upper-case, padded with `X`, four random digits), backfill existing rows, then `not null`, `unique` and a `check (code ~ '^[A-Z]{3}-[A-Z]{2}-[0-9]{4}$')`.
- Replace `create_hospital` with the same body plus `p_address_line`, `p_state`, `p_pin` (default null, cleaned with `clean_text` / `clean_pin(…, false)`) and the code, retrying on a unique clash. Keep the grants (authenticated only).
- `supabase db push`, regenerate `packages/db-types`, and add to `scripts/db-test.sh`: the code matches the pattern, a retry with the same `client_request_id` returns the same code, and two hospitals get different codes.

Done when: db tests pass and types include `code`. Commit "Add hospital code (plan 08)".

### 2. Shared pieces + 04a / 04a2 Owner

- Update the design folder first: 04c gets the "Skip for now" link and 04d the "not sent yet" note (both `code.html` and DESIGN.md's screen notes).
- `npx expo install expo-crypto expo-clipboard`; `npx gluestack-ui@latest add actionsheet --path src/components/ui`.
- Components: `Steps`, `InfoList` (summary card with optional Completed badge), `Button variant="outline"`, `LanguageSheet` wired to the auth header's EN▾; icons IdCard, UserPlus, Landmark, RectangleEllipsis, Phone, MapPin, Send, ShieldCheck, Stethoscope, LayoutGrid, Copy, X (as needed, one file each). Add them to the gallery.
- `register` strings in three languages; `npm run i18n:check`.
- `src/app/register/_layout.tsx` and `index.tsx` (04a/04a2) per Decisions, reusing Sign In's error mapping (move `authErrorKey` and `FieldError` to `src/lib/auth-error.ts` and `src/components/ui/field-error`). Sign In's "Register Hospital" pushes `/register`.

Done when: both modes create or sign in and land on `/register/hospital`. Commit "Add register owner step (plan 08)".

### 3. 04b Hospital

`register/hospital.tsx` per Decisions and Design: zod form, `create_hospital` through `callRpc` with the saved `client_request_id`, `setHospitalId(new id)`, then `team` or `done`. Database errors show through `errorMessage`. Back signs out (`signOutAndClear`). `index.tsx` sends `no-hospital` here.

Done when: a new hospital appears with a code, the owner is a member (and a doctor when ticked), and a restart after step 1 resumes here. Commit "Add register hospital step (plan 08)".

### 4. 04c Team

`register/team.tsx`: react-hook-form `useFieldArray`, per-card checks, `invite_create` per card in order, Skip, then `done`.

Done when: invites appear as pending for the hospital, and the row errors show. Commit "Add register team step (plan 08)".

### 5. 04d Registered

`register/done.tsx`: queries for the hospital and its invites, copy with a toast, Go to Dashboard (clear the saved `client_request_id`, refetch memberships, `router.replace("/")`).

Done when: the summary matches the data and Today opens. Commit "Add registration summary (plan 08)".

### 7. Existing hospitals on 04b (added 8 Nov 2026)

Problem (user): someone who signs in on 04a2 reaches 04b with no sign of the hospitals they already have, so they can register the same hospital twice. Decisions (user, 8 Nov 2026): show their hospitals, and turn off registering another hospital until the next release, keeping the form visible but disabled.

- **Design first:** DESIGN.md's Register Hospital note gets this state.
- **List:** when `my_memberships()` returns usable hospitals (active member, hospital not closed), 04b shows an info `Notice` under the Owner summary: "You already have a hospital" (or "You already have {{count}} hospitals"), then one row per hospital: name · city · role, with a tonal `sm` **Open** button. Open sets the hospital, refetches memberships and replaces to `/`.
- **Disabled form:** every field, both switches and Register Hospital are disabled, with a muted line above the button: "Adding another hospital will be available in the next release." Nothing is sent.
- No database change now. The duplicate confirm (same name and city) is deferred to the release that turns this back on.
- Strings in `en`, `hi`, `mr`.

Done when: signing in as the demo owner on 04a2 shows Sahyadri Demo Hospital with Open, and the form is disabled with the note; a new owner with no hospital sees the normal form. Commit "Show existing hospitals on register (plan 08)".

### 6. Design check and close-out

Load `emil-design-eng`, `apple-design` and `break-ui`. Screenshot every screen in English, Hindi and Marathi and compare with `design/merchant-mobile/02 PNG/04*.png`; run `break-ui`'s worst cases on 04c and 04d (long names and emails, five team members). Fix differences and list estimated values. Put your manual checks in `TODO.md`.

## Verification

1. `npx tsc --noEmit`, `npx expo lint`, `npm run i18n:check` and `scripts/db-test.sh` pass.
2. Sign In → Register Hospital → 04a; back returns to Sign In.
3. Register a new owner; weak password, bad email and an existing email each show their message.
4. "I already have an account" with the demo owner signs in and continues to 04b.
5. 04b: empty submit shows Name, City and Phone errors; a 9-digit phone and a 5-digit PIN are rejected; a valid form creates the hospital with a code; address, state and PIN are saved.
6. Kill the app after step 1: reopening lands on 04b. Back on 04b signs out to Sign In.
7. "Invite team members now" off → 04d without Team. On → 04c: duplicate email, bad email and the owner's own email show on the card; valid cards become pending invites; Skip goes to 04d.
8. 04d: code copies with a toast; Go to Dashboard opens Today for the new hospital, as owner.
9. Retrying 04b after a network drop doesn't create a second hospital.
10. Hindi and Marathi on every screen, no clipping at 130% text size; screenshots match the designs.

## AGENTS.md updates

- Flow decisions: registration is `/register` (owner → hospital → team → done); a signed-in person with no hospital resumes at `/register/hospital`; invites from registration are saved, not sent, until plans 09 and 18.
- Design system → Components: add Steps, InfoList, Button `outline`, LanguageSheet.

## Design document updates

- `docs/architecture.md`: the start-up flow's `no-hospital` branch goes to `/register/hospital`; `hospitals.code`; plan 08 status.
- `design/merchant-mobile/04 Design Rules/DESIGN.md`: Steps, InfoList, outline button and the language sheet in the component table; 04c Skip and 04d note.
- `feature_prompts/product/merchant/03-app-flow-and-screens.md`: F1 gets the hospital ID and the optional address fields; F1a notes invites are saved, not sent, in v1.

## Remaining

Steps 1–5 are built and pushed (`f863ba5`, `f45e714`, `de0c9c4`, `980e7f7`, `3d793ee`). Typecheck, lint (no new warnings), `i18n:check` and `scripts/db-test.sh` (71 checks in `02_invites_staff.sql`, all files passing) pass. AGENTS.md, DESIGN.md, `docs/architecture.md` and the flow document (plan 03) are updated.

Checked by Claude (7 Nov 2026, iOS simulator, Expo Go, demo owner):
- 04a in English and Hindi, 04b in English, 04c in English and Marathi, 04d in English and Hindi match the designs; nothing clips. Seen above the fold only (no scrolling without tap automation).
- 04c and 04d read the demo hospital and its new code (`PUN-SD-4221`).

Changes from the plan:
- "Add Team Member" uses the existing `Button variant="add"` (white with a `strong` outline) instead of a new `outline` variant.
- New shared pieces beyond the plan: `AuthScreen` (auth frame), `FieldError`, `src/lib/auth-error.ts`, `LogoMark size="mini"` (round 36px, auth header), `useRegisteredHospital` / `useRegisteredInvites`, `formatAddress` / `formatPhone`.
- Dev only: Expo Go ignores deep links, so `src/lib/dev-route.ts` lets a simulator check plant a start route in saved storage (`clinicconsole-dev-route`), and dev sign-in links accept `open=/some/route`. A first synchronous version blocked the stores' loading and was replaced by an async read.

Step 7 (8 Nov 2026): built; seen in the simulator as the demo owner (hospital listed with Open, form disabled). Changed 9 Nov 2026 (user): instead of the disabled form, a Registered Hospitals section shows 02b-style hospital cards (new `HospitalOption` in option-card, `HospitalTile` in person-icon), a grey ⓘ hint says adding a new hospital isn't available in this version, and a peach Continue opens the selected one; the form is hidden and a skeleton shows while memberships load. HospitalOption seen in the gallery in en and mr; the screen itself not seen signed in.

Open:
- [ ] **You:** the plan 08 manual check in [TODO.md](../../../TODO.md) (needs tapping and typing).
- [ ] **Claude:** fix anything found, add `## Result`, set `Status: done` and remove the item from `TODO.md`.
- Not done: `break-ui` worst cases (long names, five members) need typed data; the summary list wraps long text and the badges sit in their own column, but this wasn't seen on screen.
