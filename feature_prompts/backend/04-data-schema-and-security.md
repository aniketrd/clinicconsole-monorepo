# 04 · Data schema and security (Supabase)

Status: done
Scope: backend (shared by all apps)

## Goal

Every flow in plan 03 has a database behind it: tables, the rules for who can read what, server functions for every change, live updates, file storage and tests. It runs on a Supabase cloud development project; the same migrations later create the production project. This plan builds the backend only; wiring screens to it is the next plan.

## Decisions

### Answers from the user (2026-10-31)

- **Supabase is the only backend.** Sign-in (Supabase Auth), data (Postgres), business rules (Postgres functions), live updates (Realtime), files (Storage), and Edge Functions only for jobs Postgres can't do. No other server, no Clerk.
- **Cloud first, no local Supabase** (user, 2026-10-31; replaces "local first"). The Mac has no container runtime, so there is no `supabase start`. Work happens against a cloud **development project**; a separate production project comes later from the same migrations.
- **Migrations still live in the repo** at the root under `supabase/` (monorepo, plan 04a), shared by the merchant app now and the patient app later. They are applied with `supabase db push`; nothing is changed by hand in the dashboard.
- **Invites are shared from the app** (WhatsApp/SMS share sheet) as a join link + 8-character code. No email service in v1. The invite table already holds everything an email needs, so email via an Edge Function + provider can be added later without schema changes.
- **Hospital access = active membership.** The database lets a person see any hospital where they have an active staff record; the app shows only the hospital chosen at sign-in. Removing someone takes effect on their next request.

### From the current Supabase docs (checked 2026-10-31)

- **New tables are not exposed to the app automatically** (hosted projects since 30 Oct 2026, CLI v2.106+ locally). Every table and function gets explicit `grant`s, separate from row rules. Source: Supabase changelog 45329.
- **Live updates use Realtime Broadcast from database triggers on private channels**, which Supabase recommends over Postgres Changes for scale and security. Channel access is checked by row rules on `realtime.messages`.
- **Authorization never reads `user_metadata`** (users can edit it). Names given at sign-up are display data only; roles live in our tables.
- **Views are created `with (security_invoker = true)`** or not at all; `security definer` functions live in a `private` schema that the app can't call directly, always check `auth.uid()`, and set `search_path = ''`.
- **Versioned migrations** (`supabase migration new`), not the declarative-schema engine, which is still marked experimental (pg-delta).

### Who runs what (cloud first)

Neither Claude's workspace nor its shell on the Mac can reach Supabase or npm, so the user runs the CLI commands (`db push`, tests, type generation) and pastes the output; Claude writes the migrations, tests and scripts. If the Supabase plugin's MCP connection is signed in later, Claude can run SQL, advisors and migrations against the **dev** project directly; production always stays with the user.

### No hard deletes (user, 2026-10-31)

Nothing the app does removes a row. Every "delete" is a status change that records who and when, and history stays readable:

