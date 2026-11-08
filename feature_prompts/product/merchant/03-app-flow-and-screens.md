# 03 · App flow and screens

Status: approved
Scope: product (merchant app; drives backend plan 04)

## Goal

One agreed map of every flow in the merchant (hospital-side) app for v1, from hospital sign-up to a patient leaving the doctor's room, plus the list of screens to design. The data schema (plan 04) is written from this plan after it is approved. This plan writes no app code.

## Decisions

### Answers from the user (2026-10-31)

- Any staff member of a hospital can book. A patient app will book into the same queue later, so booking is a server function, not screen logic.
- Staff sign in with email and password (Supabase Auth). No SMS provider in v1.
- Email verification after sign-up moves to v1.5. Invited staff are already proven by the invite email. Risk accepted: an owner who mistypes their email can't reset their password until it's fixed by support.
- A new hospital can use the app at once. Verification happens later; a platform admin can verify or suspend.
- No fees or billing in v1. Checkout is the end of the visit, and billing plugs in there later.

### Design principle: minimum flow, configure later (user, 2026-10-31)

Every flow asks only for what the next step can't work without (exception: patient registration, see F5). Everything else has a sensible default and is set later in a profile or settings, prompted by the Today checklist where it matters. New screens and fields follow this rule.

### Defaults picked

- **Roles per hospital (v1):** `owner`, `admin`, `doctor`, `staff`, plus `display`: a login only for the waiting-room screen, which sees today's tokens and status and nothing else (user, 2026-10-31). Reception and nurse are one role, **Staff**, in v1 (user, 2026-10-31), with the permissions of both. Splitting it into `reception` and `nurse` later only narrows permissions (e.g. consultation notes); flows don't change. One role per person per hospital.
- **One login, several hospitals, nothing shared** (user, 2026-10-31). The same email and password can belong to several hospitals (e.g. a visiting doctor). Each hospital gives the person a separate staff record with its own ID, role, profile, schedule and data. Hospitals share nothing about the person except the login itself.
- **Signed into one hospital at a time.** After the password, a person with more than one hospital picks one. To work at another hospital they sign out and sign in again. There is no in-app switcher.
- **Platform admin** is our own team, works from the Supabase dashboard or a later web console, not this app.
- **Session** = one doctor, one date, one block (e.g. Morning 10:00–13:00) with an optional token limit (none by default; "Full" only applies when a limit is set). Weekly templates generate dated sessions.
- **Token** = number in a session, starting at 1, given by the server in one transaction so two phones never get the same number. Tokens are never reused, even after a cancel.
- **Queue order** (user, 2026-10-31): checked-in patients are called in token order.
  - **Late arrival** (their token was already passed): placed after the next **X** waiting patients. X is set per doctor; a doctor without their own value uses the hospital default (default 2; 0 means next). If fewer than X are waiting, they go last.
  - **Priority** (emergency, elderly, other): goes next, right after the patient now with the doctor. Several priority patients go in the order they were marked. The reason is required and logged.
  - **v1: no approval.** Marking priority (with a reason) puts the patient next at once (user, 2026-10-31).
  - **v1.5: doctor approval** (configurable): when "Priority needs doctor's approval" is on, marking priority sends a request instead. The doctor's My queue shows "Priority asked for #23 Ramesh Patil · Emergency" with **Approve** / **Decline**. Approved → goes next; declined → stays in normal order, and the staff member who asked sees the answer. Until answered the patient keeps their normal place, marked "Priority asked". A priority marked by the doctor needs no approval. A nurse running the queue in assist mode can answer for the doctor.
  - The setting is per doctor; a doctor without their own value uses the hospital default (default: approval on).
