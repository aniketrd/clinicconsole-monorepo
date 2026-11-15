# 26 · Account, Edit Profile, Change Password and Hospital Settings

Status: done
Scope: frontend (merchant), with a backend migration

Builds on plan 09 (staff records, `member_update_self`, `set_i_am_doctor`), plan 10 (Doctor 20) and plan 13 (the Account placeholder). Branch `plan-26-account-settings`, made from `plan-25-session-controls`.

## Goal

From the avatar on any tab, anyone signed in can do the following:
- See their profile.
- Change their name, mobile number and password.
- Pick the app's language. Appearance shows Light | Dark; Dark comes later.
- Owners and admins can also turn "I am also a doctor here" on or off.

Owners and admins also edit the hospital's details and booking rules. Staff and doctors see them read-only. Everyone sees the Hospital ID used to join.

An owner can ask to close the hospital, and a developer closes it after checking with them.

## Decisions

All chosen by the user on 16 Nov, from rendered options. The designs are in `design/merchant-mobile/01 Screens`.

**Screens:**

| Screen | Who | What |
| --- | --- | --- |
| 26 | Owners, admins | Account |
| 26d | Staff, doctors | Account |
| 26b | Everyone | Edit Profile |
| 26c | Everyone | Change Password |
| 27 | Owners, admins | Hospital Settings |
| 27b | Owners, admins | Edit Hospital |
| 27c | Owners | Request closure sheet |
| 27d | Owners | Closure requested |
| 27e | Staff, doctors | Hospital Details, read-only |

**Navigation:**
- Account and every screen above stay above the tabs, as the placeholder is today: one `account/` stack on the root stack, with no tab bar. Back returns to the tab you came from.
- The designs were updated to drop the tab bar.

**Account sections** are in one order for every role. A section with nothing to show is left out.

| Section | Contents |
| --- | --- |
| My profile | Tile, name, email, mobile and role badges. The whole card opens Edit Profile, as the Doctor card opens Edit Doctor. There is no separate Edit row. |
| App preferences | Language (English, हिंदी, मराठी) and Appearance (Light, Dark), both "For this phone". Both use the existing `Segmented` pill control. |
| Clinical role | Owners and admins: the "I am also a doctor here" switch, plus "My doctor profile" while they're a doctor. Doctors: "My doctor profile" only. Staff: no section. |
| Hospital | Owners and admins: Hospital Settings (27). Staff and doctors: Hospital Details (27e). |
| Security and login | Change Password, captioned "Update your sign-in password". |

The screen ends with Sign Out (rose), Contact us and the version line.

**Appearance:**
- The app stays light-only.
- Tapping Dark keeps Light selected and shows the toast "Dark theme comes in a later update."
- No preference is stored yet. The dark theme gets its own plan.

**Role badges:**
- Every role badge carries its role icon in its role colour, the same as the role tiles:

  | Role | Colour | Icon |
  | --- | --- | --- |
  | Owner | peach | Crown |
  | Admin | lilac | ShieldCheck |
  | Doctor | sky | Stethoscope |
  | Staff | mint | IdCard |
  | Display | neutral | Monitor |

- A doctor who is also an owner or admin shows Doctor, then the role.
- Staff use the staff role tile (mint, ID card).

**Section heading:**
- A new app-wide style: a 16px `strong` icon, then the title in the new `section-eyebrow` text style (13/18, 700, +6%, uppercase, `strong`).
- Hindi and Marathi: 14/21, with no uppercase or letter-spacing.
- These screens use it now. Every other screen, and role badges on the Staff screens, move in a follow-up plan (logged in `docs/feature-ideas.md`).

**Edit Profile (26b):**
- Name (required) and Mobile number (optional, 10 digits, "Your hospital's staff can see it.").
- Email is locked, with "Email changes come in a later update."
- Save, then Discard.
- Saving the name also renames the person's doctor record, so the two names stay in sync. Doctor 20's name edit already renames the staff record.

