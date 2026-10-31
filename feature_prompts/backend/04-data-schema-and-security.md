# 04 · Data schema and security (Supabase)

Status: approved
Scope: backend (shared by all apps)

## Goal

Every flow in plan 03 has a database behind it: tables, the rules for who can read what, server functions for every change, live updates, file storage and tests. It runs on a local Supabase first and deploys to a cloud project unchanged. This plan builds the backend only; wiring screens to it is the next plan.

## Decisions

### Answers from the user (2026-10-31)

- **Supabase is the only backend.** Sign-in (Supabase Auth), data (Postgres), business rules (Postgres functions), live updates (Realtime), files (Storage), and Edge Functions only for jobs Postgres can't do. No other server, no Clerk.
- **Local first.** Supabase CLI + Docker on the Mac; migrations live at the repo root under `supabase/` (monorepo, plan 04a), shared by the merchant app now and the patient app later. The cloud project is created when testing on phones.
- **Invites are shared from the app** (WhatsApp/SMS share sheet) as a join link + 8-character code. No email service in v1. The invite table already holds everything an email needs, so email via an Edge Function + provider can be added later without schema changes.
- **Hospital access = active membership.** The database lets a person see any hospital where they have an active staff record; the app shows only the hospital chosen at sign-in. Removing someone takes effect on their next request.

### From the current Supabase docs (checked 2026-10-31)

- **New tables are not exposed to the app automatically** (hosted projects since 30 Oct 2026, CLI v2.106+ locally). Every table and function gets explicit `grant`s, separate from row rules. Source: Supabase changelog 45329.
- **Live updates use Realtime Broadcast from database triggers on private channels**, which Supabase recommends over Postgres Changes for scale and security. Channel access is checked by row rules on `realtime.messages`.
- **Authorization never reads `user_metadata`** (users can edit it). Names given at sign-up are display data only; roles live in our tables.
- **Views are created `with (security_invoker = true)`** or not at all; `security definer` functions live in a `private` schema that the app can't call directly, always check `auth.uid()`, and set `search_path = ''`.
- **Versioned migrations** (`supabase migration new`), not the declarative-schema engine, which is still marked experimental (pg-delta).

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
| `member_role` | `owner`, `admin`, `doctor`, `staff` |
| `member_status` | `active`, `deactivated` |
| `hospital_type` | `clinic`, `hospital`, `nursing_home` |
| `hospital_status` | `active`, `suspended` |
| `verification_status` | `unverified`, `pending`, `verified`, `rejected` |
| `invite_status` | `pending`, `accepted`, `revoked` (expiry is `expires_at < now()`) |
| `session_status` | `scheduled`, `live`, `paused`, `ended`, `cancelled` |
| `appointment_status` | `booked`, `checked_in`, `in_consultation`, `completed`, `cancelled`, `no_show`, `skipped`, `rescheduled` |
| `gender` | `male`, `female`, `other` |
| `cancel_reason` | `patient_request`, `doctor_unavailable`, `duplicate`, `other` |
| `priority_reason` | `emergency`, `elderly`, `other` |

### Tables

All tables: `id uuid primary key default gen_random_uuid()` unless noted, `created_at timestamptz not null default now()`, and `updated_at` (trigger-maintained) where rows change. Every table except `hospitals` has `hospital_id uuid not null references hospitals` and an index on it, so every row rule is a single indexed check.

**hospitals**

| Column | Type | Notes |
|---|---|---|
| name | text not null | 2–120 chars |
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
| created_by | uuid not null → auth.users | |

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
| full_name | text not null | |
| specialty, qualification, registration_no | text | filled in later |
| late_arrival_gap | smallint | null = hospital default |
| is_active | boolean not null default true | |

The owner/admin "I'm also a doctor here" switch creates or deactivates their `doctors` row.

**invites**