- **Walk-in** is the same booking flow with "today, current session" pre-picked and check-in done at once.
- **Duplicate rule:** one active appointment per patient per session.
- **Booking window:** today up to 14 days ahead (hospital setting). No booking into a session that has ended or is full.
- **Patients belong to a hospital.** The same person at two hospitals is two patient records (privacy by default).
- **Patient identity = phone number + name** (user, 2026-10-31). Within a hospital, one phone number can hold several patients (a family), but not two with the same name. Names are compared ignoring case and extra spaces.
- **Search never depends on spelling** (user, 2026-10-31). **One search pattern everywhere** (booking, session board, Patients tab): type a **phone number**, then **tap a name** from the people on that number. Names are selected, never typed. Or type a **Patient ID**. There is no typed-name or token-number search (user, 2026-10-31).
- **Patient ID** (user, 2026-10-31): every patient gets an 8-character letters-and-digits code, unique within the hospital, case-insensitive (`k7m2x9qa` = `K7M2X9QA`), shown in capitals as `K7M2-X9QA`. It replaces the MRN. Letters that look like digits (I, L, O, U) are never used, so it's easy to read out on the phone. A patient is found either by **phone + name** or by **Patient ID**.
- **Time zone:** each hospital stores its own (default Asia/Kolkata). All dates on screen are hospital-local.
- **Who closes a visit:** the doctor or reception can mark it done (user, 2026-10-31).
- **Live updates:** Supabase Realtime on the session's appointments. Every screen showing a queue updates without refresh.
- **Patient communication in v1:** a token slip shared from the phone's share sheet (WhatsApp, SMS). Automatic SMS/WhatsApp is later.
- **Audit:** every status change records who and when (needed for clinical trust and for the future HMS).

## Roles and what they can do

| Action | Owner | Admin | Doctor | Staff (reception / nurse) |
|---|---|---|---|---|
| Edit hospital profile, verification | ✅ | ✅ | – | – |
| Invite / remove staff, change roles | ✅ | ✅ | – | – |
| Edit any doctor's schedule | ✅ | ✅ | own only | – |
| Cancel a day's session (leave) | ✅ | ✅ | own only | – |
| Register patients, edit full profile | ✅ | ✅ | ✅ | ✅ |
| Book, reschedule, cancel | ✅ | ✅ | ✅ | ✅ |
| Check in, mark priority | ✅ | ✅ | ✅ | ✅ |
| Call next, not here | – | – | own queue | assist |
| Mark visit done | – | – | own queue | ✅ |
| Consultation notes | – | – | ✅ | read |
| Transfer ownership, close hospital (soft: data kept; see plan 04) | ✅ | – | – | – |

Only an owner can make another owner. **Minimum one owner** (user, 2026-10-31): a hospital can have several owners but never zero, so the last owner can't be removed, demoted or leave until another owner exists.

## Flows

### F1 · Hospital registration (owner)

1. **Welcome** → "Register your hospital" or "Sign in" or "I have an invite".
2. **Owner account:** owner's full name, email, password (min 8). Helper line: "You'll be the owner of this hospital's account. You can add staff and transfer ownership later." (user, 2026-10-31) Language picker in the header (EN / हिं / मरा) on every auth screen.
3. **Verify email: v1.5** (user, 2026-10-31). In v1, Supabase "Confirm email" is off and sign-up goes straight to step 4. In v1.5: 6-digit code, resend after 60 s, and a "Verify your email" banner for accounts made before it.
4. **Hospital details (minimum):** hospital name, city, phone; address, state and PIN are optional here (design 04b, plan 08). Each hospital gets a short Hospital ID (e.g. PUN-CH-4821) shown on the summary. Type, logo, time zone (default Asia/Kolkata), languages and the late-arrival default are set later in Hospital profile.
5. **Checkbox on the same screen: "I'm also a doctor here"** (user, 2026-10-31). Ticking it asks for nothing more (minimum details, user 2026-10-31): it just gives the owner a doctor profile on top of the owner role. Specialty, qualification and schedule are filled in later on their doctor profile, prompted by the Today checklist. Many clinics are run by a doctor-owner, and one person has one role, so this is how they become bookable. The same switch is in the Account screen and on a staff member's detail (for admins) to turn on later.
6. **Invite your team** (optional step 3, see F1a).
7. **You're ready:** checklist on Today screen until done — add a doctor, set a schedule, make the first booking.
- A banner "Verification pending" stays in Account screen → Hospital settings until a platform admin verifies. Unverified hospitals work fully; this is the hook for limits later (e.g. patient app listing only verified hospitals).