**Change Password (26c):**
- Fields: current password, new password ("At least 8 characters, with 1 number.", the auth config's `letters_digits`, minimum 8), and confirm.
- Buttons: "Change Password" (primary), then Cancel.
- The app checks the current password with `signInWithPassword` (email plus current password), then calls `supabase.auth.updateUser({ password })`.
  - "Secure password change" is off in `supabase/config.toml`, so no nonce is needed.
  - A wrong current password shows "Current password is wrong." under that field.
- Success: the toast "Password changed", then back to Account.

**Hospital Settings (27):**
- **Hospital profile:**
  - The summary card: tile, name, type, address, PIN, phone, the registration numbers and the verification badge. It opens Edit Hospital.
  - The **Hospital ID** row (`hospitals.code`) in strong orange with a Copy button, the same as on 04d, then the line "Staff use it with their invite code to join."
- **Booking rules:** Booking window (1–90 days) and Default late-arrival gap (0–20), each as a Stepper on a white card. Save, then Discard.
- **Close hospital** (owners only):
  - The line "A developer closes the hospital after checking with you. Then everyone loses access; patients, visits and history are kept."
  - A rose Request Closure button, and the caption "Only owners see this."
- **No Languages section.** The stored `hospitals.languages` is read by nothing yet. It comes back with the display plan.
- **No logo or certificate upload** for now: no new picker modules. The verification badge stays, read-only.

**Edit Hospital (27b):**
- Fields: Name, Type (`clinic`, `hospital`, `nursing_home` in a SheetSelect), Address, City and PIN side by side, and Phone.
- Time zone is locked.
- HFR ID (ABDM facility registry) and Clinical Establishment reg. no. are optional text fields, "Optional." There's no ABDM lookup or check.
- Save, then Discard.

**Closing a hospital** needs a developer's sign-off (user, 16 Nov):
- An owner asks from 27. The ConfirmSheet (27c) contains:
  - the title "Ask to close {hospital}?"
  - a butter warning: "A developer reviews every closure. The hospital stays open until they close it. They will contact you first."
  - two rows: "{n} staff · Once closed: signed out" with a No access badge, and "Patients and visits · Once closed: nothing is deleted" with a Kept badge
  - the field "Type the hospital's name to confirm"
  - a rose Request Closure button, greyed until the name matches, then the tonal "Keep Hospital Open"
- The server records who asked and when. The hospital keeps working.
- While a request is open, 27 shows 27d: a butter "Closure requested" badge, "Asked by {name} on {date}…", and a tonal Withdraw Request button.
- A developer closes the hospital with a private function (runbook below). App users can no longer close a hospital directly: `public.hospital_close` is dropped.

**Hospital Details (27e, staff and doctors):**
- The same Hospital profile section (summary and Hospital ID with Copy), then booking rules as plain values ("14 days", "2 waiting").
- It ends with "Owners and admins can change these." There are no buttons.

**Removed during design:**
- Sign Out Other Devices
- the Public Display row on Account
- the hospital Languages section
- the separate Edit Profile row

## Out of scope

- The dark theme.
- Uploading the logo or registration certificate.
- Changing your email.
- The waiting-room display (next plan).
- Moving other screens to the new section heading and role badges (follow-up plan).
- Notifying developers of closure requests; they query for them for now.

## Steps

### 1. Design (done)

The nine screens are in `design/merchant-mobile/01 Screens` with their PNGs in `02 PNG`, plus the index and README rows. DESIGN.md has the `section-eyebrow` text style, the Section heading row and the Role badges row.

Commit them first, after the user approves the commit.

### 2. Backend: migration `account_settings`

Load the `supabase` and `supabase-postgres-best-practices` skills. Follow `supabase/AGENTS.md`: writes through RPCs, `require_role` and a rate limit first, `private` helpers, no hard deletes.

**Staff phone:**
- `alter table public.hospital_members add column phone text check (phone ~ '^[6-9][0-9]{9}$')`.
  - It's per staff record, since nothing is shared across hospitals.
  - Members already read their hospital's staff rows.
- Replace `member_update_self(p_hospital uuid, p_full_name text)` with `member_update_self(p_hospital uuid, p_fields jsonb)`:
  - keys `full_name` (required when present) and `phone` (`private.clean_phone`; blank clears it)
  - any other key fails `unknown_field:<key>`
- When `full_name` changes, also update `public.doctors.full_name` where `member_id` is the caller's record.

**Registration numbers:**
- `alter table public.hospitals add column hfr_id text check (char_length(hfr_id) <= 40), add column cea_reg_no text check (char_length(cea_reg_no) <= 60)`.
- `hospital_update` accepts `hfr_id` and `cea_reg_no` through `private.clean_text` (blank clears) and includes them in the update.

**Closure request:**
- `alter table public.hospitals add column close_requested_at timestamptz, add column close_requested_by uuid references auth.users on delete restrict`, plus an index on `close_requested_by`.
- `public.hospital_request_close(p_hospital uuid, p_confirm_name text)`:
  - Owner only, rate limited, with the hospital locked.
  - Uses the same name check as the old `hospital_close` (`name_mismatch`).
  - If a request is already open, returns the row unchanged.
  - Otherwise sets `close_requested_at = now()` and `close_requested_by = auth.uid()`.
- `public.hospital_withdraw_close(p_hospital uuid)`: owner only; clears both columns.
- `private.dev_close_hospital(p_hospital uuid)`:
  - For developers only, through `supabase db query --linked`. Not granted to `authenticated`.
  - Refuses unless a request is open.
  - Sets `status = 'closed'`, `closed_at = now()` and `closed_by = close_requested_by`.
- `drop function public.hospital_close(uuid, text)`.

**Tests:**
- `01_isolation.sql`:
  - Rewrite the close checks (lines 115–120): a wrong name fails; an admin gets `not_allowed`; an owner's request leaves the hospital `active`; withdraw clears it.
  - `private.dev_close_hospital` closes it, and `check_in` is then `hospital_closed`.
  - `dev_close_hospital` without a request is refused.
  - `authenticated` can't execute `dev_close_hospital`.
- `02_invites_staff.sql`:
  - Update the `member_update_self` call (line 193) to the jsonb form.
  - Add checks: phone is saved, a bad phone fails `invalid_phone`, blank clears it, and the doctor name follows a rename.
- `hospital_update`: `hfr_id` and `cea_reg_no` save, are length-checked and clear on blank.

Then run `supabase db push --linked` (the user runs it if auto mode blocks it), `scripts/db-test.sh`, and `supabase gen types typescript --linked > packages/db-types/src/database.types.ts`.

### 3. Design-system pieces

- **`global.css`:** `.type-section-eyebrow` (13/18, 700, letter-spacing 0.06em, uppercase) and its Devanagari classes (14/21, no uppercase or letter-spacing), following the existing `.type-*` pattern in `src/lib/script.ts`. Add the `section-eyebrow` variant to `Text`.
- **`SectionHeading`** (`src/components/ui/section-heading`): props `icon` and `title`. A 16px icon and the title in `strong`, 8px gap. Use it on these screens only.
- **`RoleBadge`** (in `src/components/ui/badge`, using the role map above): `<RoleBadge role="owner" />`, and `RoleBadges` for doctor-plus-role.
- **`ConfirmSheet`:** add an optional `field` slot, rendered between the rows and the buttons, for the typed name.
- **Gallery:** add `SectionHeading`, `RoleBadge` and the sheet's `field` slot to `src/app/dev/gallery.tsx`.

### 4. Data hooks: `src/hooks/use-account.ts`

- `useMyMember()`: the caller's `hospital_members` row (id, full_name, phone, role) and email (from the session).
- `useHospitalProfile(hospitalId)`: name, type, address_line, city, pin, phone, code, time_zone, booking_window_days, late_arrival_gap, verification_status, hfr_id, cea_reg_no, close_requested_at, and the requester's name (a join to `hospital_members` on `close_requested_by` within the same hospital).
- Mutations through `callRpc`: `member_update_self`, `hospital_update`, `hospital_request_close`, `hospital_withdraw_close` and `set_i_am_doctor`.
  - Each invalidates `current-member`, `hospital` and `today-board` as relevant.
- TanStack Query, no `persist`.
- Each screen handles its loading, error and empty states.

### 5. Screens

Routes in `src/app/(app)/account/`:

| Route | Screen |
| --- | --- |
| `index.tsx` | 26 or 26d (replaces `account.tsx`) |
| `profile.tsx` | 26b |
| `password.tsx` | 26c |
| `hospital/index.tsx` | 27, 27d or 27e, chosen by role and request state |
| `hospital/edit.tsx` | 27b |

All use `InnerScreen`.

- **Account:**
  - The role decides which sections show (table above).
  - Language uses `useLanguageStore`. Appearance's Dark shows the toast.
  - The doctor switch calls `set_i_am_doctor`. Turning it off with future bookings shows the translated `doctor_has_bookings`.
  - **My doctor profile** opens the existing screens instead of copying them:
    - doctors: `router.navigate("/schedule")`
    - owners and admins: `/staff/doctor/{doctorId}`
  - Sign Out keeps `signOutAndClear`.
- **Edit Profile and Change Password:** react-hook-form with zod, `FieldError`, and a disabled button with `ButtonSpinner` while saving.
- **Hospital Settings:**
  - Steppers change local state; Save sends both values; Discard resets.
  - Copy uses the clipboard helper already used for invite codes.
  - Request Closure opens the ConfirmSheet. The action ignores taps for 250ms, per the sheet's rules, and stays greyed until the typed name matches after trimming.
  - Withdraw Request runs at once, with the toast "Request withdrawn".
- **Strings** in English, Hindi and Marathi for every new label, caption, toast and error (`errors.name_mismatch` exists).

### 6. Check, then docs

Compare each screen with its design in the simulator, as an owner (`owner@`), a staff member (`staff@`) and a doctor (`ravi@`), in English and Hindi.

Then update:
- `apps/merchant/AGENTS.md`
- `supabase/AGENTS.md`
- `docs/product-flows.md`
- `docs/architecture.md`
- the plan's Result
- `TODO.md`

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` (with the race tests) pass.
- Simulator screenshots compared with 26, 26b, 26c, 26d, 27, 27b, 27c, 27d and 27e.
- **Flows** (in `TODO.md` where they need taps):
  1. Owner: edit name and mobile. Account shows them. The doctor record's name matches.
  2. Change Password with a wrong current password shows the field error. With the right one, sign out and back in with the new password.
  3. Switch to हिंदी: the whole app changes, and the headings drop uppercase. Tap Dark: the toast shows, and it stays Light.
  4. Owner turns "I am also a doctor here" off with no bookings: My doctor profile disappears. Turn it on: it returns and opens Staff → Doctor.
  5. Hospital Settings: change the booking window to 21 and save; New Booking offers 21 days. Edit the HFR ID; the summary shows it.
  6. Copy the Hospital ID and paste it.
  7. Request closure: the button stays greyed until the name is typed. After the request, 27d shows who asked and when, and the hospital still works. Withdraw returns to 27.
  8. Staff and doctor: Account has no Clinical role switch. Hospital Details is read-only and shows the Hospital ID.
  9. A developer runs `private.dev_close_hospital` on a requested hospital: everyone lands on the closed-hospital state.

## AGENTS.md updates

- **`apps/merchant/AGENTS.md`, Design system:**
  - Components: add `SectionHeading` (eyebrow, icon plus title; new screens use it) and `RoleBadge`.
  - Rules: Account and its screens sit above the tabs at `/account`. "My doctor profile" opens the existing doctor screens.
- **`supabase/AGENTS.md`, Backend:**
  - Closing a hospital is a request (`hospital_request_close`, `hospital_withdraw_close`).
  - Developer runbook:
    - List open requests: `select id, name, code, close_requested_at from hospitals where close_requested_at is not null and status <> 'closed'`.
    - Close one: `select private.dev_close_hospital('<id>')` with `supabase db query --linked`.
- **`docs/product-flows.md`, Roles:**
  - Account sections by role.
  - Staff records carry an optional mobile.
  - Renaming yourself renames your doctor record.
  - Closing needs a developer's sign-off.

## Design document updates

- **Status table:** a new "Account and hospital settings" row.
- **Public functions:** `member_update_self(jsonb)`, `hospital_request_close`, `hospital_withdraw_close`. `hospital_close` is removed; `private.dev_close_hospital` added.
- **Tables:**
  - `hospital_members.phone`
  - `hospitals.hfr_id`, `hospitals.cea_reg_no`
  - `hospitals.close_requested_at`, `hospitals.close_requested_by`
- `Last checked against`.

## Result

Built on 16 Nov 2026.

- **Design:** nine screens in `design/merchant-mobile` (26, 26b, 26c, 26d, 27, 27b, 27c, 27d, 27e), above the tabs, with eyebrow section headings and role badges with icons. DESIGN.md has the `section-eyebrow` style and the Section heading and Role badges rows. Hospital languages were dropped (nothing reads them yet; in `docs/feature-ideas.md`).
- **Backend:** migration `20261116150000_account_settings`, pushed to dev; types regenerated. `hospital_members.phone`; `member_update_self(p_hospital, p_fields jsonb)` (also renames the doctor record); `hospital_update` takes `hfr_id`, `cea_reg_no`; `hospital_request_close`, `hospital_withdraw_close`; `private.dev_close_hospital` for developers; `public.hospital_close` dropped.
- **App:** routes in `src/app/(app)/account/` (index, profile, password, hospital/index, hospital/edit); `src/hooks/use-account.ts`; `src/components/account/` (setting rows, hospital profile, closure); `SectionHeading`, `RoleBadge`, `SettingTile`, ConfirmSheet `field` and `action.disabled`; four icons; strings in three languages.
- **Checked:** typecheck, lint (0 errors), i18n:check, `scripts/db-test.sh` with races. Simulator: staff Account (26d) and Hospital Details (27e); owner Account (26), Hospital Settings (27), Edit Profile (26b), Edit Hospital (27b). Tap flows are in `TODO.md`.
- **Left:** the follow-up plan moves every other screen to the eyebrow headings and role badges. Dark theme, uploads and email change remain later work.