- Staff → deactivated; doctors → `is_active = false`; invites → revoked.
- Appointments → cancelled / no-show / rescheduled; sessions → cancelled.
- Weekly blocks → archived (`is_active = false`); the empty future sessions they generated → `cancelled`, not removed.
- Patients → archived (hidden from search and booking, history kept).
- Hospitals → closed (staff lose access, data kept). This replaces "delete hospital" from plan 03.
- `appointment_events` and `audit_log` are add-only.
- Foreign keys use `on delete restrict`, and `delete` is never granted to `authenticated`, so even a bug can't remove rows.
- Permanent erasure (e.g. a patient's request under India's data-protection law, or a closed hospital's data after its retention period) is done only by a platform admin with the service role, outside the app, and is out of scope for v1.

### Design defaults picked

- **All writes go through server functions (RPC).** The app gets `select` on tables (filtered by row rules) and `execute` on functions; it gets no `insert`/`update`/`delete` on any table. One function per action (book, check in, call next…), so the rules in plan 03 hold for every app, including the future patient app, and every change is logged.
- **IDs:** `uuid` primary keys (`gen_random_uuid()`), safe to expose to the app. Audit tables use `bigint` identity. (Switch to UUIDv7 when Supabase moves to Postgres 18.)
- **Times:** `timestamptz` for moments; `date` + `time` for session schedules, read in the hospital's time zone (default `Asia/Kolkata`).
- **Text** columns are `text` with `check` constraints, not `varchar(n)`. Fixed value sets are Postgres enums.
- **Every foreign key is indexed.** Every column used in a row rule is indexed.
- **Row rules call `auth.uid()` as `(select auth.uid())`** and use one cached helper, `private.my_hospital_ids()`, so they stay fast.
- **Dated sessions are generated** from weekly blocks for the booking window: when a block changes, and nightly by `pg_cron`.
- **Patient ID:** 8 characters from `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (Crockford base32, no I/L/O/U), random, unique per hospital, stored uppercase without the hyphen; the app shows `K7M2-X9QA` and accepts any case, with or without the hyphen.
- **Queue order** (plan 03): priority patients first, in the order they were marked; then everyone else by `queue_key`. `queue_key` = token at check-in; a late arrival gets a key between the Xth and (X+1)th waiting patient (X = doctor's gap, else hospital default 2).
- **Token** = `sessions.next_token`, taken inside the booking function while the session row is locked, so two phones can never get the same number. Tokens are never reused.
- **Idempotent booking:** the app sends a `client_request_id`; a retried request returns the first booking instead of making a second.
- **Live update payloads carry IDs and status only**, never names. Screens refetch what they show.
- **Consultation notes** live in their own table, so staff can read and only doctors write, and owners/admins can't see them.
- **Audit:** `appointment_events` for every status change; `audit_log` (trigger-based) for edits to patients, staff records, doctors and hospital settings.
- **Email confirmation is off** in v1 (verify email is v1.5). Anonymous sign-ins stay off. Minimum password length 8.

### Ready for local caching (user, 2026-10-31)

Caching itself is designed in the app-wiring plan (TanStack Query cache saved on the phone). This schema prepares for it:

- Every row that changes has `updated_at`, so the app can fetch only what changed since its last sync.
- Bookings carry `client_request_id`, so a request retried after a dropped connection never creates a second booking.
- Tokens, check-in and queue actions need the server. v1 shows cached data offline (read-only, with the offline banner) and doesn't allow booking or queue actions until the connection is back.

## Out of scope

Later security and privacy work, recorded so it isn't lost (user, 2026-10-31):
- **Before real users:** custom SMTP provider (Supabase's built-in sender allows 2 emails an hour, too few for password resets); production project on Pro with backups and point-in-time restore; Supabase account MFA; spend cap.
- **Before 13 May 2027 (DPDP core obligations):** record patient consent at registration (who, when, language; verifiable parent/guardian consent for under-18s), patient data access/correction requests, breach-response runbook (initial intimation to the Data Protection Board without delay, detailed report within 72 hours, notify affected people), data-retention policy.
- **Later:** a "merge two patient records" tool for owners and admins, for duplicates the check can't catch (nicknames, very different spellings).
- **v1.5:** CAPTCHA (Cloudflare Turnstile) on sign-up, sign-in and password reset; two-factor sign-in for owners and admins, required for sensitive actions; instant sign-out of removed staff (Edge Function); log of who viewed which patient; leaked-password blocking (Pro).
- **Later:** extra encryption for consultation notes, ABHA integration, security review / pen test before public launch.

Sessions that cross midnight (night clinics are split at midnight in v1).

App screens and the Supabase client in the app (next plan). Email invites, email verification, priority approval (v1.5). Billing, patient app accounts, exact time slots. Platform-admin console: verification and suspension are set from the Supabase dashboard in v1.

## Schema

### Diagram

```mermaid
erDiagram
  hospitals ||--o{ hospital_members : "staff records"
  hospitals ||--o{ invites : ""
  hospitals ||--o{ doctors : ""
  hospitals ||--o{ patients : ""
  auth_users ||--o{ hospital_members : "one login, many hospitals"
  hospital_members |o--o| doctors : "doctor profile"
  invites |o--o| doctors : "pre-created doctor"
  specialties ||--o{ doctors : "specialty_code"
  doctors ||--o{ schedule_blocks : "weekly"
  doctors ||--o{ sessions : "dated"
  schedule_blocks |o--o{ sessions : "generated from"
  sessions ||--o{ appointments : "tokens"
  patients ||--o{ appointments : ""
  appointments ||--o{ appointment_events : "status history"
  appointments ||--o| consultation_notes : ""
```

### Schemas

| Schema | Exposed to app | Holds |
|---|---|---|
| `public` | yes | tables (read via row rules) and RPC functions (the only way to write) |
| `private` | no | helper functions used by row rules and RPCs (`security definer`) |
| `auth`, `storage`, `realtime` | Supabase-managed | users; files; channel access rules |

### Enums

| Type | Values |
|---|---|
| `member_role` | `owner`, `admin`, `doctor`, `staff`, `display` (waiting-room screen login: today's tokens and status only) |
| `member_status` | `active`, `deactivated` |
| `hospital_type` | `clinic`, `hospital`, `nursing_home` |
| `hospital_status` | `active`, `suspended`, `closed` |
| `verification_status` | `unverified`, `pending`, `verified`, `rejected` |
| `invite_status` | `pending`, `accepted`, `revoked` (expiry is `expires_at < now()`) |
| `session_status` | `scheduled`, `live`, `paused`, `ended`, `cancelled` |
| `appointment_status` | `booked`, `checked_in`, `in_consultation`, `completed`, `cancelled`, `no_show` (never arrived), `not_seen` (arrived, session ended before they were seen), `skipped`, `rescheduled` |
| `gender` | `male`, `female`, `other` |
| `cancel_reason` | `patient_request`, `doctor_unavailable`, `duplicate`, `other` |
| `priority_reason` | `emergency`, `elderly`, `other` |

### Tables

All tables: `id uuid primary key default gen_random_uuid()` unless noted, `created_at timestamptz not null default now()`, and `updated_at` (trigger-maintained) where rows change. Every table except `hospitals` has `hospital_id uuid not null references hospitals` and an index on it, so every row rule is a single indexed check.

**hospitals**

| Column | Type | Notes |
|---|---|---|
| name | text not null | 2–120 chars, as typed |
| name_local | jsonb | optional `{ "hi": "…", "mr": "…" }`, set later in Hospital settings; screens fall back to `name` |
| city | text not null | |
| phone | text not null | 10 digits |
| type | hospital_type | null until set in Hospital settings |
| address_line, state, pin | text | `pin` 6 digits |
| logo_path | text | Storage path |
| time_zone | text not null default `'Asia/Kolkata'` | |
| languages | text[] not null default `{en}` | `en`, `hi`, `mr` |
| booking_window_days | smallint not null default 14 | 1–90 |
| late_arrival_gap | smallint not null default 2 | 0–20 |
| verification_status | verification_status not null default `unverified` | set by platform admin |
| verification_doc_path | text | Storage path |
| status | hospital_status not null default `active` | |
| closed_at | timestamptz | set when an owner closes the hospital |
| closed_by | uuid → auth.users | |
| created_by | uuid not null → auth.users | |
| client_request_id | uuid not null | unique `(created_by, client_request_id)`: double-tapped registration creates one hospital |

**hospital_members** (one staff record per person per hospital)

| Column | Type | Notes |
|---|---|---|
| user_id | uuid not null → auth.users | |
| role | member_role not null | |
| full_name | text not null | per hospital; nothing shared across hospitals |
| status | member_status not null default `active` | |
| deactivated_at | timestamptz | |
| last_seen_at | timestamptz | used to pick the last hospital |
| | | unique `(hospital_id, user_id)`; index `(user_id, status)` |

Rule: at least one active `owner` per hospital, enforced by a trigger that rejects removing, demoting or deactivating the last owner.

**doctors** (a bookable doctor; exists before the person joins)

| Column | Type | Notes |
|---|---|---|
| member_id | uuid → hospital_members | null until the invite is accepted; unique |
| full_name | text not null | as typed |
| name_local | jsonb | optional `{ "hi": "…", "mr": "…" }`, set later in Doctor profile; falls back to `full_name` |
| specialty_code | text → specialties.code | filled in later; `other` allows `specialty_other` |
| specialty_other | text | only when `specialty_code = 'other'`, ≤ 80 chars |
| qualification, registration_no | text | filled in later |
| late_arrival_gap | smallint | null = hospital default |
| is_active | boolean not null default true | |

The owner/admin "I'm also a doctor here" switch creates or deactivates their `doctors` row.

**invites**

| Column | Type | Notes |
|---|---|---|
| code | text not null unique | 8 chars, same alphabet as Patient ID; typed by a signed-in invitee |
| link_token | text not null unique | 32 random bytes (base64url); only the shared link carries it; the only key that can preview an invite without signing in |
| full_name, email | text not null | email stored lowercase |
| role | member_role not null | not `owner` |
| doctor_id | uuid → doctors | created with the invite when role = doctor |
| status | invite_status not null default `pending` | |
| expires_at | timestamptz not null default now() + 7 days | |
| invited_by | uuid not null → hospital_members | |
| accepted_by | uuid → auth.users | |
| accepted_at | timestamptz | |
| | | partial unique `(hospital_id, email) where status = 'pending'` |

The join link is `arogyasetumerchantapp://invite/<link_token>` (and a web URL later). The 8-character code also works, but only after signing in with the invited email.

**schedule_blocks** (weekly pattern)

| Column | Type | Notes |
|---|---|---|
| doctor_id | uuid not null → doctors | |
| weekdays | smallint[] not null | ISO 1 (Mon)–7 (Sun), non-empty |
| start_time, end_time | time not null | `end_time > start_time`; no session crosses midnight in v1 (a night clinic is split at midnight) |
| name | text | null = the app shows Morning / Afternoon / Evening from `start_time`, translated; a custom name is stored as typed |
| token_limit | smallint | null = no limit |
| is_active | boolean not null default true | |

**sessions** (one doctor, one date, one block)

| Column | Type | Notes |
|---|---|---|
| doctor_id | uuid not null → doctors | |
| block_id | uuid → schedule_blocks | null for one-off sessions |
| session_date | date not null | hospital-local |
| start_time, end_time | time not null | can differ from the block (Change one day) |
| name | text | |
| token_limit | smallint | null = no limit; counts **active** bookings (booked, checked_in, in_consultation, skipped), so a cancellation frees a place. Token numbers are never reused, so a session with limit 30 can show token #31 (user, 2026-10-31) |
| status | session_status not null default `scheduled` | |
| next_token | integer not null default 1 | |
| started_at, ended_at | timestamptz | |
| cancel_note | text | |
| | | unique `(doctor_id, session_date, start_time)`; index `(hospital_id, session_date)` |

**patients**

| Column | Type | Notes |
|---|---|---|
| patient_code | text not null | Patient ID; unique `(hospital_id, patient_code)` |
| full_name | text not null | |
| name_key | text generated | `full_name` normalized to NFC, zero-width joiners (U+200C, U+200D) removed, spaces collapsed, lowercased; used only for duplicate checks |
| name_phonetic | text not null | spelling key across scripts, set from `full_name` by `private.phonetic_key()` on insert and update; index `(hospital_id, phone, name_phonetic)` |
| preferred_language | text not null | `en`, `hi` or `mr`; defaults to the registering screen's language; used for the token slip now, SMS and the patient app later |
| phone | text not null | 10 digits; index `(hospital_id, phone)` |
| gender | gender not null | |
| dob | date | either `dob` or `age_years` required (check) |
| age_years | smallint | 0–130; with `age_recorded_on date` so age stays correct over time |
| address_line, city, pin | text not null | |
| guardian_name, guardian_relation | text | required when under 18 (checked in the function) |
| alt_phone, email, blood_group, allergies | text | optional |
| emergency_name, emergency_phone | text | optional |
| is_archived | boolean not null default false | archived patients are hidden from search and booking |
| archived_at, archived_by, archive_reason | timestamptz, uuid → hospital_members, text | reason required (duplicate, test, other) |
| created_by | uuid not null → hospital_members | |
| | | partial unique `(hospital_id, phone, name_key) where not is_archived`: same name on the same number can't be added twice (archiving a duplicate frees the name) |

**appointments**

| Column | Type | Notes |
|---|---|---|
| session_id | uuid not null → sessions | |
| doctor_id | uuid not null → doctors | copied from the session for simple filters |
| patient_id | uuid not null → patients | |
| token | integer not null | unique `(session_id, token)` |
| status | appointment_status not null default `booked` | |
| visit_reason | text | |
| queue_key | numeric | set at check-in |
| is_late | boolean not null default false | |
| moved_from_id | uuid → appointments | set when a waiting patient was moved here from an ended session; they go first (see Queue mechanics) |
| priority_reason | priority_reason | |
| priority_note | text | |
| priority_at | timestamptz | order among priority patients |
| checked_in_at, called_at, completed_at | timestamptz | |
| cancel_reason | cancel_reason | |
| cancel_note | text | |
| rescheduled_to_id, follow_up_of_id | uuid → appointments | |
| booked_by | uuid not null → hospital_members | |
| client_request_id | uuid not null | unique: makes booking retries safe |
| | | partial unique `(session_id, patient_id) where status in ('booked','checked_in','in_consultation','skipped')`; partial unique `(session_id) where status = 'in_consultation'`; index `(session_id, status)`; index `(patient_id)` |

**appointment_events** (`id bigint` identity)
`appointment_id`, `from_status`, `to_status`, `action` text (`book`, `check_in`, `call_next`, `done`, …), `reason` text, `actor_member_id` → hospital_members, `at` timestamptz. Index `(appointment_id, at)`.

**consultation_notes**
`appointment_id uuid primary key` → appointments, `body text not null`, `author_member_id`, `updated_at`.

**specialties** (reference list, no `hospital_id`)
`code text primary key` (`general_medicine`, `pediatrics`, `gynecology`, `orthopedics`, `cardiology`, `dermatology`, `ent`, `ophthalmology`, `dentistry`, `psychiatry`, `general_surgery`, `other`, …), `sort_order smallint`, `is_active boolean`. Readable by every signed-in user. Rows are added by migration only. The app translates each code; there are no labels in the table.

**audit_log** (`id bigint` identity)
`table_name`, `row_id uuid`, `action` (`insert`/`update`/`delete`), `changes jsonb` (changed columns, old → new), `actor_user_id`, `at`. Written by triggers on `patients`, `hospital_members`, `doctors`, `hospitals`, `schedule_blocks`. Index `(hospital_id, table_name, row_id)`.

## Who can read what (row rules)

Helpers in `private` (security definer, `search_path = ''`, `stable`, `execute` revoked from `anon`/`authenticated`/`public`):

- `private.my_hospital_ids()` → hospital ids where `user_id = auth.uid()`, the record is active, the role is **not** `display`, and the hospital is `active` or `suspended` (suspended hospitals stay readable, as plan 03 says; closed ones are hidden).
- `private.my_display_hospital_ids()` → hospitals where the caller is an active `display` member.
- `private.my_role(hospital_id)` → the caller's role there, or null.
- `private.require_role(hospital_id, roles member_role[])` → returns the caller's `hospital_members.id` or raises `42501` ("not allowed"). It also refuses when the hospital isn't `active` (`hospital_suspended`, `hospital_closed`), so suspended hospitals are read-only. Every RPC calls it first. `display` is never in an allowed role list except for `display_board`.

Read rules (`select`, `to authenticated`):

| Table | Who can read |
|---|---|
| hospitals | members of that hospital |
| hospital_members | members of that hospital; plus your own records in every hospital (for Choose hospital) |
| doctors, schedule_blocks, sessions, patients, appointments, appointment_events | members of that hospital |
| invites | owner, admin of that hospital |
| consultation_notes | doctors and staff of that hospital (not owner/admin unless they are also a doctor) |
| audit_log | owner, admin of that hospital |
| any table | never the `display` role: a display login reads only through `display_board` |

Grants: `authenticated` gets `select` on these tables and `execute` on the public RPCs; `anon` gets `execute` on `invite_preview` only; `service_role` gets everything. Default privileges in `public` are revoked so nothing new is exposed by accident.

## Server functions (RPC)

All `security definer`, `set search_path = ''`, in `public` with `execute` granted to `authenticated` only (except `invite_preview`). Each one: checks the caller with `private.require_role`, validates input, makes the change in one short transaction, writes `appointment_events` / `audit_log`, and returns the changed row. Errors use clear codes the app maps to messages (e.g. `session_full`, `duplicate_booking`, `last_owner`).

| Area | Function | Who | What it does |
|---|---|---|---|
| Onboarding | `create_hospital(name, city, phone, i_am_doctor, client_request_id)` | signed-in user (signed up in Register step 1) | Creates hospital, owner record, and doctor row if ticked; see Registration sequence |
| Invites | `invite_create(hospital, full_name, email, role)` | owner, admin | Creates invite (+ doctor row for doctors); returns code and link |
| | `invite_revoke(invite)`, `invite_renew(invite)` | owner, admin | Revoke; new code and 7 more days |
| | `invite_preview(link_token)` | anyone | Hospital name and role only, for the Join screen; needs the long link token, so codes can't be guessed anonymously |
| | `invite_accept(code)` | signed-in user whose email matches | Creates the staff record, links the doctor row, marks accepted |
| Staff | `member_set_role`, `member_deactivate`, `member_make_owner` | owner (owners), owner/admin (others) | Last-owner rule enforced. Refused with `doctor_has_bookings` (and the count) while the member's doctor row has future active bookings |
| | `member_update_self(hospital, full_name)`, `member_touch(hospital)` | the member | Edit own name in that hospital; record the last-used hospital (`last_seen_at`) |
| | `set_i_am_doctor(hospital, on)` | owner, admin (self) | Creates/deactivates own doctor row; turning off is refused with `doctor_has_bookings` while future bookings exist |
| Hospital | `hospital_update(hospital, fields…)` | owner, admin | Settings incl. booking window, late-arrival default; a booking-window change regenerates sessions |
| | `submit_verification(hospital, doc_path)` | owner, admin | Links the uploaded document; status `pending` |
| | `hospital_close(hospital, confirm_name)` | owner | Status `closed` after typing the hospital's name; all staff lose access; data kept |
| Doctors | `doctor_update(doctor, fields…)` | owner, admin, that doctor | Profile and late-arrival gap; deactivating is refused with `doctor_has_bookings` while future bookings exist |
| | `doctor_cancel_future(doctor, note)` | owner, admin | Cancels all future active bookings (`doctor_unavailable`) and returns the patients to contact; rescheduling one by one uses `reschedule_appointment`. Used before removing a doctor (user, 2026-10-31) |
| Schedule | `block_save(…)`, `block_archive(block)` | owner, admin, that doctor | Saves or archives a pattern; future sessions from it that have no bookings are regenerated or set to `cancelled` (never deleted) |
| | `session_change_day(session, start, end, limit)` | owner, admin, that doctor | Edit one date |
| | `session_cancel_day(session, note, move_to_session)` | owner, admin, that doctor | Cancel a date; reschedules or cancels its bookings |
| Patients | `patient_create(hospital, fields…, confirm_new)` | any member | Exact same `name_key` on that number → returns the existing patient. Otherwise, possible duplicates on that number (see Cross-script duplicate check) → returns them as `possible_duplicates` without creating; the app asks "Is this …?" and calls again with `confirm_new = true` for "No, add new". Else creates with a new Patient ID |
| | `patient_update(patient, fields…)` | any member | Edits; logged |
| | `patient_archive(patient, reason)`, `patient_unarchive(patient)` | archive: any member; unarchive: owner, admin | Refused while the patient has an active appointment; logged |
| Booking | `book_appointment(session, patient, visit_reason, client_request_id, follow_up_of, check_in_now)` | any member | Locks session, then patient; checks open, active bookings < limit, window, not archived, duplicate; takes `next_token` |
| | `reschedule_appointment(appointment, new_session, client_request_id)` | any member | Only from `booked` or `skipped`. Old → `rescheduled`, new booking linked |
| | `cancel_appointment(appointment, reason, note)` | any member | From booked/checked_in/skipped |
| Front desk | `check_in(appointment)`, `undo_check_in(appointment)` | any member | Sets `queue_key`, `is_late` |
| | `mark_priority(appointment, reason, note)` | any member | Sets `priority_at`; goes next |
| | `return_to_queue(appointment)` | any member | skipped → checked_in |
| Doctor's room | `session_start`, `session_pause`, `session_resume` | that doctor, staff (assist) | |
| | `call_next(session)` | that doctor, staff (assist) | Starts a `scheduled` session automatically; refused while `paused`; picks the next waiting patient by queue order; one in consultation at a time |
| | `mark_done(appointment)` | that doctor, staff | → completed |
| | `mark_not_here(appointment)` | that doctor, staff (assist) | → skipped |
| | `session_end(session, waiting_action, move_to_session)` | that doctor, staff (assist) | In consultation → `completed`; waiting → `not_seen`, or moved: old → `rescheduled`, new appointment in the target session already `checked_in` with `moved_from_id`, placed first; booked (never arrived) → `no_show` |
| Notes | `note_save(appointment, body)` | that doctor | Every edit is kept in `audit_log` (clinical notes are never silently overwritten) |
| Display | `display_board(hospital)` | `display` member (also staff) | Today's sessions: doctor name, status, now serving, next 3 tokens, waiting count. No patient names, IDs or records |

### Registration sequence (owner)

1. **Register step 1 (Owner account):** the app calls `supabase.auth.signUp(email, password, { data: { full_name } })`. With email confirmation off (v1) this returns a session, so the owner is signed in. `full_name` in user metadata is display data only.
2. **Register step 2 (Hospital details):** the app calls `create_hospital(name, city, phone, i_am_doctor)` as that user. One transaction: hospital, owner staff record (`user_id = auth.uid()`, name from step 1), and a doctor row if ticked. The owner is always `auth.uid()`, never an id sent by the app.
3. **Stopped after step 1:** the login exists with no staff record; signing in resumes at Hospital details (plan 03), which calls `create_hospital`.
4. **Email already has a login** (e.g. staff elsewhere): sign-up fails, the screen offers "Sign in instead", then Hospital details. Their other hospitals are untouched.
5. **Double submit / retry:** the app sends a `client_request_id`; `hospitals` has a unique `(created_by, client_request_id)`, so a repeated or simultaneous request returns the first hospital instead of making a second one.
6. **v1.5 email verification:** sign-up returns no session until the 6-digit code is verified; the code screen sits between steps 1 and 2. `create_hospital` is unchanged.

No single "create user + hospital" function: it would need the service key in an Edge Function and duplicate Supabase Auth.

Reads (lists, search, Today, session board, patient history) are plain `select`s through row rules, plus read helpers: `find_patients(hospital, phone_or_code)` (normalizes the Patient ID and phone input), `session_queue(session)` (the board in queue order with patients ahead), and `today_summary(hospital)` (every session of the day with its summary in one call, for Today).

## Queue mechanics

The queue is not a table. It is derived from the session's appointments, so it can never drift out of sync with them.

- **In the queue:** appointments with status `checked_in`. `booked` (not arrived), `in_consultation`, `completed`, `skipped` and the rest are shown in their own tabs, not in the order.
- **Order everywhere:** `priority_at is null`, `priority_at`, `queue_key`. Priority patients first in the order marked, then everyone else by `queue_key`.
- **Moved from an ended session** (`moved_from_id` set): checked in on arrival in the new session with `queue_key` = −1 000 000 + their original token, so they go ahead of everyone except priority patients, in their original order (user, 2026-10-31).
- **`check_in`** sets the place once, under a lock on the session row:
  - On time: `queue_key = token`.
  - Late (an appointment in the session with a higher token already has `called_at`): `is_late = true`. Take the waiting non-priority list in order; X = `coalesce(doctor.late_arrival_gap, hospital.late_arrival_gap)`. If more than X are waiting, `queue_key` = halfway between the Xth and (X+1)th keys (`numeric`, so keys never tie and nobody else's key changes); otherwise last key + 1. X = 0 means next.
- **`return_to_queue`** (skipped → checked_in) places the patient exactly like a late arrival (user, 2026-10-31).
- **`undo_check_in`** clears `queue_key`, `is_late` and `priority_at`.
- **`mark_priority`** sets `priority_at = now()`, with reason and note.
- **`call_next(session)`** locks the session row (`select … for update`), picks the first `checked_in` appointment in queue order, sets it `in_consultation` with `called_at`. The partial unique index allows only one `in_consultation` per session, so double taps can't call two patients. Nobody waiting → returns nothing and the screen says so.
- **Now serving** = token of the `in_consultation` appointment (none while paused or between patients).
- **`session_queue(session)`** (`security invoker`, `stable`, so row rules apply) returns the board in order: position, token, patient name, age, gender, Patient ID, flags (late, priority + reason), status, checked-in time, patients ahead. The same call returns the session summary: status, now serving, waiting / booked / done counts, next 3 tokens. Today and the Public display read the summary for each session of the day.
- **Live:** each change broadcasts `{ id, session_id, status, token }` (no names) on `h:<hospital>:session:<session>` and `h:<hospital>:today`; screens refetch `session_queue`, Today refetches `today_summary`, the Public display refetches `display_board`.
- **Walk-in:** `book_appointment(..., check_in_now = true)` books and checks in in one transaction.

Example (X = 2): tokens 1–6 booked; 1, 2, 4, 5, 6 check in; 1 and 2 are called. Token 3 arrives late → placed after the next two waiting (4, 5), ahead of 6. If 6 is then marked priority, the order is 6, 4, 5, 3.

## Concurrency rules

Several phones act on the same session at once, so every RPC follows these rules (user, 2026-10-31):

1. **Lock, then check.** Any check whose answer the change depends on runs after locking the rows involved (`select … for update`), never before.
2. **Lock order** (prevents deadlocks): hospital → session(s) → patient → appointment(s). When two sessions are involved (reschedule, moving waiting patients at session end, cancelling a day), lock them in ascending id order.
3. **Conditional status changes.** Every transition is `update … where id = $1 and status = <expected> returning *`. Zero rows → error `status_changed` with the current status; the app shows "Already updated" and refetches. Covers two people acting on one patient and phones showing stale data.
4. **What locks what:**
   - Session row: `book_appointment`, `reschedule_appointment`, `cancel_appointment`, `check_in`, `undo_check_in`, `mark_priority`, `return_to_queue`, `call_next`, `mark_done`, `mark_not_here`, `session_start/pause/resume/end`, `session_change_day`, `session_cancel_day`, and session regeneration (each affected session, re-checking for bookings under the lock).
   - Patient row: `book_appointment`, `reschedule_appointment`, `patient_update`, `patient_archive`, `patient_unarchive` (archive can't race a booking).
   - Hospital row: every function that changes a member's role or status, `member_make_owner`, `invite_accept`, `hospital_close` (the last-owner count can't race).
5. **Unique constraints as the final guard**, with the function catching the violation and returning the existing row instead of an error: booking `client_request_id`, `create_hospital` `client_request_id`, patient `(hospital, phone, name_key)`, membership `(hospital, user)`, session `(doctor, date, start_time)` (`on conflict do nothing` in generation), one `in_consultation` per session, one active booking per patient per session. Patient ID and invite code collisions retry with a new code.
6. **Short transactions.** No network calls inside a transaction; `statement_timeout` 5 s on RPCs and `lock_timeout` 2 s, so a stuck lock fails fast with `busy, try again`.
7. **Server time and the hospital's time zone** decide "today", "late", "ended" and the booking window; the phone's clock is never trusted.
8. **Live updates** are sent inside the same transaction, so a rolled-back change never broadcasts. Apps refetch on every message, on reconnect and when brought to the foreground, so a missed message can't leave a screen wrong for long.

## Languages and data consistency

The database is language-neutral; translation happens only in the app (user, 2026-10-31).

- **System values are codes, never words:** statuses, roles, gender, reasons, specialties, error codes, session periods. The app shows them in English, Hindi or Marathi. Changing language never changes data, and filters and reports work the same in every language. Generated TypeScript types include every enum value and specialty code; a test in the app fails if any of them lacks an `en`, `hi` or `mr` translation.
- **Numbers, dates and IDs are stored once, formatted on screen:** tokens as integers (`formatToken` shows `२९` or `29`); times as `timestamptz`, dates as `date`, shown in the hospital's time zone and the reader's language; phone numbers and Patient IDs stay Latin digits everywhere.
- **Input in any script is accepted:** RPCs convert Devanagari digits (`०`–`९`) to Latin before validating phones, PINs, ages and tokens, so a Hindi or Marathi keyboard works.
- **Typed text is stored exactly as entered, never machine-translated:** patient names, addresses, notes, hospital and doctor names. Normalized to Unicode NFC on save. Hospitals and doctors may add optional Hindi/Marathi display names (`name_local`); every screen falls back to the main name.
- **Duplicate checks** use `name_key` (NFC, zero-width joiners removed, spaces collapsed, lowercase), so the same Devanagari name typed on different keyboards matches. Spellings across scripts are matched by `name_phonetic` (next section).
- **Sorting** of names uses an ICU collation (`collate "und-x-icu"`), so Latin and Devanagari names order sensibly.

### Cross-script duplicate check (user, 2026-10-31)

Catches the same person typed in different scripts or spellings ("Ramesh Patil" / "रमेश पाटील", "Sunita" / "सुनीता") when adding a patient, without any outside service.

- **`private.translit_latin(text)`** (immutable): Devanagari → Latin from a fixed character table: consonants with their inherent `a`, vowel signs replace it, virama removes it, the word-final inherent `a` is dropped (रमेश → `ramesh`, पाटील → `patil`), anusvara → `n`, visarga → `h`, nukta ignored. Latin text passes through.
- **`private.phonetic_key(text)`** (immutable): NFC, zero-width joiners removed, `translit_latin`, lowercase, letters and spaces only, then smooths common spelling variants: long vowels to short (`aa`→`a`, `ee`/`ii`→`i`, `oo`/`uu`→`u`), `w`→`v`, aspirates (`bh`→`b`, `dh`→`d`, `th`→`t`, `kh`→`k`, `gh`→`g`, `ph`→`f`, `chh`→`ch`), `ksh`→`x` (Lakshmi / Laxmi), `z`→`j`, doubled letters to one, final `y`→`i`.
- **Match rule** (only against non-archived patients on the **same phone number**, so it stays fast and quiet): the keys are equal, or the `levenshtein` distance between them is ≤ 1 for keys up to 6 letters and ≤ 2 for longer ones; **and** gender is the same; **and** age (from DOB or recorded age) is within ±3 years when both are known.
- **Staff decide; nothing is merged automatically.** Only an exact `name_key` match is reused without asking. Matches come back as `possible_duplicates` (name, age, gender, Patient ID, last visit) and the app asks "Is this रमेश पाटील, 54 M?" with **Yes, use this patient** / **No, add new**.
- `patient_update` recomputes `name_phonetic`; renaming into a possible duplicate on the same number asks the same question.
- Known limit: completely different names for one person (nicknames, very different spellings) aren't caught; a merge tool is listed under Later.
- **Lengths** are measured in characters (`char_length`), so limits are fair to Devanagari text.
- **Languages a hospital uses** (`hospitals.languages`) are checked against the supported set (`en`, `hi`, `mr`); adding a language later means adding a code and the app's translations, with no data changes.

## Security, privacy and abuse protection (v1)

Added after a security review (user, 2026-10-31). Not legal advice; DPDP points to be checked by a lawyer before launch.

**Validation (database checks + the same rules in every RPC; the app's zod checks are only for the user's convenience)**
- Every `text` column has a length limit: names 1–120, visit reason ≤ 300, notes ≤ 4 000, allergies ≤ 1 000, address ≤ 300, others ≤ 200.
- Phone: stored as 10 digits starting 6–9; RPCs strip `+91`, a leading `0`, spaces and dashes first. PIN: 6 digits. Email: lowercase, basic format. DOB: not in the future; age 0–130. Times: `end > start`; dates inside the booking window, judged in the hospital's time zone.
- Names are Unicode-normalized (NFC) and trimmed before saving and before `name_key` is built, so the same Devanagari name always compares equal.
- Errors return a code (`invalid_phone`, `too_long:visit_reason`, …), never the submitted data.

**Access**
- Every `public` RPC starts with `private.require_role(...)` (or, for `create_hospital` and `invite_preview`, its documented exception). A pgTAP test lists every function in `public` from `pg_proc`, calls each as `anon` and as a signed-in user of another hospital, and expects a refusal, so a new function without a check fails the tests.
- `execute` on every `public` function is revoked from `public` and `anon`, then granted to `authenticated` (and `anon` only for `invite_preview`).
- No dynamic SQL in RPCs; if ever needed, only `format()` with `%I` / `%L`.
- Invites: anonymous preview needs the 32-byte link token; the 8-character code is accepted only from a signed-in user whose email matches; 10 wrong codes in an hour locks code entry for that user for an hour.
- Known v1 risk until email verification (v1.5): someone can register another person's email first. They still need that person's private code to join a hospital, and the real owner can take the account back by password reset.
- Removed staff can keep receiving live updates until their login token refreshes (≤ 1 hour). Accepted: payloads carry IDs, status and tokens only.

**Privacy**
- Data minimization stays: no names in live updates or on the Public display; staff see only their own hospitals.
- No patient data in `raise` messages, notices or logs.
- `audit_log` and `appointment_events` are kept at least one year (DPDP safeguard rules expect logs for breach detection for a year); nothing deletes them.
- Storage: buckets limited to `image/png`, `image/jpeg`, `image/webp`, `application/pdf` and 5 MB; files read through signed URLs valid for 1 hour.

**Abuse and overload**
- **Rate limits in Postgres** (`private.rate_limits` table + `private.hit(action, max, window)`, called at the start of write RPCs), per user: `book_appointment` 60/min, `patient_create` 30/min, `check_in` and queue actions 120/min, `invite_create` 50/day, `create_hospital` 3/day and at most 3 unverified hospitals per user, `invite_accept` code attempts 10/hour. Over the limit → `rate_limited`, logged.
- **Reads:** PostgREST max rows 200; lists use paging; `statement_timeout` 5 s and `lock_timeout` 2 s for `authenticated`.
- **Auth:** Supabase Auth rate limits stay on (sign-in, token refresh, verification, password reset); password minimum 8 with letters and digits.
- **Network:** SSL enforcement on; database network restrictions allow direct Postgres connections only from the user's own IP (for migrations); the app uses only the Data API. Large traffic floods are absorbed at Supabase's edge.

## Scheduled jobs (`pg_cron`)

Jobs run every hour and act on each hospital at its own local time (`hospitals.time_zone`), so nothing assumes IST.

- `generate-sessions`: just after local midnight, creates sessions for the last day of each hospital's booking window.
- `close-stale-sessions`: just before local midnight, sessions never ended that day → `ended`; in consultation → `completed`; waiting → `not_seen`; booked → `no_show` (reason `session not ended`).
- `rate-limit-cleanup`: hourly, removes expired counters from `private.rate_limits`. This internal bookkeeping (no patient or hospital data) is the one stated exception to "no hard deletes".
- Invite expiry needs no job (computed from `expires_at`).

## Live updates

- Triggers on `appointments` and `sessions` call `realtime.send(...)` (checked against current docs in step 6) with `{ id, session_id, status, token }`, on private topics:
  - `h:<hospital_id>:session:<session_id>` (session board, My queue)
  - `h:<hospital_id>:today` (Today, Public display, Bookings)
- Row rule on `realtime.messages` (`select`, `to authenticated`): the hospital id in `realtime.topic()` must be in `private.my_hospital_ids()`; a `display` member may join only `h:<hospital>:today`. No `insert` rule, so apps can't send fake updates.
- Project setting: Realtime "Allow public access" off.
- App side (next plan): `supabase.realtime.setAuth()`, channel with `{ private: true }`, refetch on message.

## Files (Storage)

| Bucket | Public | Path | Who |
|---|---|---|---|
| `hospital-logos` | no (signed URLs) | `<hospital_id>/logo.<ext>` | members read; owner/admin write |
| `verification-docs` | no | `<hospital_id>/<file>` | owner/admin read and write |

Policies check `(storage.foldername(name))[1]::uuid` against `private.my_hospital_ids()` and role; upload/replace gets `insert`, `select` and `update`. Max 5 MB; images and PDF only.

## Auth settings (`supabase/config.toml`, mirrored in the dashboard)

Email + password on; confirm email off (v1); anonymous sign-ins off; minimum password length 8; JWT expiry 3600 s; site URL and redirect URLs include `arogyasetumerchantapp://`. Password reset by 6-digit email code (Supabase's built-in reset email with `{{ .Token }}` in the template). Emails (password reset codes) go out through Supabase's built-in sender, which is rate-limited and meant for development; production needs a custom SMTP provider (a later plan).

## Steps

### 1. Set up the cloud dev project

Requires plan 04a (monorepo) done. Ask before installing anything.

- **The user** creates a free Supabase project `arogyasetu-dev` in region **Mumbai (ap-south-1)**, closest to Indian users, and keeps the database password in their password manager. Secrets are never pasted into the chat.
- **The user** installs the Supabase CLI (`brew install supabase/tap/supabase`) and `psql` (`brew install libpq`, used for tests), then runs `supabase login` and, at the repo root, `supabase init` and `supabase link --project-ref <ref>`.
- Set the auth settings above in `supabase/config.toml` and apply them to the project (`supabase config push`, checked against the dashboard).
- Add `apps/merchant/.env.example` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and a root `.env.example` with `SUPABASE_DB_URL` for tests (names only; real `.env` files stay git-ignored).
- Turn off Realtime "Allow public access" in the dashboard.

Done when `supabase migration list --linked` runs and shows no migrations.

### 2. Foundations migration

`supabase migration new foundations`: extensions (`pg_cron`, `fuzzystrmatch`), `private` schema, enums, `updated_at` and `audit_log` trigger functions, code generator `private.new_code()`, revoke default privileges in `public`. Done when `supabase db push` applies cleanly.

Each later step ends the same way: `supabase db push`, then its tests. While building, the dev project can be wiped and rebuilt with `supabase db reset --linked` (deletes all dev data; never on production).

### 3. Hospitals, staff, doctors, invites

Migration `tenancy`: the four tables, last-owner trigger, helpers (`my_hospital_ids`, `my_role`, `require_role`), row rules, grants, and the onboarding, invite, staff, hospital and doctor RPCs.

### 4. Schedules and sessions

Migration `scheduling`: `schedule_blocks`, `sessions`, session generator, schedule RPCs, `pg_cron` jobs.

### 5. Patients and appointments

Migration `appointments`: `patients`, `appointments`, `appointment_events`, `consultation_notes`, row rules, grants, and the patient, booking, front-desk, doctor's-room and notes RPCs, plus `find_patients` and `session_queue`.

### 6. Live updates

Re-check the Realtime docs for the current `realtime.send` signature. Migration `realtime`: broadcast triggers and the `realtime.messages` row rule.

### 7. Storage

Migration `storage`: buckets and policies.

### 8. Tests, seed and checks

- `supabase/seed.sql` (applied to dev only, with `supabase db push --include-seed`): one demo hospital (owner, admin, 2 doctors, 1 staff), weekly blocks, 20 patients with Hindi and Marathi names, today's bookings. Demo passwords documented in the seed file only.
- pgTAP tests in `supabase/tests/`, one per rule under Verification. `supabase test db` needs containers, so a small script `scripts/db-test.sh` runs each test file with `psql "$SUPABASE_DB_URL"` inside a transaction that is rolled back, so tests never leave data behind.
- Security and performance advisors (dashboard → Advisors, or `supabase db advisors --linked` where the installed CLI supports it) with no errors.
- Create `packages/db-types` (`@arogyasetu/db-types`) and generate into it: `supabase gen types typescript --linked > packages/db-types/src/database.types.ts`. Apps import types from `@arogyasetu/db-types`.

## Verification

1. `supabase db reset --linked` rebuilds the dev project from all migrations and the seed with no errors.
2. `scripts/db-test.sh` passes, covering at least:
   - A member of hospital A sees none of hospital B's rows in any table, file or live channel.
   - A deactivated member sees nothing on the next request.
   - Staff can't read invites or audit_log; owners/admins can't read consultation notes.
   - Direct `insert`/`update`/`delete` on any table from `authenticated` fails; no RPC removes a row (row counts only grow).
   - Closing a hospital removes every member's access; its rows are still there.
   - An archived patient doesn't appear in `find_patients` and can't be booked; archiving is refused while they have an active appointment.
   - Archiving a weekly block cancels its empty future sessions and leaves sessions with bookings alone.
   - Last owner can't be removed, demoted or deactivated.
   - Two parallel bookings into a session with 1 token left: one succeeds, one gets `session_full`; tokens never repeat.
   - Races (two database sessions in the test, one action held open while the other runs): two owners demoting each other → one succeeds, one gets `last_owner`; archive vs booking the same patient → never an archived patient with an active booking; weekly-block change vs booking → the booked session is kept; two `create_hospital` calls with one `client_request_id` → one hospital; two staff pressing Done / Check in on one patient → one succeeds, the other gets `status_changed`; reschedule A→B and B→A at once → no deadlock (both finish or one gets `busy, try again`).
   - Security: every `public` function refuses `anon` (except `invite_preview`) and users of another hospital; invalid phone, PIN, email, future DOB and over-long text are rejected with their codes; `invite_preview` with a code (not the link token) returns nothing; 11 wrong codes in an hour → locked; the 61st booking in a minute by one user → `rate_limited`; a 4th unverified hospital → refused; a read returns at most 200 rows.
   - Languages: a phone typed as `९८७६५४३२१०` is stored as `9876543210`; the same Devanagari name with and without a zero-width joiner is caught as a duplicate; a doctor with `specialty_code = 'other'` needs `specialty_other`, and any other code rejects it; `hospitals.languages` rejects an unsupported code; `preferred_language` defaults to the registering language.
   - Cross-script: `phonetic_key('रमेश पाटील') = phonetic_key('Ramesh Patil')`; on one phone number, adding "रमेश पाटील, M, 54" when "Ramesh Patil, M, 55" exists returns `possible_duplicates`; "सुनीता" vs "Sunita", "लक्ष्मी" vs "Laxmi", "श्रद्धा" vs "Shraddha", "दीपक" vs "Deepak" likewise (keys checked with a prototype while planning); "Mahesh, M, 12" vs "Ramesh, M, 54" is not flagged (age); same name on a different phone is not flagged; `confirm_new = true` creates the record; an archived patient is never suggested.
   - Display role: a `display` login gets nothing from any table, file or session channel; `display_board` returns tokens and status with no patient names; it can join only the `today` channel.
   - Suspended hospital: members can still read; every change is refused with `hospital_suspended`.
   - Session end: in consultation → `completed`, waiting → `not_seen`, booked → `no_show`; moved patients arrive `checked_in` in the target session, ahead of everyone but priority, in their original order; `close-stale-sessions` does the same at local midnight.
   - Doctor exit: deactivating a doctor, turning off "I'm also a doctor here", or changing a doctor's role is refused while future bookings exist; `doctor_cancel_future` cancels them and returns the patients.
   - `call_next` on a `scheduled` session starts it; on a `paused` session it's refused. Walk-in with `check_in_now` books and checks in atomically. Reschedule from `checked_in` is refused.
   - Every note edit appears in `audit_log`; `today_summary` returns every session of the day in one call.
   - Token limit counts active bookings: limit 2, book 2, cancel 1, book again → succeeds with token 3.
   - Same `client_request_id` twice returns one booking.
   - Same patient twice in one session → `duplicate_booking`.
   - Same name + phone → existing patient returned; Patient ID lookup works in any case, with or without the hyphen.
   - Queue order: tokens 1–5 checked in, priority on 4 → 4 called next; late token 2 after 3 is called with gap 2 → placed after the next 2 waiting.
   - The worked example under Queue mechanics produces 6, 4, 5, 3; a skipped patient returned to the queue is placed like a late arrival; `undo_check_in` removes the place.
   - Only one patient in consultation per session.
   - Session generation respects the booking window and skips dates that already have bookings.
   - `invite_accept` works for a new and an existing login; fails for a wrong email, revoked or expired code.
3. Advisors: no security or performance errors.
4. End to end in SQL as the seeded receptionist: book → check in → doctor calls next → done → follow-up booked; a second session listening on the channel receives each change.

## AGENTS.md updates

- Who owns what → Database: "All writes go through Postgres functions (RPC); the app only reads tables. New tables need explicit grants and row rules. Migrations live in `supabase/migrations` (versioned, made with `supabase migration new`)."
- Languages: "The database stores codes and typed text, never translations; the app translates codes. Numbers, dates and IDs are stored once and formatted on screen. Devanagari digits are converted to Latin on input."
- Security: "Every `public` RPC starts with `private.require_role` and a rate-limit check for writes; every text column has a length limit; inputs are normalized and validated in the database; errors return codes, never data; no patient data in logs or live updates."
- Concurrency: "Every RPC locks before it checks (order: hospital → session → patient → appointment), changes status only with `where status = <expected>`, and treats unique constraints as the final guard. Writes that can be retried carry a `client_request_id`."
- Roles: "`display` is a login for the waiting-room screen: it reads only `display_board` and the today channel, never tables. Suspended hospitals are read-only; closed ones are hidden."
- Queue: "The queue is derived from appointments (no queue table): priority by time marked, then `queue_key`; late arrivals and returned skipped patients go after the next X waiting."
- Rules: "No hard deletes from the app: every delete is a status change (deactivate, cancel, archive, close) with who and when; foreign keys are `on delete restrict`. Permanent erasure is a platform-admin job outside the app."
- Rules: "Never use `user_metadata` for authorization. `security definer` helpers live in `private` with `search_path = ''`."
- Commands (repo root): `supabase migration new <name>`, `supabase db push`, `supabase db reset --linked` (dev only), `scripts/db-test.sh`, `supabase gen types typescript --linked > packages/db-types/src/database.types.ts`.
- Rules: "Never paste database passwords, service keys or connection strings into chat. Never run `db reset` against production."

## Build notes

- **Password reset by code is blocked for now:** free projects on the built-in email sender can't change email templates, so the `{{ .Token }}` template is commented out in `config.toml`. Reset emails use Supabase's default text until the custom SMTP provider is added. `supabase/templates/recovery.html` is ready for that.

Changes from this plan, each needed to make it work:

- **Row rule helpers:** row rules run as the caller, so `authenticated` has `usage` on `private` and `execute` on the read-only helpers the rules use. `private` isn't exposed by the Data API, so the app still can't call them. `require_role`, `hit` and all write helpers stay revoked.
- **Note history:** note edits are in `audit_log` with the old text, but owners and admins read `audit_log` and must not read notes, so the `audit_log` row rule hides `consultation_notes` rows from them.
- **`invite_accept(code)`** takes the code or the link token (plan 03: the join link needs no typed code). It returns `{ ok, error }` instead of raising, because a raised error would roll back the wrong-code counter.
- **`sessions` gained `is_custom` and `auto_cancelled`:** a date changed by hand keeps its change, and a day cancelled on purpose isn't revived by a later block change.
- **Row hospital ids:** `appointment_events` and `consultation_notes` have `hospital_id`, as the "every table" rule requires. `appointments.client_request_id` is unique per hospital, so another hospital can't probe it.
- **`display_board(hospital)`:** the hospital is optional, because a display login can't read any table to learn its id.
- **`session_end`:** skipped patients count as waiting. Moved patients skip the token limit. The last-owner race loser gets `not_allowed` rather than `last_owner`, because their own ownership was just removed.
- **Late arrivals:** a token is late once a higher token was called (the rule above and plan 03's "already passed"). The worked example under Queue mechanics doesn't fit that rule: with only 1 and 2 called, token 3 isn't passed. Tests cover the rule, with 4 called first.

## Result

Built and verified on the cloud dev project `arogyasetu-dev` (Mumbai, Postgres 17), 2026-10-31. Six migrations, the seed, the config and generated types are applied. `scripts/db-test.sh` passes: 427 pgTAP checks and 16 race checks. `scripts/realtime-check.mjs` passes 16 of 16 with real clients. Advisors show no errors.

Not checked: `db reset --linked` (the first `db push` built the empty project from all migrations and the seed instead), file upload through the Storage API (row rules are tested in SQL), and the 200-row cap with more than 200 rows (`max_rows = 200` is applied). Left for later: password reset by code needs a custom SMTP provider, because free projects on the built-in sender can't change email templates.
