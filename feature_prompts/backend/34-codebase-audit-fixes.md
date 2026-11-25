# 34 · Codebase audit fixes

**Status: done** (database tests and manual checks are yours: root `TODO.md`)

## Goal

Fix 9 critical bugs and performance issues from ponytail audit: live update channel race condition, Call Next double-finish protection, 200-row truncation, name search index, session end timing, duplicate doctors, note drafts leakage, patient moves constraint, and birthday timezone. Remove ~345 lines of dead code. Implement Matt Pocock's architecture deepening: one booking-rules module and unified data keys/refresh system.

## Approaches considered

1. **Fix each item individually as separate PRs** - Clean separation, but creates many PRs and may miss cross-cutting impacts.
2. **Single comprehensive PR for all fixes** - One review cycle, but larger diff that's harder to audit.
3. **Group by risk/cost: Must Fix first, then Should Fix, then Nice to have + Matt Pocock deepens** - Prioritizes critical fixes while managing review load.

**Chosen:** Approach 3. Critical data integrity and security bugs get high priority. Matt Pocock architecture deepening (A and C) addresses root causes of churn in booking flows.

## Karpathy review (applied to this plan)

The karpathy-guidelines were run against this plan before approval; what they changed or confirmed:

1. **Think before coding — assumptions made explicit.** The 9 already-fixed working-tree items are assumed correct until proven: each is verified (lint, typecheck, `scripts/db-test.sh` where backend) before it is committed. Commits stay small — one per logical fix, asked before each, on a branch via PR.
2. **Simplicity first — one scope question, decided.** Data Keys (C) was offered as minimal scope (only topic-paired keys, ~1/3 the diff); the full refactor was chosen at plan review. No other item survived a simplicity challenge: the must-fixes are pure bug fixes, the dead-code items delete ~345 lines, and booking-rules (A) replaces drifted copies (5/4/3 status lists) with one list.
3. **Surgical changes — constraints.** The use-doctor.ts split and RPC error-code table stay deferred (Architecture review verdict); they are not bundled into this work. Dead code is deleted only where listed (form-control directory, `useDaySession`); `focusNote` stays.
4. **Goal-driven execution — build order, each step verified before the next:**
   1. Must-fix bugs: note drafts → nightly job → channel config → commit Call Next (verify 6, 8, 1, 2)
   2. Should-fix: patient moves constraint, birthday timezone (verify 15, 9)
   3. Dead code: form-control directory, `useDaySession` (verify 11, 12)
   4. Deepening A: booking-rules module + TS/SQL consistency test (verify 10, 13)
   5. Deepening C: data-keys full refactor (verify 14)

## Ponytail Audit Summary

9 fixes already in the working tree, 5 more needed:
- Live update channel config (minor fix)
- Note drafts security leak
- Nightly job session end timing
- Patient moves session constraint
- Birthday timezone validation

Plus 3 cleanup items and Matt Pocock architecture deepening.

### Must Fix (Critical bugs)

1. **Live update channel config missing broadcast/presence flags (CRITICAL - PARTIAL FIX APPLIED - NOT COMMITTED)** (`apps/merchant/src/hooks/use-live-updates.ts`)
   - **What this is:** Realtime channel subscriptions for live updates across screens
   - **Current state:** Reference counting was added (lines 7-11, 29-47, 54-64), but channel config at line 41 is `{ config: { private: true } }` without `broadcast: false` and `presence: false`
   - **Problem:** Missing flags could cause broadcast events to propagate unexpectedly between screens sharing the same topic
   - **Fix:** Add `broadcast: false` and `presence: false` to channel config:
     ```typescript
     .channel(topic, { config: { private: true, broadcast: false, presence: false } })
     ```
   - **If we skip it:** Potential for unnecessary broadcast traffic, though reference counting prevents the major race condition

