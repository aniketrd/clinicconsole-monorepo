# 09b · Access removed and Rejoin

Status: done
Scope: frontend (merchant) + backend

## Goal

Someone whose staff access was removed sees which hospital removed them (02c Access removed). If that hospital has invited them again, they see the invite and rejoin by typing the code on the same screen (02d Rejoin Hospital), without signing out.

## Decisions

- Two states replace the single "No access · You don't have access to any hospital" screen (user, 10 Nov 2026). This changes plan 03's "removed from every hospital → no screen of its own".
- **02c Access removed** (deactivated, no invite): "Access removed", "Your access to **{hospital}** was removed. Ask the hospital admin to invite you again.", the You card (name, email), **Sign Out** (primary, LogOut), Contact us. No Join with Invite Code: if an invite for their email existed, they would be on 02d (user, 10 Nov).
- **02d Rejoin Hospital** (deactivated, pending invite): "Rejoin Hospital"; tint invite card ("You're invited back to", hospital, city, role badge, "Invited by {name}", "Code expires {date}"); the You card; an **Invite code** field, the same as 05a (KeyRound, `XXXX-XXXX`, caret kept with `useFormattedField`); "Ask your hospital admin for the code."; **Rejoin** (primary, BadgeCheck) → `invite_accept(code)`; **Sign Out** (tonal); Contact us. The code stays required (user, 10 Nov: code on the same screen, not a separate page).
- Several hospitals: 02c names every hospital that removed them, joined ("A and B"); 02d shows one invite card per invite, newest first, and the one code field (the code picks the hospital).
- Header on both: brand + EN▾, no Back (they're signed in; Sign Out is the way out), like 05b2 without Back.
- New read-only RPC `my_rejoin_invites()` (signed in): pending, unexpired invites for the caller's sign-in email **only at hospitals where the caller has a deactivated membership**, and only for hospitals that are not closed. Returns `invite_id, hospital_id, hospital_name, hospital_city, role, invited_by, expires_at`; never the code. The membership condition is the guard: sign-up gives a session without confirming the email, so without it anyone could sign up with someone's address and learn who invited them where.
- `my_memberships()` gains `full_name` (the member's name at that hospital) for the You card; the function is dropped and recreated, and the types regenerated. No table changes.
- `invite_accept` is unchanged: it already takes the code, checks the email, reactivates the old membership with the invite's role, and limits wrong codes to 10 an hour per user. Errors show under the field with the existing `errors.*` copy.
- Routing: `useCurrentMember` splits `removed` into `removed` (02c) and `rejoin` (02d) using `my_rejoin_invites`, fetched only when no membership is usable. Not persisted (it is about a code the person is waiting for). Hospitals that are closed count as neither.
- After Rejoin: set the hospital, invalidate `memberships`, go to `/` (the role's home), the same as 05b.
- Routes: `src/app/access-removed.tsx` (02c) and `src/app/rejoin.tsx` (02d); `index.tsx` redirects to them instead of drawing `StatusScreen`. Both use `AuthScreen` without Back.

## Out of scope

- A deactivated person who is still active at another hospital never sees 02c/02d (they land in that hospital); rejoining the other one goes through Sign out → Join. Noted in `docs/feature-ideas.md`.
- Showing deactivated staff on Staff (already in feature ideas).
- Reactivating without a code.

## Steps

### 1. Backend

Migration `rejoin_invites`: `public.my_rejoin_invites()` (stable, security definer, `search_path = ''`, reads `auth.users` email for `auth.uid()`, joins `hospital_members` with `status = 'deactivated'`), granted to `authenticated` only; drop and recreate `public.my_memberships()` with `full_name` added (same grants). Tests in `supabase/tests/02_invites_staff.sql`: a deactivated member with a pending invite sees it, without a code column; an active member, a stranger with the same email at another hospital, an expired or revoked invite and a closed hospital see nothing; `anon` can't call it; `my_memberships` returns `full_name`. Add `my_rejoin_invites` to the signed-out sweep in `01_isolation.sql`. Regenerate `packages/db-types`. Done: `scripts/db-test.sh` passes.

### 2. State and routing

`useCurrentMember`: when memberships exist but none is usable, query `my_rejoin_invites` (`["rejoin-invites", userId]`, not persisted) and return `rejoin` when it has rows, else `removed`; loading and offline as today. `index.tsx`: `removed` → `/access-removed`, `rejoin` → `/rejoin`. Remove the `system.accessRemoved*` strings once unused.

### 3. 02c Access removed

`src/app/access-removed.tsx` on `AuthScreen` (no Back): `page-title`, body text with the hospital names in `ink` semibold, the You card (reuse 05b2's You card component), Sign Out (`primary`, `auth` size) → `signOutAndClear`. Strings `access.*` in en, hi, mr. Compare with `02c_access_removed`.

### 4. 02d Rejoin Hospital

`src/app/rejoin.tsx`: invite card(s) (reuse the 05b invite card), You card, Invite code field (react-hook-form + zod, `cleanInviteCode`, `formatInviteCode`, `useFormattedField`), hint, Rejoin (disabled with `ButtonSpinner` while sending) → `invite_accept` → set hospital, invalidate memberships, `router.replace("/")`; errors under the field; Sign Out tonal. Strings `rejoin.*`. Compare with `02d_invited_back`.

### 5. Close-out

Design README and `index.html` list 02c and 02d; DESIGN.md change-log entry; `docs/architecture.md` (sign-in states, the new RPC and its guard); AGENTS.md flow line; TODO.md checks; this plan's Result.

## Verification

- `scripts/db-test.sh` passes with the new tests; typecheck, lint, `i18n:check`.
- Simulator, as a test login: deactivate it → sign in → 02c names the hospital; Sign Out works.
- Invite the same email again → sign in → 02d shows the hospital, role, inviter and expiry; a wrong code shows the error under the field; the right code lands in the role's home, and Staff shows them Active again.
- Hindi and Marathi on both screens; nothing clips with a long hospital name.
- End to end (user, in TODO.md): deactivate → re-invite → rejoin with the shared code on a phone.

## AGENTS.md updates

Flow decisions: replace "Removed from every hospital → no screen of its own" thinking with: deactivated staff see 02c Access removed, or 02d Rejoin Hospital when that hospital has invited them again (code on the same screen); `my_rejoin_invites` returns invites only where the caller has a deactivated membership. Backend: add `my_rejoin_invites()` to the RPC exceptions list (caller's own data, like `my_memberships()`).

## Design document updates

Sign-in states and the start-up routing table (02c, 02d); the RPC list (`my_rejoin_invites`, `my_memberships.full_name`) with the email-confirmation guard; plan 03 deviation table (removed state now has screens); status row for plan 09b.

## Result

Built on `plan-09-staff-invites` (10 Nov 2026).

- Backend: `my_rejoin_invites()` and `my_memberships.full_name` (migration `20261110082720_rejoin_invites`); 14 new database tests plus a stranger check; all suites pass (01: 171, 02: 120, 03–07 unchanged).
- App: `useCurrentMember` adds the `rejoin` state; `/access-removed` (02c) and `/rejoin` (02d); shared `InviteCard` (also used by 05b) and `FormattedField` (also used by 05a).
- Checked in the simulator with sample data (a temporary, uncommitted patch, since the simulator is signed in as the owner): both screens match the designs in English, 02d in Hindi and 02c in Marathi fit. The real deactivate → rejoin flow is in TODO.md.
- Changes during the build: the 02d "Invited by" icon is UserCheck, as on 05b; both designs put the logo left as the app does without Back; `common.signOut` is now "Sign Out" (title case, as the design writes buttons).