### F1a · Adding doctors and staff during registration (when not skipped)

**Register step 3 · Invite your team (doctors and staff in one list)**
1. One list for the whole team. If the owner ticked "I'm also a doctor here", they're first: "You · General Physician".
2. **+ Add person** opens the Add person screen with the minimum only (user, 2026-10-31): **full name, email, role** (Doctor · Staff · Admin). **Save** adds a row marked "Not sent yet".
3. Each row: edit or remove. Specialty, registration number, late-arrival gap and schedule are filled in later on the doctor's profile, by the doctor after joining or by an admin. The doctor can't be booked until a schedule exists; the Today checklist says so.
4. **Send invites & finish** emails everyone on the list (F2); **Skip** finishes without inviting. Rows now say "Invite sent". **v1 until plan 18 (plan 08):** "Invite Team" saves the invites as pending without emailing; the summary says they are not sent yet, and they are shared from Staff (plan 09).
5. Row errors are shown inline before sending: invalid email, email listed twice, already on this hospital's staff. Someone who works at another hospital can be invited normally.

**Ready (end of step 3)**
Summary: "3 doctors invited, 2 staff invited", then the Today checklist (complete doctor profiles and schedules, make the first booking). **Go to Today**.

**Until an invite is accepted**
- An admin can complete a doctor's profile and schedule before they join; from then they can be booked. They show "Not joined yet" in lists, and reception or a nurse runs their queue (assist mode) until they join.
- Invited staff can do nothing until they join. Pending invites are under Staff → Pending (resend, edit, revoke).
- Skipping loses nothing: the same Add person screen is reached from Staff → + Invite, and the checklist reminds.

### F2 · Staff invitation and joining

1. Admin: **Staff → Invite:** name, email, role. Doctor role adds specialty and registration number (optional).
2. Server function creates the invite with a join link and an 8-character code; the admin shares them from the app (WhatsApp/SMS share sheet; email invites later, plan 04). Expires in 7 days. Resend and revoke from **Staff → Pending**.
3. Invitee taps the link (opens app, or store page if not installed), which shows the hospital and role straight away. Or, on **Welcome → I have an invite**, they first create an account or sign in with the invited email, then type the code (for security the code only works when signed in; plan 04).
4. **Accept invite** screen shows hospital name, logo, role, who invited.
   - New to the app → set name + password → joined.
   - Already has an account (at this or another hospital) → sign in with the same password → joined. The new hospital gets its own staff record; nothing is copied from the other hospital.
   - Signed in as a different email → "This invite is for a@b.com" → sign out option.
5. Doctor lands on **My schedule** empty state ("Set your weekly sessions" or "Ask your admin").
- Removing staff deactivates the membership; history stays. Their next request shows "You no longer have access to <Hospital>".

### F3 · Sign in, session and app start

1. **Splash** (fonts load) → stored Supabase session?
   - No → Welcome.
   - Yes → load memberships.
     - None active (user, 2026-10-31: no generic screen, each case handled):
       - Registration not finished (account made, no hospital yet) → resumes at **Hospital details**.
       - Removed from every hospital → no screen of its own (user, 2026-10-31): Sign in shows "You don't have access to any hospital. Ask your hospital for an invite." with an **I have an invite code** link to Join. Someone signed in when access is removed is signed out to Welcome with the same message.
     - One → that hospital.
     - Several → **Choose hospital** (name, city, your role there). The choice holds until sign out.
   - **Direct sign-in from the app** (no link): email + password are checked first, then **Choose hospital** lists only that login's active hospitals (user, 2026-10-31). With just one, it's skipped.
   - **Sign-in from an invite link or code:** the hospital comes from the invite, so there is no picker.
2. Role decides the tab bar (see Navigation).
3. **Forgot password:** email → 6-digit code → new password → signed in.
4. **Sign out** in the Account screen. Clears the session and cached data (patient data must not stay on a shared reception phone).
5. Suspended hospital → read-only screen with contact info.

### F4 · Doctor schedule (prerequisite for booking)

