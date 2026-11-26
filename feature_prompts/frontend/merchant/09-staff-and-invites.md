# 09 · Staff and invites

Status: approved
Scope: frontend (merchant), with one backend migration

## Goal

An owner or admin opens **Staff**, sees everyone active and every pending invite, adds a person (name, email, role), and shares the invite code from the phone's share sheet. They can change a person's role, make them an owner, deactivate them, and resend, renew or revoke an invite. The invited person taps **Join with code** on Sign In, enters their email, the Hospital ID and the code, then creates their account (or signs in to their existing one) and lands in the hospital.

## Decisions

- **Screens:** 23 Staff (Active), 23b Staff (Pending), 24 Add Staff, 25 Staff Member, 25b Staff Member (pending), 05a Join with Invite Code, 05b Accept and Join (new account), 05b2 Accept and Join (existing account). 05b2 and 23b were added to `design/merchant-mobile/`, and 23 was updated to role tiles (user, 9 Nov 2026).
- **Join check while signed out** (user, 9 Nov 2026; departs from plan 04, where a code only worked when signed in): a new `invite_check(p_email, p_hospital_code, p_code)` callable by `anon`. It only answers when all three match a pending, unexpired invite at an active hospital. Guessing needs the exact email and Hospital ID plus one of 32⁸ (about 1 trillion) codes. Wrong codes are counted per hospital + email: after 10 in an hour, every check for that pair fails until the hour passes or the admin taps New Code. Failures always return the same `invite_invalid`, so the check never reveals whether an email was invited. Accepting still runs signed in through the existing `invite_accept`. Recorded in `docs/architecture.md`.
- **Account on 05b:** `invite_check` returns `has_account` (only to someone holding a valid code for that email). No account → 05b: name and email shown from the invite (read-only), New password, rule hint, Confirm password, **Accept and Join** → `auth.signUp` (with `full_name`) → `invite_accept`. Account → 05b2: Password, Forgot password? (opens the coming-soon screen, as on Sign In), **Sign In and Join** → `signInWithPassword` → `invite_accept` (user, 9 Nov 2026). If sign-up says the account exists, the screen switches to 05b2.
- **After joining:** set the hospital in `useHospitalStore` to the returned `hospital_id`, refetch memberships and replace to `/`. The role decides the tabs. There is no hospital picker, even for someone with several hospitals (flow F3). "Remember this device" stays on (no checkbox on 05b). If `invite_accept` fails after the account step (revoked meanwhile, for example), sign out and go back to 05a with the error.
- **Sharing** (user, 9 Nov 2026): code only, via React Native's `Share` (no new dependency). Text (translated into the sharer's language): "{inviter} invited you to join {hospital} on Clinic Console as {role}. Open the Clinic Console app and tap Join with code. Email: {email} · Hospital ID: {code} · Invite code: {XXXX-XXXX}. Expires {date}." The `invite/[token]` link route moves to plan 18, with the web domain. No invite email until plan 18.
- **Staff rows** (user, 9 Nov 2026): the tile is a doctor's specialty tile (sky stethoscope until a specialty is set), Staff a mint ID card, Admin a lilac shield, Display a neutral monitor, the same tiles as 24. Badges: Doctor (sky) when the person has an active doctor record or the doctor role, then Staff `mint` / Admin `lilac` / Display `neutral` from the role, then a peach Owner badge with a crown for owners. An owner without a doctor record shows Owner only. Caption: the email for everyone, doctors included (user, 10 Nov 2026); the specialty shows on 25.
- **Filters:** search matches name, email and the translated role words, done on the phone. Chips: All, Doctors (anyone with the Doctor badge), Staff, Admins, Display. The same filters apply on Pending. The "N people" count is active members.
- **Pending rows:** role tile and badge, plus the butter "Invited" dot badge. Expired invites stay listed. On 25b, the info line becomes "Invited {when} by {name}. Code expired." and New Code renews it.
- **Add Staff (24):** Name (User icon), Email (Mail), Role as four OptionCards with the role tiles (Doctor is selected by default, as designed). The tonal info Notice ("Specialty, chamber and schedule are set on the doctor's profile. They can't be booked until a schedule is added.") shows only while Doctor is selected. The dock has **Send Invite** (primary, Send) and **Discard** (tonal, X; goes back). Send → `invite_create` → replace to that invite's 25b, where Copy and Share live; Send no longer opens the share sheet itself (user, 10 Nov 2026). `already_member` and `invite_exists` show under Email. Email is trimmed and lower-cased; no Devanagari digits apply.
- **Staff Member (25):** header card (tile, name, email, mint "Active" dot badge, "Joined {date} · Last active {relative}"); Role OptionCards; the Make owner `SwitchRow` card with its hint, shown only to owners; Deactivate (rose, UserX) with its helper line; dock Save + Discard. Save stays disabled until something changes. Save sends one call: Make owner turned on → `member_make_owner`; a changed role, or Make owner turned off for an owner → `member_set_role(selected)`. When the target is an owner, the role cards preselect Doctor if they have a doctor record, else Admin, and stay disabled until Make owner is off. Deactivate runs at once, with no confirmation step (none is designed); it is undone by inviting the person again, which restores their record. `last_owner`, `doctor_has_bookings` ({n} bookings) and `status_changed` show as a Notice above the dock.
- **Read-only member views** (following the 04b pattern: hide what can't be used, show a grey ⓘ hint line): your own record shows the header card and "This is you. Your own access changes from Account." An admin opening an owner sees the header card and "Only an owner can change another owner." No role cards, switch, Deactivate or dock in either case. The server enforces both.
- **Pending member (25b):** header card with the butter "Invited" badge and "Invited {when} by {name}. Not joined yet."; the "Invite code" card shows the code in `tint` with Copy (`expo-clipboard`, toast "Invite code copied") and Share icon buttons, the "They enter this on Join with Invite Code." caption, then **Resend** (tonal, Send: opens the share sheet again with the same code) and **New Code** (tonal, RefreshCw: `invite_renew`, then the share sheet) and the "New Code stops the old one working." caption. Below that: Role OptionCards; Revoke Invite (rose, CircleX) with its helper line; dock Save + Discard (Save → `invite_set_role`). Revoke → `invite_revoke` → back to Pending.
- **Join with Invite Code (05a):** auth frame with back to Sign In; Email (Mail), Hospital ID (IdCard; upper-cased, dashes added as `AAA-AA-9999`), Invite code (KeyRound; upper-cased, wide tracking, shown as `XXXX-XXXX`, I/L/O/U never typed, Devanagari digits converted); **Verify Invite** (primary, BadgeCheck); muted line "Code expired? Ask your hospital admin for a new one."; ContactFooter. The design sample `HOSP-PN-8821` predates the real format `PUN-CH-4821`, so the placeholder uses the real format. Sign In's existing **Join with code** button opens it (now `/coming-soon`).
- **New backend:**
  - `staff_members(p_hospital)`, for owners and admins: active members with email (from `auth.users`, which the app can't read), role, created and last-seen times, and doctor record (id, specialty, active).
  - `invite_check` (above).
  - `invite_set_role(p_invite, p_role)`: pending only. Moving to doctor reuses or creates the invite's doctor row. Moving away from doctor deactivates that unlinked row (refused with `doctor_has_bookings` if it has future bookings) and clears `doctor_id`.
  - `invite_revoke` also deactivates the invite's unlinked doctor row, with the same booking check. Today a revoked doctor invite leaves a bookable doctor behind.
  - `invite_renew` clears the wrong-code count.
  - `private.open_member` refuses changes to your own record (`not_allowed`).
- **Routes:** `src/app/(app)/(tabs)/staff/` becomes a nested Stack, so the tab bar stays visible on 24 and 25 as designed: `index.tsx` (23/23b, draws the tab header), `add.tsx` (24), `[member].tsx` (25), `invite/[invite].tsx` (25b), with the `inner` AppHeader (hospital caption + title). Join: `src/app/join/index.tsx` (05a) and `src/app/join/accept.tsx` (05b/05b2). The checked invite is held in a small in-memory Zustand store (`useJoinStore`), never saved to the phone.
- **Data:** TanStack Query keys `['staff', hospital]` and `['invites', hospital]`, fetched on screen focus and pull-to-refresh, not persisted. Mutations invalidate both, plus memberships when your own data could change. No live channel; staff changes are rare.
- **Relative time:** add `formatRelative(date, locale)` to `src/lib/format-date.ts` using `Intl.RelativeTimeFormat` ("5 min ago", "2 days ago"; Latin digits, as for dates). If Hermes lacks it in Expo Go, use a small translated fallback.
- **States:** Staff shows skeleton rows while loading, an error card with Retry, and empty states as muted text: "No pending invites." and "No one matches your search." Inner screens show a skeleton header card while loading and the error card when the person or invite is gone.
- **Strings:** new `staff` and `join` namespaces in `en`, `hi`, `mr`. Claude drafts Hindi and Marathi; you review them. Every error code used here already has translations.

### Design (from `01 Screens/23*`, `24*`, `25*`, `05a*`, `05b*`)

Values come from each screen's `code.html`; this lists the parts and tokens.

1. **23 / 23b:** tab header (logo, hospital, EN▾, avatar); `page-title` "Staff" with the "N people" caption on the right; white search Input (Search icon, "Name, email or role"); block `Segmented` "Active · N" / "Pending · N"; scrolling `ChipRow`; rows are white `Card`s (shadow-rest, 12/12/12/14 padding, 12 gap): 48px tile, `row-title` name, one-line caption, badge row (6px gap), ChevronRight. `Fab` with UserPlus → 24.
2. **24:** inner header "Add Staff"; "Name" and "Email" labels above white inputs; "Role" label; OptionCards with 42px tiles (Doctor sky Stethoscope "Runs their own queue", Staff mint IdCard "Booking and check-in", Admin lilac ShieldCheck "Staff access plus settings", Display neutral Monitor "Waiting-room TV, tokens only"); tonal info Notice; dock.
3. **25:** header card (64px tile, name in `inner-title`, email caption, badge, the joined/last-active caption under a gap); "Role" section; Make owner card (SwitchRow "Make owner" / "Manages hospital, people, settings", then the ⓘ hint "A hospital must always have at least one owner."); rose Deactivate button + centred muted helper "Signs them out and removes access. Their history is kept."; dock.
4. **25b:** as 25 with the Invite code card: `tint` code panel (code in `strong`, bold, monospaced feel through tabular digits and wide tracking), two 44px white circle icon buttons (Copy, Share2); two tonal buttons side by side; captions; rose Revoke Invite + helper "The code stops working and they're removed from Pending."
5. **05a / 05b / 05b2:** auth frame as on 04a/04a2. 05b's invite card uses `tint` fill with no shadow: "You're invited to join" caption, hospital name (20/26, 700, up to two lines), city caption, role badge with icon, "Invited by **name**" with UserCheck in `strong`. The "You" card is an InfoList (User, Mail). 05b2 swaps the Password section for the ⓘ hint, Password, Forgot password? and Sign In and Join (LogIn).

Proposed values with no token (approve or map):

| Value | Where | Proposal |
| --- | --- | --- |
| 48px row tile, 64px header tile | 23, 25 | `PersonIcon` tile sizes `md` (48) and `lg` (64), added as tile sizes |
| Role tiles (mint IdCard, lilac ShieldCheck, neutral Monitor, sky Stethoscope) | 23, 24, 25 | New `RoleTile` in `person-icon`, beside `SpecialtyTile` |
| Invite code text, 30px bold, wide tracking | 25b | `token` text variant with `tracking-widest` |
| 44px white circle icon buttons on `tint` | 25b | Existing icon `Button` `size="icon"` on white |

Copy (English, from the design): Staff · {n} people · Name, email or role · Active · Pending · All · Doctors · Staff · Admins · Display · Owner · Add Staff · Name · Email · Role · Doctor · Runs their own queue · Booking and check-in · Admin · Staff access plus settings · Waiting-room TV, tokens only · Specialty, chamber and schedule are set on the doctor's profile. They can't be booked until a schedule is added. · Send Invite · Discard · Staff Member · Active · Joined {date} · Last active {when} · Make owner · Manages hospital, people, settings · A hospital must always have at least one owner. · Deactivate · Signs them out and removes access. Their history is kept. · Save · Invited · Invited {when} by {name}. Not joined yet. · Invite code · They enter this on Join with Invite Code. · Resend · New Code · New Code stops the old one working. · Revoke Invite · The code stops working and they're removed from Pending. · Join with Invite Code · Enter the details from your invite. · Hospital ID · Verify Invite · Code expired? Ask your hospital admin for a new one. · Accept and Join · You're invited to join · Invited by {name} · You · Password · New password · At least 8 characters, with 1 number. · Confirm password · You already have an Clinic Console account. Sign in with it to join. · Forgot password? · Sign In and Join · Contact us.

## Out of scope

- Invite emails and the `invite/[token]` link route (plan 18, with custom SMTP and a web domain).
- Editing a pending invite's name or email (revoke and invite again), chamber numbers and doctor profiles (plan 10), leaving a hospital and editing your own name (Account, plan 17), transferring ownership by leaving (plan 17).
- Showing deactivated members (they come back by invitation).
- The Welcome screen (Sign In stays the first screen).

## Steps

Each step ends with lint, typecheck and a commit on branch `plan-09-staff-invites`. Push and the pull request only after you approve.

### 1. Migration and tests

`supabase migration new staff_invites`. Load `supabase-postgres-best-practices` and `supabase` skills first.
- Add `private.invite_check_attempts (hospital_id uuid, email text, window_start timestamptz, hits int, primary key (hospital_id, email, window_start))` with RLS on and no policies.
- Create `staff_members`, `invite_check`, `invite_set_role`. Replace `invite_revoke`, `invite_renew` and `private.open_member` as in Decisions. Each `public` function starts with `private.require_role` (except `invite_check`, which is the documented signed-out exception), writes call `private.hit`, `security definer` with `search_path = ''`, and locks the hospital before checking. Grants: `invite_check` to `anon, authenticated`; the rest to `authenticated` only.
- Extend `supabase/tests/02_invites_staff.sql`:
  - `invite_check` matches only with all three right, in any case and with or without dashes, and returns `has_account` correctly.
  - The 11th wrong code locks the pair, even with the right code, and New Code unlocks it.
  - Revoked, expired and closed-hospital invites fail.
  - `staff_members` returns emails to owners and admins, refuses staff and doctors, and leaves out deactivated people.
  - `invite_set_role` doctor ↔ staff keeps one doctor row and deactivates it.
  - Revoking a doctor invite deactivates its row and is refused while it has bookings.
  - Nobody can change or deactivate their own record.
- `supabase db push`, `scripts/db-test.sh`, then regenerate `@clinicconsole/db-types`.

### 2. Shared pieces

`RoleTile` and the new tile sizes in `person-icon` (and the gallery), `formatRelative`, the `staff` and `join` strings in all three languages, query hooks `useStaffMembers`, `usePendingInvites`, a `shareInvite(invite, hospital, t)` helper, and `useJoinStore`. Check the gallery.

### 3. Staff list (23, 23b)

Convert `staff.tsx` to the `staff/` Stack and build the list with search, segments, chips, rows, FAB and all states. Compare with 23 and 23b in the simulator.

### 4. Add Staff (24)

Form with react-hook-form + zod, role cards, conditional Notice, dock, create → share → 25b. Compare with 24.

### 5. Staff Member (25) and pending (25b)

Both detail screens with the Save logic, owner rules, read-only views, Deactivate, Copy, Resend, New Code and Revoke. Compare with 25 and 25b.

### 6. Join (05a, 05b, 05b2)

`join/index.tsx` and `join/accept.tsx`; wire Sign In's Join with code button; sign-up or sign-in, then accept, then enter the hospital. Compare with 05a, 05b and 05b2, including Hindi and Marathi.

### 7. Close out

Verification below, `break-ui` on 23 and 25 (long names and emails, Hindi and Marathi, 60 staff), docs and AGENTS.md updates, `## Result`.

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check`, `scripts/db-test.sh` all pass. `node scripts/realtime-check.mjs` still passes.
- In the simulator as the demo owner: Staff lists the seeded people with the right tiles, badges and captions; search and every chip filter; Pending shows the invites saved during registration.
- Add a Staff person → share sheet opens with the code and Hospital ID → 25b shows the same code; Copy shows the toast; New Code changes it; Resend reshares; change role to Doctor and Save; Revoke removes it from Pending.
- On a member: change role and Save; Make owner on and Save (owner badge appears); try to deactivate the only owner from another owner account → `last_owner`; deactivate a staff member → they disappear from Active.
- As the demo admin: owners are read-only; Make owner is hidden. Your own record is read-only.
- Join, new person: sign out → Sign In → Join with code → email, Hospital ID, code → 05b → set a password → lands in the hospital with that role's tabs.
- Join, existing account (a demo login from another hospital) → 05b2 → Sign In and Join → lands in the new hospital; signing out and in again shows Choose Hospital with both.
- Join failures: wrong code shows `invite_invalid`; 11 wrong codes then the right one still fails; after New Code the new code works. A revoked code fails.
- Hindi and Marathi on 23, 25b, 05a and 05b: no clipping at 130% text size.
- End to end: owner invites a doctor, shares the code, the doctor joins on a second simulator or after sign-out, and the owner's Staff list shows them Active with the Doctor badge.

## AGENTS.md updates

- Backend: `invite_check` joins `my_memberships()` as a documented exception to "every `public` RPC starts with `private.require_role`": it is callable signed out and answers only when email, Hospital ID and code all match, with a per-invite wrong-code limit.
- Flow decisions: invites are shared as code + Hospital ID from the share sheet until plan 18. Join is email + Hospital ID + code, then create the account or sign in (05b/05b2). Nobody changes their own role or deactivates themselves from Staff.

## Design document updates

- Status: Staff and invites built. Function count and the Staff row (new `staff_members`, `invite_check`, `invite_set_role`; changed `invite_revoke`, `invite_renew`).
- Security section: the signed-out invite check, its limits, and the remaining risk (no per-IP limit in Postgres; the Supabase API's own limits apply). Plan-differences table: plan 04's "code only works signed in" replaced.
- Frontend section: the nested staff Stack and the join routes. `Last checked against`.

## Remaining

Steps 1–6 are built and committed on `plan-09-staff-invites` (`3bae0b3`, `051af06`, `f914860`, `1cfe9da`, `95239e1`, `24bbadf`; close-out in the next commit). Typecheck, lint (no new warnings), `i18n:check` and `scripts/db-test.sh` pass (`01_isolation.sql` 169, `02_invites_staff.sql` 107). AGENTS.md, `docs/architecture.md` (and diagram 10) and DESIGN.md are updated.

Checked by Claude (9 Nov 2026, iOS simulator, Expo Go, demo owner at Sahyadri):
- 23 (Active), 23b (Pending), 24, 25 and 25b match the designs above the fold; 05a in English and Hindi, 25b in Marathi; nothing clips.
- Worst case: an invite named "Dr. Venkataraghavan Subramaniam Ramachandran-Iyengar" with a 70-character email truncates cleanly on 23b and 25b (the card's email now wraps to two lines). That test invite was revoked.
- The demo hospital keeps one pending test invite, Dr. Arvind Joshi (`arvind.joshi@demo.arogyasetu.test`, doctor), for your checks.

Changes from the plan:
- Wrong `invite_check` codes are counted in the existing `private.rate_limits` (key = md5 of hospital + email) instead of a new table.
- `staff_members` checks membership with `my_admin_hospital_ids()` instead of `require_role`, so a suspended (read-only) hospital can still read its staff.
- The invite code uses a new `invite-code` text style (26px, extra bold, 1.56px tracking, Latin only) to match 25b, not the 22px `token` style. 25b's round Copy and Share buttons use a new `surface` Button variant (white); both icons are `strong`, where the mockup draws Copy in ink.
- Relative times ("5 min ago") use translated strings, not `Intl.RelativeTimeFormat`, which Hermes may lack; after a week they show the date.
- New shared pieces: `InnerScreen`, `RoleOptions`, `PersonCard`, `HintLine`, `StaffRow`, `StaffTile`/`StaffBadges` (`src/components/staff/`), `useDoneToast`, `useShareInvite`, `Card variant="tint"`, `Fab icon`, `lib/password.ts`, `lib/invite-code.ts`, `scripts/join-check.mjs`. Twelve Lucide icons added.
- Marathi Staff titles use कर्मचारी, matching the existing tab label.
- Doctors on the Staff screens use the doctor role tile (sky stethoscope), not their specialty tile, so every role has one consistent icon (user, 9 Nov 2026). Design 23 and DESIGN.md were updated first.

Open:
- [ ] **You:** run `scripts/join-check.mjs` and the plan 09 tap-through in [TODO.md](../../../TODO.md).
- [ ] **Claude:** fix anything found, add `## Result`, set `Status: done` and remove the item from `TODO.md`.
- Not seen on screen (no scrolling or tapping here): Make owner, Deactivate and Revoke below the fold, the share sheet, toasts, 05b and 05b2 (they need the checked invite in memory).

- 10 Nov 2026 (user): no share sheet anywhere. Send Invite opens 25b; 25b drops Share and Resend, New Code fills the width, and Copy copies the whole invite text (`staff.inviteMessage`, toast "Invite copied"). `share-invite`/`useShareInvite` became `invite-message`/`useInviteMessage`. Every Staff row's caption is the email. Join's Hospital ID and code keep the caret where the person edits. Accept and Join no longer flashes 05a.
- 10 Nov 2026 (user): 25b's section is "Join details" with two `tint` panels, Hospital ID then Invite code (code panel keeps Copy); the button stays **New Code**, with "Code expired? Make a new one. The old one stops working." to match Join's "Code expired? Ask your hospital admin for a new one." (hi नया कोड, mr नवीन कोड).
- 10 Nov 2026 (user): 25b drops the Hospital ID panel again; the section is "Invite code" again (specific beats generic) with just the code panel, and Copy still includes the Hospital ID.
- 10 Nov 2026 (user): no pinned dock on 24, 25 and 25b; `InnerScreen` puts the buttons after the content. DESIGN.md now pins a dock only on the live queue (07, 08); 10, 12, 13, 15–22 and 27 change when built.