2. **Note drafts leak on sign-out (SECURITY - NOT COMMITTED)** (`apps/merchant/src/stores/auth-store.ts`, `apps/merchant/src/lib/clear-local-data.ts`, `apps/merchant/src/stores/note-draft.ts`)
   - **What this is:** Note drafts kept in memory until visit closed
   - **Problem:** Sign-out doesn't clear drafts, allowing next person on shared phone to read clinical notes
   - **Current state:** `useNoteDraft` store (note-draft.ts:12-21) has `clearDraft` but no `clearAllDrafts`. `clearLocalData()` (clear-local-data.ts:11-16) only clears query cache and hospital ID - DOES NOT clear note drafts.
   - **Fix:** 
     - Add `clearAllDrafts` function to note-draft.ts
     - Call it from `clearLocalData()`
   - **If we skip it:** Patient confidentiality breached on shared phones

3. **Nightly job ends late sessions prematurely (NOT COMMITTED)** (`supabase/migrations/20261031100300_appointments.sql:1125-1126`)
   - **What this is:** Job runs at 23:25 hospital time to end sessions that should have ended by then
   - **Problem:** The WHERE clause includes `session_date <= local_today` but the OR condition only checks `session_date < local_today OR end_time < now`. A 23:30 session on today's date will be selected (due to `session_date <= local_today`) and incorrectly ended.
   - **Current code:**
     ```sql
     where s.status in ('scheduled', 'live', 'paused')
       and s.session_date <= private.local_today(h.time_zone)
       and (s.session_date < private.local_today(h.time_zone)
            or s.end_time < (now() at time zone h.time_zone)::time)
     ```
   - **Fix:** Change the OR condition to check end_time only for today's sessions:
     ```sql
     where s.status in ('scheduled', 'live', 'paused')
       and (s.session_date < private.local_today(h.time_zone)
            or (s.session_date = private.local_today(h.time_zone) and s.end_time::time < (now() at time zone h.time_zone)::time))
     ```
   - **If we skip it:** Sessions ending after 23:25 get incorrectly ended, patients can't be seen

4. **Call Next double-finish protection (FIXED - NOT COMMITTED)** (`apps/merchant/src/hooks/use-today.ts:178`)
   - **What this is:** RPC `call_next` with `p_finish_current: false` prevents double-finish race
   - **Status:** Implemented in working tree at `apps/merchant/src/hooks/use-today.ts:178` - NOT YET COMMITTED

### Should Fix (Data Quality / Architecture)

5. **Patient moves not limited to correct session (NOT COMMITTED)** (backend RPC)
   - **What this is:** Move/reschedule appointment functions
   - **Problem:** When session ends, only checks target is same hospital, not same doctor/day
   - **Fix needed:** Require same doctor AND same day when ending session

6. **Birthday timezone around midnight (NOT COMMITTED)** (multiple files)
   - **Problem:** Birthdays use server UTC, between midnight-05:30 IST babies are refused
   - **Fix:** Use `hospital_today()` function consistently for date validation

### Already Fixed (in working tree - NOT COMMITTED)

7. **200-row PostgREST truncation** - `useBooking.ts:248-259` uses RPC `get_doctor_openings` instead of loading full session list
8. **Name search with hospital-scoped trigram index** - Migration 20261114084002:8-11 has `gin (hospital_id, name_key gin_trgm_ops)` including hospital_id
9. **Duplicate doctor on re-invite** - Migrations 20261124084000 and 20261124084100 implement doctor reuse logic
10. **Seed SQL production guard** - seed.sql:12 checks `current_setting('SUPABASE_PROJECT_REF', true) = 'arogyasetu'`
11. **Doctor openings RPC** - `supabase/migrations/20261120000000_doctor_next_opening.sql`
12. **Payment transfer on reschedule** - Migration 20261116090000:75 copies old booking fee to new one

### Nice to have / Dead Code (NOT COMMITTED)