1. **Doctor profile → Weekly schedule:** add a session block with the minimum: days (chips Mon–Sun), start, end. Name is automatic from the time (Morning / Afternoon / Evening, editable later); token limit defaults to no limit and can be set later.
2. Dated sessions are created from the template for the booking window.
3. **Change a single day:** open a date → edit times or limit, or **Cancel this session** (leave).
   - If bookings exist: "12 patients are booked" → list with phone numbers, **Reschedule all to…** (pick another session) or **Cancel all**. Each change is logged.
4. Template edits apply to future dates without bookings; dates that already have bookings keep their times and show a notice.

### F5 · Booking an appointment (any staff)

Entry points: **+ New booking** (FAB on Today and Bookings), **Book** on a patient profile, **Book follow-up** at checkout, **Walk-in** on a session.

1. **Patient:** one search box, phone keypad open by default.
   - 10 digits → everyone on that number as tappable cards ("Ramesh Patil, 54 M · last visit 12 Oct", "Sunita Patil, 49 F") and **+ Add someone else on this number**, always the last card (opens New patient with the number filled in). Age, gender and last visit let staff pick the right person without checking the spelling.
   - 8 letters/digits → that **Patient ID** directly (switch to the letter keyboard with one tap).
   - Results show name, age/gender, phone, Patient ID, last visit.
   - No match → **New patient** with the phone pre-filled. Full details on first registration (user, 2026-10-31; an exception to "minimum flow" because there is no patient app to complete them later):
     - Required: full name, phone, gender, date of birth **or** age in years (DOB unknown is common), address (line, city, PIN).
     - Required if under 18: guardian name and relation.
     - Optional: alternate phone, email, blood group, known allergies, emergency contact (name + phone).
     - One scrolling form in sections (Basic · Address · Guardian · Medical · Emergency); city and PIN prefill from the hospital's city.
   - Before saving, the new name is compared with everyone on that number. Same or similar name, in either script ("Rmesh Patil" vs "Ramesh Patil", "रमेश पाटील" vs "Ramesh Patil"; same gender, age within 3 years; plan 04) → **"Is this Ramesh Patil, 54 M?"** with **Yes, use this patient** or **No, add new**. An exact match (ignoring case and spaces) always uses the existing patient.
2. **Doctor:** list with specialty and today's status ("Morning · 18/30 · now #7"). Pre-picked if entered from a doctor or a single-doctor clinic (step is skipped).
3. **Day and session:** date chips for the window; session cards show time, booked/limit, next token number, state (Open / Full / Ended / Cancelled). Full or ended cards are disabled with a reason, and the next open session is suggested.
4. **Confirm:** summary + optional visit reason. **Book**.
5. **Booked** screen: large token number (`formatToken`, locale digits), doctor, date, session time, "Patients ahead: 12", Patient ID (also on the token slip, so the patient can quote it next time). Actions: **Share slip**, **Check in now** (if today), **Done**.
- Errors handled: session just filled by another phone ("Session is now full — next open: Evening"), duplicate booking (link to the existing one), network lost (retry; the server call is idempotent with a client request id).

### F6 · Managing appointments

- **Bookings tab:** date strip + filter by doctor and status. Rows grouped by session in token order.
- **Appointment detail:** patient, doctor, session, token, status timeline (booked → checked in → called → done, with time and staff name). Actions depend on status:
  - Booked: **Check in**, **Reschedule**, **Cancel** (reason: patient request / doctor unavailable / duplicate / other).
  - Checked in: **Mark priority**, **Undo check-in**, **Cancel**.
  - Skipped: **Return to queue**.
  - Done / Cancelled / No-show: read-only, **Book again**.
- **Reschedule** = pick a new session (F5 steps 2–4 with patient fixed). Old appointment becomes `rescheduled` and links to the new one; the patient gets a new token.

### Appointment lifecycle (one state machine for everyone)

```
booked ──check in──▶ checked_in ──call next──▶ in_consultation ──done──▶ completed
  │                     │  ▲                         │
  │cancel               │  └──── return to queue ────┤ not here / skip
  ▼                     ▼                            ▼
cancelled            cancelled                    skipped ──(session ends)──▶ no_show
  │
  └ reschedule ▶ rescheduled (links to the new appointment)
booked ──(session ends, never arrived)──▶ no_show
checked_in ──(session ends, came but not seen)──▶ not_seen
           └─(moved to next session)──▶ rescheduled → new appointment, already checked in, goes first
in_consultation ──(session ends)──▶ completed
```