| Column | Type | Notes |
|---|---|---|
| code | text not null unique | 8 chars, same alphabet as Patient ID |
| full_name, email | text not null | email stored lowercase |
| role | member_role not null | not `owner` |
| doctor_id | uuid → doctors | created with the invite when role = doctor |
| status | invite_status not null default `pending` | |
| expires_at | timestamptz not null default now() + 7 days | |
| invited_by | uuid not null → hospital_members | |
| accepted_by | uuid → auth.users | |
| accepted_at | timestamptz | |
| | | partial unique `(hospital_id, email) where status = 'pending'` |

The join link is `arogyasetumerchantapp://invite/<code>` (and a web URL later); the code alone also works.

**schedule_blocks** (weekly pattern)

| Column | Type | Notes |
|---|---|---|
| doctor_id | uuid not null → doctors | |
| weekdays | smallint[] not null | ISO 1 (Mon)–7 (Sun), non-empty |
| start_time, end_time | time not null | `end_time > start_time` |
| name | text | null = auto from time (Morning / Afternoon / Evening) |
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
| token_limit | smallint | |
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
| name_key | text generated | `lower(regexp_replace(trim(full_name), '\s+', ' ', 'g'))` |
| phone | text not null | 10 digits; index `(hospital_id, phone)` |
| gender | gender not null | |
| dob | date | either `dob` or `age_years` required (check) |
| age_years | smallint | 0–130; with `age_recorded_on date` so age stays correct over time |
| address_line, city, pin | text not null | |
| guardian_name, guardian_relation | text | required when under 18 (checked in the function) |
| alt_phone, email, blood_group, allergies | text | optional |
| emergency_name, emergency_phone | text | optional |
| created_by | uuid not null → hospital_members | |
| | | unique `(hospital_id, phone, name_key)`: same name on the same number can't be added twice |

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

**audit_log** (`id bigint` identity)
`table_name`, `row_id uuid`, `action` (`insert`/`update`/`delete`), `changes jsonb` (changed columns, old → new), `actor_user_id`, `at`. Written by triggers on `patients`, `hospital_members`, `doctors`, `hospitals`, `schedule_blocks`. Index `(hospital_id, table_name, row_id)`.

## Who can read what (row rules)

Helpers in `private` (security definer, `search_path = ''`, `stable`, `execute` revoked from `anon`/`authenticated`/`public`):

- `private.my_hospital_ids()` → hospital ids where `user_id = auth.uid()` and the record is active and the hospital isn't suspended.
- `private.my_role(hospital_id)` → the caller's role there, or null.
- `private.require_role(hospital_id, roles member_role[])` → returns the caller's `hospital_members.id` or raises `42501` ("not allowed"). Every RPC calls it first.

Read rules (`select`, `to authenticated`):

| Table | Who can read |
|---|---|
| hospitals | members of that hospital |
| hospital_members | members of that hospital; plus your own records in every hospital (for Choose hospital) |
| doctors, schedule_blocks, sessions, patients, appointments, appointment_events | members of that hospital |
| invites | owner, admin of that hospital |
| consultation_notes | doctors and staff of that hospital (not owner/admin unless they are also a doctor) |
| audit_log | owner, admin of that hospital |

Grants: `authenticated` gets `select` on these tables and `execute` on the public RPCs; `anon` gets `execute` on `invite_preview` only; `service_role` gets everything. Default privileges in `public` are revoked so nothing new is exposed by accident.

## Server functions (RPC)

All `security definer`, `set search_path = ''`, in `public` with `execute` granted to `authenticated` only (except `invite_preview`). Each one: checks the caller with `private.require_role`, validates input, makes the change in one short transaction, writes `appointment_events` / `audit_log`, and returns the changed row. Errors use clear codes the app maps to messages (e.g. `session_full`, `duplicate_booking`, `last_owner`).