13. **Dead form-control code** (~8164 bytes, appears to be ~345 lines)
    - **Status:** Directory found at `apps/merchant/src/components/ui/form-control/index.tsx`
    - **Usage:** Not imported or re-exported anywhere; only has internal gluestack import
    - **Fix:** Delete entire directory
    - **Count:** ~345 lines

14. **Unused `useDaySession` function** (`apps/merchant/src/hooks/use-doctor.ts:144-170`)
    - **Status:** Exported but never used anywhere
    - **Fix:** Remove function

15. **`focusNote` used as prop** (`apps/merchant/src/components/queue/now-seeing.tsx:16`)
    - **Status:** Exported and passed as prop to NowSeeing component
    - **Action:** Keep it - it's a forward ref helper for the note textarea

## Matt Pocock Deepening: Booking Rules Module (A)

**Problem:** Booking rules (what a booking allows next, session's next step, call order, token limits) spread across `use-booking.ts`, `use-today.ts`, `use-queue-action.ts`, and backend RPCs. Plans 22, 25, 31 each changed rules in 4-8 files with inconsistent results.

**Status drift already happened (architecture review evidence):** "which statuses hold a queue place" is copied with different answers:
- 5 statuses in `HOLDING` (use-doctor.ts:22): `["booked", "checked_in", "in_consultation", "skipped", "completed"]`
- 4 statuses in `private.is_active_status` (20261031100300_appointments.sql)
- 3 statuses in `useSessionPatients`
- 5-status `IN (...)` twice in 20261120000000_doctor_next_opening.sql:38

Adding a status (e.g. `no_show`) means touching 4 TS files plus 2 SQL locations; missing one silently corrupts counts, the board summary, and opening-hours calculation.

**Files to modify:**
New module: `apps/merchant/src/lib/booking-rules/`

**What done looks like:**
- `booking-rules.ts` module exports:
  - `HOLDING` - the one status list
  - `canCheckIn(booking, session, now)` - based on status checks
  - `canCompleteVisit(booking, session, now)` - based on `HOLDING` array
  - `getNextTokenOffset(session, bookCount, tokenCount)` - token calculation logic
  - `getCallOrder(visits, doctorSessions)` - moves `byCallOrder` out of use-today.ts:50-56
- All screens use this single source of truth; hooks shrink to data plumbing
- First JS test: `booking-rules.test.ts`
- **TS/SQL consistency test:** one canonical SQL helper (`private.is_active_status`) plus a test (or checked list) asserting the TS and SQL status lists agree - drift becomes a failing test instead of a queue bug

## Matt Pocock Deepening: Data Keys Module (C)

**Problem:** App uses 80+ hand-typed data keys and multiple refresh lists after writes. Finding 10 from earlier audit shows inconsistency between what keys are used and how they're invalidated.

**Measured evidence (24 Nov 2026):** 81 hand-typed key literals across 24 files (`["memberships"]` re-typed 12×, `["today-board"]` 7×, `["bookings"]` 3×); 47 `invalidateQueries` calls re-type key fragments by hand; the refresh helpers are imported in 13 components; `useLiveUpdates` takes keys per call ([use-live-updates.ts:15](apps/merchant/src/hooks/use-live-updates.ts)), so every call site re-states the topic→keys mapping.

**Scope decision (plan review):** full refactor of all 80+ keys in one pass (the minimal topic-paired-only variant was considered and rejected). Land it after the bug fixes and deepening A, as its own commit, so the review diff stays readable.

**Files to modify:**
- `apps/merchant/src/lib/data-keys.ts` (new module)
- All hooks using `useQuery`, `useMutation`, or `queryClient.invalidateQueries`

**What done looks like:**
- Typed key factories: `bookingKey(id)`, `todayBoardKey(hospitalId, day)`, `doctorOpeningsKey(hospitalId, from, to, excludeSessionId)`, ... — types prevent typos and mismatched keys
- `REFRESH_PATTERNS` map (e.g. `afterBookingSave` array) - the invalidation lists from `useRefreshBookings` (8 families) and `useRefreshDoctor` move here
- `useLiveUpdates(topic, keys)` derives its keys from the topic via that map instead of taking them per call — the topic→cache mapping stops being duplicated at every call site
- Fold in `lib/topics.ts` (5 lines): topic + default keys exported together

**Why it matters (architecture review):** every new key family must be added to every refresher and every `useLiveUpdates` call; a missed entry means a screen silently stops refreshing live — the failure mode is invisible.

**Key patterns found:**
- Booking-related: `["booking"]`, `["bookings", hospitalId, day]`, `["today-board", hospitalId]`, `["doctor-sessions", doctorId, from, to]`, `["doctor-openings", ...]`, `["day-session", sessionId]`
- Doctor-related: `["doctor", doctorId]`, `["doctor-blocks", doctorId]`, `["doctor-for-member", memberId]`
- Patient-related: `["patient", patientId]`, `["patients"]`
- Membership-related: `["memberships"]`, `["my-profile", memberId]`
- Session-related: `["session-patients", sessionId]`
- Misc: `["specialties"]`, `["registered-hospital", hospitalId]`, `["registered-invites", hospitalId]`, `["hospital-profile", hospitalId]`, `["hospital-schedule", hospitalId]`, `["today-board"]`, `["bookable-doctors", hospitalId]`, `["booking-note", appointmentId]`, `["past-visits", patientId, today]`

## Verification

1. **Live updates:** Sign in on 2 phones, visit Session Board, check Today screen updates live
2. **Call Next:** Two rapid taps on same patient - verify visit only marked done once
3. **Doctor openings:** Doctor with 500 sessions - verify booking screen shows correct first opening date
4. **Name search:** Search "ram" - verify hospital-scoped query plan
5. **Seed guard:** Run on database without allow_seed - verify exception (already done)
6. **Note drafts:** Sign out - verify drafts cleared (check next login)
7. **Duplicate doctor:** Invite same email twice - verify one doctor record
8. **Nightly job:** Session ending after 23:25 on today's date stays open until its end_time passes
9. **Birthday:** Patient born today at 00:30 IST - verify accepted (not refused by UTC date)
10. **TS/SQL status lists agree:** booking-rules HOLDING matches private.is_active_status
11. **Lint:** `npm run lint` passes
12. **Types:** `npx tsc --noEmit` passes
13. **Matt Pocock A:** Booking detail and queue row offer same Check In options
14. **Matt Pocock C:** All data keys use the keys module, no hand-typed string literals
15. **Patient moves:** With a session ended, move a booking to a session of a different doctor or day - verify refused

## Architecture review verdict (items not changing this plan)

- **use-doctor.ts split (Worth exploring):** ~10 exports span doctor, sessions, blocks, schedule. Only after deepening A and C land: move session hooks into `use-sessions.ts`, delete the dead `useDaySession`. Low priority — app is small, file is navigable.
- **Table-driven RPC error codes (Speculative):** code→message matchers scattered across call sites, but few of them and readable today. Only if call sites multiply.
- Both are deferred, not dropped — noted here so a future review doesn't re-suggest them from scratch.

## Total fixes planned

- **Must Fix (Code changes needed):** 4 critical issues
  - Note drafts leak on sign-out (security fix — architecture review's #1, "should not wait")
  - Nightly job ends late sessions prematurely (backend bug, "should not wait")
  - Live update channel config (add `broadcast: false`, `presence: false`)
  - Call Next double-finish protection (already implemented, just needs commit)
- **Should Fix (High priority):** 2 issues
  - Patient moves not limited to correct session
  - Birthday timezone around midnight
- **Already Fixed (in working tree, NOT COMMITTED):** 9 items verified
  - Reference counting for live channels
  - Call Next `p_finish_current: false` (prevents double-finish)
  - Doctor reuse on re-invite (migrations 20261124084000 and 20261124084100)
  - 200-row truncation fix (RPC approach)
  - Name search with hospital-scoped trigram index
  - Seed SQL production guard
  - Doctor openings RPC
  - Payment transfer on reschedule
- **Nice to have:** 3 items (~345 lines of dead code + 1 unused function)
- **Deepening (architecture review endorsed):** booking-rules module with TS/SQL consistency test; data-keys module owning topic→keys mapping; live-updates seam folded into data-keys

## AGENTS.md updates

- None (this is a bug fix, not a new pattern)

## Design document updates

- `docs/architecture.md` - update realtime flow diagram (channel sharing bug)
- Update booking flow section for module changes
- Update Max Check section with seed guard info
- **Line 239:** Fix "Four states" to "Five states count as active bookings: booked, checked_in, in_consultation, skipped, and completed"

## Existing work in progress (from git status)

The following migrations are already in the working tree and should be kept:
- `supabase/migrations/20261120000000_doctor_next_opening.sql`
- `supabase/migrations/20261124084000_reuse_doctor_on_reinvite.sql`
- `supabase/migrations/20261124084100_invite_set_role_reuse_doctor.sql`
- `supabase/migrations/20261115004853_reschedule_checked_in.sql` (already exists)

## Notes

- **Shortcut:** The 200-row fix uses RPC approach; if performance issues, consider materialized view
- **Shortcut:** Live update channel sharing fix assumes channel reference counting pattern; must verify no memory leaks
- **Shortcut:** Booking rules module initial implementation covers core flows; may need expansion for edge cases
- **Cost:** SMS auth costs ~₹12,033/month at 1,000 hospitals (MSG91) vs email OTP ~₹557/month

## Result

Checked against the code on 24 Nov; three of the plan's fixes were wrong and were corrected (user approved):

- **Call Next (item 4):** `p_finish_current: false` made Checkout's "Call token N next" fail every time (`consultation_active`). Checkout now runs `markDone` then `call_next`; a second phone gets `status_changed`.
- **Nightly job (item 3):** the original job was correct (ends today's open sessions at 23:55; Resume after the end time is allowed). The edit had a syntax error and would have ended late-running sessions hourly. Restored.
- **Patient moves (item 5):** End Session: same doctor, same day. Change a Day: same doctor, any day (product flows). Reschedule unchanged; the draft had limited it to the same doctor and day.
- **Applied migrations:** 745e7f7 edited two committed migrations, which `db push` never re-runs. Both restored; fixes are in `20261125014500_move_rules_hospital_dob.sql`. The (hospital_id, name) search indexes were dropped from scope (they need `btree_gin`).
- **Birthday (item 6):** `check_patient` uses `private.hospital_today`.
- **Dead code:** `useDaySession` and its key removed; form-control was already gone.
- **Deepening A:** `booking-rules` keeps `HOLDING` and new `ACTIVE`; its four unused, incorrect helpers are removed; `npm run status:check` compares them with their SQL twins.
- **Deepening C:** no hand-typed query keys remain. `lib/topics.ts` was not folded into data-keys (no gain).
- **Not done here:** the seed guard checks a setting Postgres doesn't have, so it never fires (left as is); the use-doctor split and RPC error table stay deferred.

- **After db push (24 Nov):** the three never-applied migrations from the earlier commits failed or misbehaved and were fixed before applying: `get_doctor_openings` (unqualified tables, wrong column and types, no hospital check; now runs as the caller, checks `my_hospital_ids`, takes `p_exclude_session`), and reusing an unclaimed doctor row now reactivates and locks it. `patient_create` sets `hospital_id` before checking fields (`20261125030000`, `20261125040000`).
- **Verified:** `supabase db push` applied all six; `scripts/db-test.sh` 685 passed, 0 failed; typecheck, lint (0 errors), `status:check`, `i18n:check` pass.

Commits: 50ab904, 11ec265, 258e09b, 71ca127, 42be98d, ba21a03, c6755d9, f06f150, 4bb5965, e478c64.