- Only the server changes status (one function per transition), so the rules hold for the future patient app too.
- A doctor has at most one `in_consultation` patient per session.

### F7 · Check-in (reception / nurse)

1. **Today** → session card → **Session board**: tabs Waiting · Booked (not arrived) · Done.
2. On a booked row: **Check in** (button, or swipe right). Records arrival time.
3. Search at the top uses the same pattern: phone number → tap the name from the people on that number who are in this session, or Patient ID. The tapped row opens with **Check in** ready.
4. Walk-in from the board: patient → confirm → booked and checked in at once.
5. Late arrival (token already passed) is checked in and placed after the next X waiting patients (the doctor's setting, else the hospital default), with a "Late" chip showing their place.
- Future hook: nurse **Vitals** step between check-in and call (BP, weight, temp).

### F8 · Doctor consultation queue

1. **My queue** (doctor home) shows the current/next session. **Start session** (sets session `live`, all phones show "Now serving –").
2. Big **Call next** → first waiting patient by queue order becomes `in_consultation`; everyone sees "Now serving #12".
3. **Now seeing card:** name, age/gender, token, visit reason, past visits count, **Notes** (short free text in v1).
4. **Done** → completed → screen offers **Call next** immediately (one tap per patient in the common case).
5. **Not here** → skipped; reception can return them to the queue, where they are placed like a late arrival (after the next X waiting).
6. **Pause** (break, shows "Doctor on break" on all screens) / **Resume**.
7. **End session:** if patients still wait → "5 patients waiting: Move to next session / Mark not seen". Moved patients arrive already checked in and go first in the next session, in their original order; "not seen" is recorded as `not_seen` (they came), not `no_show`. Booked-but-never-arrived become `no_show`; a patient still with the doctor is marked done (user, 2026-10-31).
- Nurse can run the queue on behalf of the doctor (assistant mode) when the doctor isn't using a phone.
- Reception can also mark the patient now with the doctor as **Done** from the session board (F9). The doctor's screen updates live and offers **Call next**.

### F9 · Checkout (end of visit)

v1 has no billing, so checkout is light and fast:

1. The doctor taps **Done**, or reception marks the patient done from the session board when the doctor doesn't (user, 2026-10-31). The timeline records who did it.
2. Reception sees it in **Done** with **Follow-up?** chip. Tapping offers: **Book follow-up** (F5 with patient and doctor fixed, date suggested from the doctor's note, e.g. "+7 days") or **Close**.
- Future hooks at this exact step: bill and payment, prescription print, lab/pharmacy orders, discharge.

### F10 · The patient's experience (while staff-only)

- Gets a token slip on WhatsApp/SMS from the share sheet: hospital, doctor, date, session time, token, "please arrive by 10:00".
- In the waiting area, the **Public display** (v1, user 2026-10-31) on a TV or tablet signed in with the hospital's **Display** login (added by an owner/admin under Staff, role Display), which can see nothing but this: per doctor "Now serving #12 · Dr. Patil", the next 3 tokens, and "On break" / "Starts 10:00". Live, in the hospital's language. Tokens only, never patient names.
- Later (patient app): book themselves, live token tracking ("8 patients ahead, ~25 min"), push when 3 ahead, cancel/reschedule.

### F11 · Staff and hospital settings (owner, admin)

- Staff list (Active / Pending), member detail: change role, deactivate.
- Hospital profile, verification upload (registration certificate), booking window, default late-arrival gap (X; each doctor can override it in their profile), languages.
- Only an owner can add another owner or transfer ownership; a hospital always keeps one owner.

## Navigation

Expo Router groups:

```
src/app/
  _layout.tsx                 providers, splash, auth gate
  (auth)/welcome, sign-in, forgot-password, register, join   (verify-email in v1.5)
  invite/[token].tsx          deep link target (link token) → join
  (app)/_layout.tsx           hospital context + role
  (app)/(tabs)/today, bookings, queue, schedule, patients, staff   (3–4 shown per role)
  (app)/booking/new, confirm, booked   modal stack
  (app)/appointment/[id]/cancel, priority, follow-up
  (app)/session/[id]/end
  (app)/doctor/[id]/block, doctor/[id]/day/[date]
  (app)/staff/add, staff/[id]
  (app)/account
  (app)/patient/[id]           new | view | edit
  (app)/session/[id]          session board (also used by the Bookings tab)
  (app)/appointment/[id]
  (display)/[hospital]        public display (full screen, read-only)
  (app)/doctor/[id]           profile + weekly schedule
  (app)/settings/hospital     Hospital settings (incl. verification)
```

Tabs by role (no Settings tab; user 2026-10-31):

| Role | Tab 1 | Tab 2 | Tab 3 | Tab 4 |
|---|---|---|---|---|
| Staff (reception / nurse) | Today | Bookings | Patients | – |
| Doctor | My queue | Schedule | Patients | – |
| Owner, Admin | Today | Bookings | Staff | Patients |
| Display | (no tabs: Public display only) | | | |

**Account screen:** tapping your avatar in the header (every screen) opens it: name and role, My account (name, email, password), Language, "I'm also a doctor here", Public display, Hospital settings (owners/admins), Sign out. The hospital's name is shown next to the avatar.

Owner/Admin who is also a doctor gets **My queue** as a segment on Today.

Several hospitals per person: chosen at sign-in; to change, sign out (Account screen → Sign out). The current hospital's name is always shown in the header so staff know where they are.

## Screens to design (v1)

27 screens (user, 2026-10-31: consolidated from 41 by merging screens that share a layout; then every former sheet became its own screen, no separate sheet components). Each screen needs default, loading (skeleton), empty and error states, checked with long Hindi and Marathi text. ★ = core loop, design first.

**Auth & onboarding (5)**
1. **Welcome**: Register your hospital · Sign in · I have an invite · language switch.
2. **Sign in**: email, password → Choose hospital step (only for logins in several hospitals). Also shows the "no access to any hospital" message with an invite-code link.
3. **Forgot password**: email → code + new password (two steps, one screen).
4. **Register**: step 1 Owner account (owner's name, email, password) → step 2 Hospital details (name, city, phone, "I'm also a doctor here") → step 3 Invite your team, optional (one list; **+ Add person** opens screen 24; **Send invites & finish** or **Skip**). Finishing shows the Ready summary inline. Unfinished registrations resume at the step they left.
5. **Join**: from the link: shows hospital and role, then set password or sign in; from "I have an invite": sign in or create account with the invited email, then enter the code.

**Daily work (6, role-specific homes)**
6. ★ **Today · Staff home** (reception / nurse): session cards per doctor (live, now serving, waiting, booked), + New booking, quick check-in. Owners and admins get the same screen with an overview card on top (today's totals, setup checklist, verification banner); owner-doctors also get a My queue segment.
7. ★ **Session board**: Waiting · Booked · Done for one doctor's session, check-in, walk-in, mark done, search (phone → name, or Patient ID). The **Bookings** tab is this screen with a date and doctor picker on top. Used by staff, owners and admins; doctors use My queue instead. In a single-doctor clinic, Today opens straight to this board.
8. ★ **My queue · Doctor home**: Start, Call next, Now seeing card with notes, Done, Not here, Pause, End.
9. **Public display** (waiting area, TV or tablet): every doctor's now-serving token, next 3 tokens and status, live, large type, landscape. Tokens only, no names. Shown on a TV or tablet signed in with the hospital's Display login (role Display, added from Staff); that login opens straight into this screen and can read nothing else. Staff can also preview it from Account → Public display.
10. **Appointment detail**: status timeline and the actions for its status.
11. **Patients**: phone → pick name, or Patient ID; recent patients below. Same search component as booking.

**Booking (3)**
12. ★ **New booking**: one screen, top to bottom. Patient search (phone → tap a name, or Patient ID; + Add someone else on this number); once picked, the patient collapses to a chip ("Ramesh Patil · 54 M · change"). Below it: doctor chips (skipped for single-doctor clinics), date strip, session cards with capacity. Tapping a session opens Confirm booking. A new patient opens the Patient screen and returns filled in.
13. ★ **Confirm booking**: patient, doctor, date, session, next token, optional visit reason → **Book**.
14. ★ **Booked**: token hero, patients ahead, Patient ID, Share slip, Check in now, Done.

**Visit actions (4)**
15. **Cancel appointment**: reason (patient request / doctor unavailable / duplicate / other) → Cancel.
16. **Mark priority**: reason (emergency / elderly / other, note) → patient goes next. (v1.5 adds the doctor's approval.)
17. **Follow-up**: Book follow-up (date suggested, e.g. +7 days, opens New booking pre-filled) or Close.
18. **End session**: patients still waiting → Move to next session (they go first there) / Mark not seen; never-arrived bookings become no-show.

**Records & admin (9)**
19. ★ **Patient**: **New** (empty form in sections; phone pre-filled from search), **View** (all details, upcoming and past visits, Book, others on this number, + Add family member) and **Edit** (the same sections become fields; Save / Cancel; changes logged).
20. **Doctor profile**: details, late-arrival gap, weekly schedule (blocks listed; tap to edit, + Add opens screen 21); tapping a date opens screen 22.
21. **Session block**: days (Mon–Sun chips), start, end; optional name and token limit.
22. **Change one day**: one date for one doctor: edit times or limit, or cancel the session; lists patients already booked with Reschedule all / Cancel all.
23. **Staff**: Active / Pending; tap a person → screen 25; + Invite → screen 24.
24. **Add person**: full name, email, role (Doctor · Staff · Admin · Display) → Save / Send invite. Used by Register step 3 and Staff.
25. **Staff member**: role, make owner, resend or revoke invite, deactivate; owner rule enforced.
26. **Account** (avatar in the header): name and role, My account (name, email, password), Language, "I'm also a doctor here", Public display, Hospital settings (owners/admins), Sign out.
27. **Hospital settings** (owners and admins): details (name, city, phone, type, address, logo, time zone), booking window, late-arrival default, languages, verification (status + certificate upload). Room for departments, branches and billing later.

**System states (shared components)**
Offline banner, access removed, hospital suspended, update required, error with retry.

**Later**
Verify email (v1.5) · Priority approval on My queue (v1.5).

## Growing into a full HMS

The appointment is the anchor ("encounter") that later modules attach to, so v1 doesn't need to change when they arrive:

- Exact time slots: a session gains slot length; booking picks a slot instead of the next token.
- Patient app: same booking and status functions, plus patient accounts linked to hospital patient records by consent.
- Billing: invoice per appointment at checkout.
- EMR: vitals, diagnosis, prescriptions on the encounter.
- Lab, pharmacy, IPD/beds, departments, multi-branch hospitals, reports.

## Out of scope

Email verification (v1.5). Priority approval by the doctor (v1.5). Sharing anything between hospitals, in-app hospital switcher, data schema and RLS (plan 04), fees and billing, SMS/WhatsApp automation, exact time slots, patient app, vitals/prescriptions, platform-admin console, reports. Visual designs of the screens (separate step using the approved design system).

## Steps

### 1. Approve this flow

Review flows F1–F11, the appointment lifecycle, roles, navigation and the screen list. Change anything here before plan 04.

### 2. Write plan 04 · Data schema and security

From this plan: tables, enums, the appointment state machine as Postgres functions, token assignment, RLS per role, Realtime, invites via edge function. Uses the Supabase skills if installed.

### 3. Design the screens

Design the 27 v1 screens in the approved design system (Option I), starting with the ★ core loop: 6, 7, 8, 12, 13, 14, 19.

## Verification

- Walk each flow (F1–F11) on paper with one example: a 2-doctor clinic, receptionist books 3 patients, one cancels, one arrives late, doctor runs the session, one follow-up booked.
- Every action in the role table maps to a screen; every screen maps to at least one flow.

## AGENTS.md updates

On approval, add to "What the app does": roles (owner, admin, doctor, staff; staff = reception + nurse in v1), the appointment states, tokens are server-assigned and never reused, and staff sign in with email + password.