| Area | Function | Who | What it does |
|---|---|---|---|
| Onboarding | `create_hospital(name, city, phone, i_am_doctor)` | signed-in user | Creates hospital, owner record, and doctor row if ticked |
| Invites | `invite_create(hospital, full_name, email, role)` | owner, admin | Creates invite (+ doctor row for doctors); returns code and link |
| | `invite_revoke(invite)`, `invite_renew(invite)` | owner, admin | Revoke; new code and 7 more days |
| | `invite_preview(code)` | anyone | Hospital name and role only, for the Join screen; rate-limited by attempts per code |
| | `invite_accept(code)` | signed-in user whose email matches | Creates the staff record, links the doctor row, marks accepted |
| Staff | `member_set_role`, `member_deactivate`, `member_make_owner` | owner (owners), owner/admin (others) | Last-owner rule enforced |
| | `set_i_am_doctor(hospital, on)` | owner, admin (self) | Creates/deactivates own doctor row |
| Hospital | `hospital_update(hospital, fields…)` | owner, admin | Settings incl. booking window, late-arrival default |
| Doctors | `doctor_update(doctor, fields…)` | owner, admin, that doctor | Profile and late-arrival gap |
| Schedule | `block_save(…)`, `block_delete(block)` | owner, admin, that doctor | Saves pattern; regenerates future sessions that have no bookings |
| | `session_change_day(session, start, end, limit)` | owner, admin, that doctor | Edit one date |
| | `session_cancel_day(session, note, move_to_session)` | owner, admin, that doctor | Cancel a date; reschedules or cancels its bookings |
| Patients | `patient_create(hospital, fields…)` | any member | Creates with a new Patient ID; returns the existing patient if the same name is already on that number |
| | `patient_update(patient, fields…)` | any member | Edits; logged |
| Booking | `book_appointment(session, patient, visit_reason, client_request_id, follow_up_of)` | any member | Locks session, checks open/limit/window/duplicate, takes `next_token` |
| | `reschedule_appointment(appointment, new_session, client_request_id)` | any member | Old → `rescheduled`, new booking linked |
| | `cancel_appointment(appointment, reason, note)` | any member | From booked/checked_in/skipped |
| Front desk | `check_in(appointment)`, `undo_check_in(appointment)` | any member | Sets `queue_key`, `is_late` |
| | `mark_priority(appointment, reason, note)` | any member | Sets `priority_at`; goes next |
| | `return_to_queue(appointment)` | any member | skipped → checked_in |
| Doctor's room | `session_start`, `session_pause`, `session_resume` | that doctor, staff (assist) | |
| | `call_next(session)` | that doctor, staff (assist) | Picks the next waiting patient by queue order; one in consultation at a time |
| | `mark_done(appointment)` | that doctor, staff | → completed |
| | `mark_not_here(appointment)` | that doctor, staff (assist) | → skipped |
| | `session_end(session, waiting_action, move_to_session)` | that doctor, staff (assist) | Waiting → moved or not seen; booked → no_show |
| Notes | `note_save(appointment, body)` | that doctor | |

Reads (lists, search, Today, session board, patient history) are plain `select`s through row rules, plus two read helpers: `find_patients(hospital, phone_or_code)` (normalizes the Patient ID and phone input) and `session_queue(session)` (returns the board in queue order with patients ahead).

## Scheduled jobs (`pg_cron`)

- `generate-sessions` daily 00:10 IST: creates sessions for the last day of each hospital's booking window.
- `close-stale-sessions` daily 23:55 IST: sessions never ended that day → `ended`; `booked` → `no_show`; waiting → `no_show` (`reason = 'session not ended'`).
- `expire-invites` daily: nothing to change (expiry is computed), kept out.

## Live updates

- Triggers on `appointments` and `sessions` call `realtime.send(...)` (checked against current docs in step 6) with `{ id, session_id, status, token }`, on private topics:
  - `h:<hospital_id>:session:<session_id>` (session board, My queue)
  - `h:<hospital_id>:today` (Today, Public display, Bookings)
- Row rule on `realtime.messages` (`select`, `to authenticated`): the hospital id in `realtime.topic()` must be in `private.my_hospital_ids()`. No `insert` rule, so apps can't send fake updates.
- Project setting: Realtime "Allow public access" off.
- App side (next plan): `supabase.realtime.setAuth()`, channel with `{ private: true }`, refetch on message.

## Files (Storage)

| Bucket | Public | Path | Who |
|---|---|---|---|
| `hospital-logos` | no (signed URLs) | `<hospital_id>/logo.<ext>` | members read; owner/admin write |
| `verification-docs` | no | `<hospital_id>/<file>` | owner/admin read and write |

Policies check `(storage.foldername(name))[1]::uuid` against `private.my_hospital_ids()` and role; upload/replace gets `insert`, `select` and `update`. Max 5 MB; images and PDF only.

## Auth settings (`supabase/config.toml`, mirrored in the dashboard)

Email + password on; confirm email off (v1); anonymous sign-ins off; minimum password length 8; JWT expiry 3600 s; site URL and redirect URLs include `arogyasetumerchantapp://`. Password reset by 6-digit email code (Supabase's built-in reset email with `{{ .Token }}` in the template). Local emails land in Mailpit.

## Steps

### 1. Set up Supabase locally

Requires plan 04a (monorepo) done. Ask before installing anything. Install the Supabase CLI (Homebrew) and check Docker Desktop is running. At the repo root: `supabase init`, then set the auth settings above in `supabase/config.toml`. Add `apps/merchant/.env.example` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (names only); `.env` stays ignored. Done when `supabase start` runs and Studio opens.

### 2. Foundations migration

`supabase migration new foundations`: extensions (`pg_cron`), `private` schema, enums, `updated_at` and `audit_log` trigger functions, code generator `private.new_code()`, revoke default privileges in `public`. Done when `supabase db reset` applies cleanly.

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

- `supabase/seed.sql`: one demo hospital (owner, admin, 2 doctors, 1 staff), weekly blocks, 20 patients with Hindi and Marathi names, today's bookings. Demo passwords documented in the seed file only.
- pgTAP tests in `supabase/tests/` run by `supabase test db`: one per rule below under Verification.
- `supabase db advisors` (security + performance) with no errors.
- Create `packages/db-types` (`@arogyasetu/db-types`) and generate into it: `supabase gen types typescript --local > packages/db-types/src/database.types.ts`. Apps import types from `@arogyasetu/db-types`.

## Verification

1. `supabase db reset` applies all migrations and the seed with no errors.
2. `supabase test db` passes, covering at least:
   - A member of hospital A sees none of hospital B's rows in any table, file or live channel.
   - A deactivated member sees nothing on the next request.
   - Staff can't read invites or audit_log; owners/admins can't read consultation notes.
   - Direct `insert`/`update`/`delete` on any table from `authenticated` fails.
   - Last owner can't be removed, demoted or deactivated.
   - Two parallel bookings into a session with 1 token left: one succeeds, one gets `session_full`; tokens never repeat.
   - Same `client_request_id` twice returns one booking.
   - Same patient twice in one session → `duplicate_booking`.
   - Same name + phone → existing patient returned; Patient ID lookup works in any case, with or without the hyphen.
   - Queue order: tokens 1–5 checked in, priority on 4 → 4 called next; late token 2 after 3 is called with gap 2 → placed after the next 2 waiting.
   - Only one patient in consultation per session.
   - Session generation respects the booking window and skips dates that already have bookings.
   - `invite_accept` works for a new and an existing login; fails for a wrong email, revoked or expired code.
3. `supabase db advisors`: no security or performance errors.
4. End to end in SQL as the seeded receptionist: book → check in → doctor calls next → done → follow-up booked; a second session listening on the channel receives each change.

## AGENTS.md updates

- Who owns what → Database: "All writes go through Postgres functions (RPC); the app only reads tables. New tables need explicit grants and row rules. Migrations live in `supabase/migrations` (versioned, made with `supabase migration new`)."
- Rules: "Never use `user_metadata` for authorization. `security definer` helpers live in `private` with `search_path = ''`."
- Commands (repo root): `supabase start`, `supabase db reset`, `supabase test db`, `supabase db advisors`, `supabase gen types typescript --local > packages/db-types/src/database.types.ts`.
