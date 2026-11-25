# To do

Open items that need you, across all plans. When one is done, tell Claude the result; Claude closes the plan and removes the item here.

> **Since plan 29 there is no My Queue.** Where an older check says My Queue or the My queue tab, use Today (Mine chip) and Open Session Board on the doctor's own session: the board shows the doctor's view there. The Today | My queue switch and "No more sessions today" are gone.

## Plan 36 · Tab header, toolbar and search: screen check

Plan: [36-consistent-tab-headers-and-search.md](feature_prompts/frontend/merchant/36-consistent-tab-headers-and-search.md). Reload Metro (`r`), sign in as `owner@demo.arogyasetu.test` (password on line 2 of `supabase/seed.sql`), then switch tabs. Report what failed, or "all passed".

- [ ] Today ↔ Bookings: the title row, date strip and search box sit in exactly the same place, size and font; nothing jumps when switching.
- [ ] Today and Bookings: the first date chip starts 16pt from the left edge (Today's used to touch the edge).
- [ ] Patients and Staff: the search sits the same distance under the title as on Today and Bookings.
- [ ] Every search reads "Search …" and shows ✕ after typing (Today, Bookings, Patients, Staff, the Session Board's sticky search, New Booking's patient search).
- [ ] Patients: the magnifier turns into a spinner while a search runs.
- [ ] Repeat Today and Bookings in Hindi (Account → language).
- [ ] `meera@demo.arogyasetu.test`: Schedule's title row matches the others; tapping the title still jumps the strip back to today.

## Plan 07 · Sign In: manual tap-and-type check

Plan: [07-sign-in.md](feature_prompts/frontend/merchant/07-sign-in.md). Run on the simulator or a phone, signed out, with Metro running. Demo accounts and their password are on line 2 of `supabase/seed.sql`. Sign out between steps with the gear button (dev tools). In Expo Go, open a route with `xcrun simctl openurl booted "exp://127.0.0.1:8081/--/<route>"`. Report what failed, or "all passed".

**Errors**
- [ ] Sign In with both fields empty: a red message with an icon under each field.
- [ ] Type a few letters, then a valid email: the email error clears as you type.
- [ ] `staff@demo` (no domain): "email isn't valid".
- [ ] `staff@demo.arogyasetu.test` + wrong password: rose notice above Sign In, "Email or password is wrong."
- [ ] Airplane mode (simulator: turn off the Mac's Wi-Fi), sign in: the network message. Turn it back on.

**Remembered**
- [ ] `staff@…`, Remember ticked: spinner on the button, fields greyed while signing in, lands on Today.
- [ ] Kill and reopen the app: still on Today.

**Not remembered**
- [ ] Sign out, untick Remember, sign in as `staff@…`: lands on Today.
- [ ] Kill and reopen: lands on Sign In; `/dev` shows no memberships.

**Other roles**
- [ ] `meera@…` (doctor): Today, on the Mine chip.
- [ ] `display@…`: the display screen.

**Links**
- [ ] Forgot password?, Join with Invite Code and Contact us each open "coming soon"; Back returns to Sign In. (Register Hospital now opens registration, plan 08.)

**Also**
- [ ] Email's return key moves to Password; Password's return key signs in.
- [ ] The eye icon shows and hides the password.
- [ ] Switching language updates every string.
- [ ] Hindi and Marathi copy reads naturally (`signIn` in `apps/merchant/src/locales/hi.json` and `mr.json`).

## Plan 07b · Choose Hospital: manual check

Plan: [07b-choose-hospital.md](feature_prompts/frontend/merchant/07b-choose-hospital.md). `meera@` and `owner@` now belong to two hospitals (Sahyadri, Pune; Sunrise City Clinic, Mumbai). Report what failed, or "all passed".

- [ ] Sign in as `meera@`: Choose Hospital lists both with Doctor badges, Sahyadri selected. Tap Sunrise City Clinic, then Continue: Today on Mine, header shows Sunrise City Clinic.
- [ ] Kill and reopen: straight to Sunrise City Clinic. Sign out and sign in again: Choose Hospital again.
- [ ] Back and Use Another Account each sign out to Sign In.
- [ ] `staff@` (one hospital): no picker, straight to Today.
- [ ] Remember unticked, `meera@`, choose, kill and reopen: Sign In.
- [ ] `owner@`: Choose Hospital shows two Owner cards; Sahyadri → Today.
- [ ] Hindi and Marathi copy under `chooseHospital` in `apps/merchant/src/locales/hi.json` and `mr.json`.

## Plan 08 · Hospital registration: manual check

Plan: [08-hospital-registration.md](feature_prompts/frontend/merchant/08-hospital-registration.md). Start signed out, Metro running. Use a new email you control (or a throwaway one); the demo accounts are on line 2 of `supabase/seed.sql`. If the app points at the hosted Supabase project, check Authentication → Sign In / Providers → Email has **Confirm email** off, or sign-up will stop at "Confirm your email first".

**Owner (04a / 04a2)**
- [ ] Sign In → Register Hospital opens Register Hospital; back returns to Sign In.
- [ ] Empty submit: name, email and password errors. A 7-character or letters-only password shows the password rule.
- [ ] An email that already has an account: "An account with this email already exists…".
- [ ] "I already have an account" swaps to Email, Password, Forgot password? and Sign In as Owner; signing in as `owner@…` goes to the hospital step.
- [ ] A new owner lands on the hospital step with their name and email under Owner.
- [ ] EN▾ opens the language sheet; picking हिंदी or मराठी changes the screen.

**Hospital (04b)**
- [ ] Empty submit: name, city and phone errors. A 9-digit phone and a 5-digit PIN are refused.
- [ ] Kill the app after the owner step: reopening lands on the hospital step.
- [ ] Back signs you out to Sign In.
- [ ] Signed in with an existing account that has a hospital (e.g. `owner@…`): a **Registered Hospitals** section shows its hospitals as 02b-style cards (first selected), a grey ⓘ line says adding a new hospital isn't available in this version, there's no form, and **Continue** opens the selected hospital's Today.
- [ ] Fill it in (with address, state, PIN) and Register Hospital. "Invite team members now" off → summary without Team; on → Team step.

**Team (04c)**
- [ ] A bad email, the same email twice and your own email each show on the card.
- [ ] Add Team Member adds a card; × removes one.
- [ ] Invite Team with two people → summary lists them with Doctor/Staff/Admin badges and the "not sent yet" note.
- [ ] Skip for now goes to the summary.

**Summary (04d)**
- [ ] The Hospital ID looks like `PUN-CH-1234`; the copy button shows "Hospital ID copied".
- [ ] Go to Dashboard opens Today for the new hospital, as owner.
- [ ] Check the Hindi and Marathi copy under `register` in `apps/merchant/src/locales/hi.json` and `mr.json`.

## Plan 09 · Staff and invites: manual check

Plan: [09-staff-and-invites.md](feature_prompts/frontend/merchant/09-staff-and-invites.md). Metro running; demo password on line 2 of `supabase/seed.sql`. Sahyadri has one pending test invite, Dr. Arvind Joshi. Report what failed, or "all passed".

**Join check script** (from the repo root, like the live-updates check)
- [ ] `set -a; . ./.env; set +a; node scripts/join-check.mjs` ends with "Join check passed." Run it twice: the first run signs up `join-check@…` (05b path), the second signs in (05b2 path).

**Staff (signed in as `owner@`, Sahyadri)**
- [ ] Staff tab: 6 people with tiles and badges; doctors show their email like everyone else; search "ravi", "staff@" and "admin" each filter; every chip filters; Pending shows Dr. Arvind Joshi.
- [ ] + button → Add Staff: empty Send shows name and email errors; an existing staff email shows "already on your staff"; Doctor shows the notice, other roles hide it.
- [ ] Send a real invite (a throwaway email): no share sheet; the invite's screen opens with its code.
- [ ] On that invite: there is no Share or Resend; Copy shows "Invite copied" and pasting gives the hospital, Hospital ID and code; Invite code shows the code; New Code changes the code without opening anything; change role to Staff and Save; Revoke removes it from Pending.
- [ ] Open Priya Nair: change role to Admin and Save; back to Staff; Save stays disabled until something changes.
- [ ] Make owner on and Save: Priya gets the Owner badge. Turn it off, pick Staff, Save: back to Staff.
- [ ] Open your own record (Asha Kulkarni): read-only with "This is you…".
- [ ] Sign in as `admin@`: open the owner: read-only with "Only an owner can change another owner."; Make owner is hidden on others.
- [ ] Deactivate a test person: they leave Active.

**Join in the app (signed out)**
- [ ] Sign In → Join with Invite Code: wrong code shows the invite error; Hospital ID adds dashes as you type; the code upper-cases and adds the dash; in both, typing or deleting in the middle edits right there (cursor stays put), and backspace over a dash removes the letter before it.
- [ ] With a fresh invite for a new email: Verify → Accept and Join (05b) → set a password → lands in the hospital with that role's tabs.
- [ ] With an invite for an existing login from another hospital: Verify → 05b2 → Sign In and Join → lands in the new hospital.
- [ ] Hindi and Marathi copy under `staff`, `join` and `time` in `apps/merchant/src/locales/hi.json` and `mr.json`.

**Plan 09b: Access removed and Rejoin**
- [ ] Deactivate a throwaway staff login, sign in as it: Access removed names the hospital; Sign Out returns to Sign In.
- [ ] Invite the same email again, sign in as it: Rejoin Hospital shows the hospital, role, inviter and expiry; a wrong code shows the error under the field; the right code opens the role's home, and Staff shows them Active.
- [ ] Hindi and Marathi wording on both screens.

## Plan 10 · Doctors and schedules: manual check

Plan: [10-doctors-and-schedules.md](feature_prompts/frontend/merchant/10-doctors-and-schedules.md). Metro running; demo password on line 2 of `supabase/seed.sql`. Report what failed, or "all passed".

**As `owner@` (Staff)**
- [ ] Staff → Dr Meera Iyer: a "Doctor" section with Profile and schedule ("General Medicine · 2 weekly sessions"); it opens Doctor (20).
- [ ] Pencil → Edit Doctor: Email is greyed with a lock; Specialty opens the sheet with a dimmed page behind it; picking closes it; Other asks for a Specialty name. Change name, Pediatrics, chamber "104", Save: "Saved", and 20 shows the new name, "Pediatrics" and a Chamber 104 badge; Staff shows the new name too. Put them back.
- [ ] Late-arrival gap: Save is off until you change it; change and Save shows "Saved".
- [ ] Morning: change days and End time (the picker sheet has Start time / End time and Done), turn the token limit off and on; Save → the card on 20 updates.
- [ ] Afternoon ("Not set"): it starts Mon–Sat 14:00–17:00; Save → the card shows it. Open it again, Delete Session → "Session deleted", back to Not set. Set it up again: its dates come back (Schedule tab as Meera, or Change a Day).
- [ ] Change a Day: pick Tomorrow, Change on Evening → Change Time 18:00–20:00 → Apply 1 Change → "Changes applied"; 20 lists it under Changes to one day with New Time.
- [ ] Change a Day with bookings (book a patient into a session first once booking exists, or ask Claude to add a test booking): Cancel Session shows the booked patients with call buttons and Reschedule All / Cancel All; Apply moves or cancels them (check in Supabase).
- [ ] The calendar button opens a date picker limited to the booking window.

**As `meera@` (Schedule tab)**
- [ ] Schedule shows today's sessions with Upcoming / Live / Ended, Coming up and Weekly schedule; Change a Day and Edit Weekly open 22 and 20 for herself; Edit Doctor shows her own email.

**Languages**
- [ ] Hindi and Marathi on 20, 20b, 21, 22 and 29 (`doctor`, `block`, `changeDay`, `schedule` in `apps/merchant/src/locales/hi.json` and `mr.json`): wording reads naturally, nothing clips.

## Plan 11 · Tap a session to change it: manual check

Plan: [11-tap-to-change-session.md](feature_prompts/frontend/merchant/11-tap-to-change-session.md). Report what failed, or "all passed".

**As `meera@` (Schedule tab, 29)**
- [ ] Tap an Upcoming session: Change a Day opens on that date with that session's options open.
- [ ] Tap a Live, Ended or Cancelled session: nothing happens and it doesn't scale.
- [ ] Pick another date chip, tap one of its sessions: 22 opens on that date.
- [ ] Under Coming up, a New Time row opens 22 with that session open; a Cancelled row opens 22 on that date with nothing open.

**In Change a Day (22), as `owner@` or `meera@`**
- [ ] An open card has Close (X) at its bottom right; Close folds it.
- [ ] Tapping the header (part name) of an open card folds it too.
- [ ] Choose Change Time 18:00–21:00, Close: the folded card shows New Time and "Starts 1 hour late", and Apply reads "Apply 1 Change". Choosing No change undoes it.
- [ ] Tapping anywhere on a closed card opens it, the same as Change.
- [ ] While Apply is running, cards can't be opened or closed.

**As `owner@`, Doctor (20)**
- [ ] Under Changes to one day, tapping a row opens the staff Change a Day on that date (with the session open for New Time rows).

## Plan 12 · Restore and add a session for one date: manual check

Plan: [12-restore-and-add-day-sessions.md](feature_prompts/frontend/merchant/12-restore-and-add-day-sessions.md). Report what failed, or "all passed".

**In Change a Day (22), as `owner@` or `meera@`**
- [ ] Closed cards have no Change button; tapping a card opens it, Close folds it.
- [ ] A cancelled session not yet over opens to Keep Cancelled / Restore Session with the note; Restore Session shows the mint Restore badge and "Reopens for new bookings"; Apply → it shows Upcoming on 29 and takes bookings again.
- [ ] A cancelled session that is already over (today, after its end time) can't be tapped.
- [ ] A part with no session shows "Not scheduled · Tap to add a session on this date"; Add Session 14:00–17:00 with limit 30 shows the mint New badge and, closed, "Limit 30" and "Added for this date only"; Apply → it shows on that date only (not other dates, not the weekly card).
- [ ] Add Session at a time that overlaps another session that day → the card shows "These times overlap another session that day."
- [ ] Restore one session and add another, then Apply: "Apply 2 Changes", both done.

**As `meera@`, Schedule (29)**
- [ ] A cancelled session not yet over can be tapped and opens 22 with Keep Cancelled / Restore Session.

## Plan 13 · Past sessions, session screen, pencils: manual check

Plan: [13-past-sessions.md](feature_prompts/frontend/merchant/13-past-sessions.md). Report what failed, or "all passed".

**As `meera@`, Schedule (29)**
- [ ] It opens on Today; swiping the date strip right shows 7 earlier days (Yesterday, then weekday + date); a past day's sessions are read-only, with no pencils and no Not scheduled cards.
- [ ] No Coming up section and no Change a Day / Edit Weekly buttons.
- [ ] A session whose end time has passed but never started shows "Time passed" and "Not started · can't be changed now", with no pencil.
- [ ] Tapping a session card opens Session (30): card, Done / Waiting / Booked, "Queue coming soon"; Edit shows only while it can change and opens Change a Day on it.
- [ ] A card's pencil opens Change a Day straight on that session.
- [ ] A greyed "Not scheduled" card (card or pencil) opens Change a Day with Add Session already chosen.
- [ ] A weekly row (or its pencil) opens that part's editor (21).
- [ ] The avatar opens the Account placeholder (Coming soon, Sign Out).

**Change a Day (22)**
- [ ] Past days are in the strip and the calendar; their cards can't be opened.
- [ ] A live or paused session opens to No change / Change End Time / Change Token Limit; only End shows; an end before now shows "End must be later than now." Apply changes it.

**As `owner@`, Doctor (20)**
- [ ] No "Changes to one day"; each part card has a pencil at the top right opening 21.

## Plan 14 · Staff see a doctor's days: manual check

Plan: [14-staff-doctor-day-view.md](feature_prompts/frontend/merchant/14-staff-doctor-day-view.md). Report what failed, or "all passed".

**As `owner@`**
- [ ] Staff → Meera → Doctor: the button above Save reads Schedule and opens her days (doctor card, date strip with history, day cards).
- [ ] A session card opens Session; "Change this session" opens Change a Day; Back returns to the day view.
- [ ] A ⋮ item (e.g. Change time) opens Change a Day with that option chosen; Apply works for staff.
- [ ] A greyed Not scheduled card opens Change a Day with Add Session.

**As `meera@`**
- [ ] Schedule tab unchanged (title → Today, weekly rows); her own Doctor screen's Schedule button returns to the Schedule tab.

## Plan 15 · Patients: manual check

Plan: [15-patients.md](feature_prompts/frontend/merchant/15-patients.md). The demo hospital has the Patil family on 98220 44109 (Ramesh, Sunita, Aarav, Kamla) and Riya Patel. Report what failed, or "all passed".

**As `staff@`, Patients tab**
- [ ] Type `98220 44109`: five people, Ramesh "Last visit" 7 days ago, Sunita a month ago, the rest "No visits yet". ⓧ clears back to the A–Z list.
- [ ] Type a Patient ID from a row in lower case without the dash: that one patient. `ZZZZZZZZ`: "No patient with ID".
- [ ] Type `98000 00099`: No one on it; New Patient opens with the phone filled in.
- [ ] Book (rows and on Patient) opens Coming soon.

**Patient and edit**
- [ ] Open Ramesh: scroll to Others on this number (Sunita, Aarav, Kamla, Riya) and Add Someone on This Number; Book at the end.
- [ ] Copy shows "Copied"; Call opens the dialler (on a phone).
- [ ] Tap the card: Edit Patient. Change the city, Save: back on Patient with the new city and a "Saved" toast.
- [ ] Pick a date of birth: the age follows. Type an age: the date clears.
- [ ] Type a phone digit by digit: all digits stay; an 11th turns the field red with "Enter a 10-digit mobile number…". Paste `+91 98220 44109`: becomes 9822044109.

**New patient and the duplicate check (19d)**
- [ ] From 98220 44109, Add Someone: Riya Patil, Female, age 4, an address, guardian Sunita / Mother, Save. "Is this them?" shows Riya Patel; the button reads Save as New Patient and creates Riya Patil.
- [ ] Repeat with the exact name "Riya Patil": opens her record with "Already registered".
- [ ] Age 30: Guardian folds to "Only needed for patients under 18". Age 10 with no guardian: field errors under Guardian.
- [ ] Save with everything empty: a message under each required field.

**Also**
- [ ] As `meera@` (doctor): the Patients tab works the same.
- [ ] Hindi and Marathi patient strings read naturally (`patients` in `hi.json`, `mr.json`).

## Plan 16 · Booking: manual check

Plan: [16-booking.md](feature_prompts/frontend/merchant/16-booking.md). Dr Meera's fee is ₹500 and Dr Ravi's ₹400. Two test bookings exist on Mon 16 Nov (Ramesh token 1, Sunita token 2, Meera Morning). Report what failed, or "all passed".

**As `staff@`**
- [ ] Patients → Ramesh → Book: New Booking with Ramesh chosen. Pick Dr Meera, a date and a session ("Next token" shows), then Book: the slip with token, booking code and ₹500.
- [ ] Book the same patient into the same session again: "Already booked in this session." and Open booking.
- [ ] For a booking today: Check In Now changes the badge to Checked In and the button goes away.
- [ ] Reschedule: the Current booking card, pick another session: a new slip with a new token. The old slip says "Moved to …" with Open new booking.
- [ ] Cancel with a reason and Notify on: the share sheet opens, and the slip shows Cancelled.
- [ ] Notify Patient on a slip opens the share sheet with the slip text (in Hindi for a Hindi-speaking patient).
- [ ] Bookings tab: date chips, doctor chips with counts, Show all on a long session, phone search; a row opens the slip; + opens New Booking.
- [ ] New Booking: type a new phone number, tap New Patient, save: back on New Booking with that patient chosen.
- [ ] A full session (limit reached, Done counts) is greyed with "Next open: …".

**As `owner@`**
- [ ] Staff → Meera → Edit Doctor: Consultation fee at the end; set 450, save; New Booking and the slip show ₹450. Clear it: the fee cards disappear.

**As `meera@` (doctor)**
- [ ] Patients → Book works; there is no Bookings tab.

## Plan 17 · Search as you type and FlashList: manual check

Plan: [17-search-as-you-type.md](feature_prompts/frontend/merchant/17-search-as-you-type.md). Report what failed, or "all passed".

- [ ] Patients: type a name letter by letter; the list narrows after 2 letters (e.g. "pa"), with a short pause.
- [ ] Patients: scroll to the bottom of A–Z; the next 20 load (needs more than 20 patients).
- [ ] New Booking: type a name in the patient box; matching patients appear as radio cards.
- [ ] Bookings: type a name; only that patient's rows stay.
- [ ] Staff, Patients and Bookings scroll smoothly; pull to refresh works on each.

## Plan 18 · Today and Session Board: manual check

Plan: [18-today-and-session-board.md](feature_prompts/frontend/merchant/18-today-and-session-board.md). Dr Ravi Kumar's session today (Sun 15 Nov, IST) is live with 8 demo bookings: token 4 (priority) is with the doctor, 1, 2, 3 and 5 are waiting, 6–8 not arrived. Report what failed, or "all passed".

**As `staff@`, on Today**
- [ ] The card shows Live, Now serving token 4 with minutes counting up, and token 1 with Call Next.
- [ ] Call Next on the card: token 4 becomes Done and token 1 is now serving (one tap).
- [ ] Check In on a not-arrived row: it turns Checked In and Waiting goes up.
- [ ] Pause Session: "Doctor on break / Paused 0 min ago"; after a minute it reads 1 min. Resume Session.
- [ ] Checkout: "No one with the doctor / N waiting"; a "Visit done" toast.
- [ ] Search "ravi": the card stays; "xyz": "No doctor or chamber matched".
- [ ] Book (floating) opens New Booking; a slip opened from Today has Reschedule and Cancel that stay in Today.

**Session Board (card → Session Board)**
- [ ] Scroll down: the session card and Now serving scroll away; the search sticks under the header with a thin line, and rows pass under it.
- [ ] Scrolled down, tap the dock's Check In: the stuck search gets focus with no scrolling. Type 2+ letters: rows narrow, the keyboard stays, and the search stays stuck.
- [ ] Call Next in the dock shows "Token N · name" of the next patient, and calls them.
- [ ] Other sessions today opens and closes (chevron flips).
- [ ] Walk In: Walk In screen with the session locked and the next token; choose a patient, Book and Check In: the slip shows them checked in; the board lists them in call order.
- [ ] Walk In → type a new phone → New Patient → Save: back on Walk In with that patient chosen.
- [ ] End Session: the counts match the board; End Session returns to Today with the card under Ended and its final counts; its board is read-only (no dock).

**As `owner@` (Sahyadri)**
- [ ] Start, Pause, Call Next and End all work (no "not allowed").

**Live and languages**
- [ ] Two phones on Today: an action on one shows on the other within a couple of seconds.
- [ ] Hindi and Marathi: Today, the board, Walk In and End Session read naturally (`today`, `board`, `walkIn`, `endSession` in `hi.json` and `mr.json`).

## Plan 19 · The doctor's queue: manual check

Plan: [19-doctors-queue.md](feature_prompts/frontend/merchant/19-doctors-queue.md). Dr Ravi Kumar's demo session today is live (token 4 with the doctor). Report what failed, or "all passed".

**As `ravi@` (doctor), My queue tab**
- [ ] My Queue matches 08: part card with Live, Now serving with the note box, Done and Not Here, Next in line with badges only, and the dock.
- [ ] Tap Call Next with no note: the sheet (08e) with "No note for …"; Add a Note closes it and puts the cursor in the note box.
- [ ] Type a note, tap Call Next: the sheet (08d) shows "Note added"; Done and Call N: the next patient is now serving, and the note box is empty.
- [ ] Double-tap Call Next quickly: the sheet opens but doesn't confirm by itself.
- [ ] Done: the sheet "Finish N?" (no-note warning when the box is empty); confirm: "Visit done", the panel shows "No one with the doctor"; then Call Next calls straight away (no sheet).
- [ ] Not Here: the patient leaves Now serving and shows "Not here" in the list.
- [ ] Pause, then Resume; End Session opens 18 with Mark Not Seen only (no later session today); End: the board's card shows Ended; Today (Mine) shows the ended card.

**As `staff@`, Session Board**
- [ ] A not-here patient shows "… · Not here" and Return; Return puts them back in call order.
- [ ] Call Next while someone is with the doctor opens the sheet without the note warning.
- [ ] Checkout on Now serving (board and Today's card) opens "Finish N?" with no note section; confirming marks the visit done.

**Owner-doctor**
- [ ] As `owner@` (Sahyadri), turn on "I am also a doctor here" (and give that doctor a session today): Today opens on All with a Mine chip (plan 29); Mine shows the owner's session.

**Live**
- [ ] Doctor's phone and reception's phone: Call Next on one updates the other within a couple of seconds.

## Plan 20 · Appointment management: manual check

Plan: [20-appointment-management.md](feature_prompts/frontend/merchant/20-appointment-management.md). Use Dr Ravi Kumar's demo session today. Report what failed, or "all passed".

**As `staff@`**
- [ ] A row on the board, on Today's card, in Bookings and in a patient's visits opens Booking detail (10), with buttons matching its status.
- [ ] A checked-in patient → Mark Priority: pick Pregnancy or Infant → Prioritize: back on 10 with the Priority badge; the board lists them next with "· Pregnancy" in the row.
- [ ] Mark Priority with Other and no note: "Add a note for Other." under the box; add one and it saves.
- [ ] Checkout on Now serving (board) opens 17 with the fee and Due; Checkout: "Visit done", Now serving clears.
- [ ] Checkout with Book follow-up on: the strip opens 7 days ahead with "+N days"; pick a session; Checkout and Book Follow-up: "Visit done · follow-up booked"; the new booking appears that day.
- [ ] A finished visit's detail (10c) → Book Follow-up: New Booking with the patient and doctor locked, opening 7 days after the visit.
- [ ] Reschedule a booked patient: after picking a session, Reschedule opens "Move N to …?" with Moved and New rows; Reschedule opens the new slip.
- [ ] New Booking still ends on the slip (13), with Notify Patient and Check In Now.

**As `owner@`**
- [ ] 17 shows no Doctor's note section (notes are hidden from owners).

**As `ravi@` (doctor)**
- [ ] Write a note, Done (confirm sheet), then open that visit's detail as `staff@`: the Doctor's note shows on 10c.

## Plan 21 · Session Board for any session: manual check

Plan: [21-session-board-any-day.md](feature_prompts/frontend/merchant/21-session-board-any-day.md). Report what failed, or "all passed".

**As `ravi@` (doctor), Schedule tab**
- [ ] Tap today's session card: the live Session Board, still in the Schedule tab; Call Next and Checkout work there; Back returns to Schedule.
- [ ] Tap a later day's card: "Session" with Upcoming, the date, and Bookings (Booked); a booking opens Booking detail; Reschedule from there works and stays in Schedule.
- [ ] Go back a few days (29c) and tap a session: the history (Ended, Visits with outcomes and times); a visit opens Booking detail.
- [ ] The ⋮ menu and a Not scheduled card still open Change a Day (22).
- [ ] Board search: type "sunita" (Latin): सुनीता देशमुख stays in the list. Same on Bookings (28).
- [ ] Pause the session: the big button becomes Resume Session and the row below keeps its place (Pause greys to "Paused"); Resume: Call Next is back. Same on My Queue.

**As `ravi@`, My queue tab (now the doctor's board)**
- [ ] Type a name in the search (also a Latin name for a Devanagari patient): rows narrow; scroll down and the search sticks.
- [ ] A row opens Booking detail inside My queue; Check In on a booked row works.
- [ ] Walk In and End Session from the dock work and come back to My queue.
- [ ] Write a note, Done: the sheet shows "Note added"; confirm: the visit is done and the box clears.

**As `staff@`, Staff → a doctor → Schedule (20d)**
- [ ] The same three: today (live board with Walk In and End Session working), a later day, a past day.

## Plan 22 · One Booking screen and the row ⋮: manual check

Plan: [22-booking-slip-and-row-menu.md](feature_prompts/frontend/merchant/22-booking-slip-and-row-menu.md). Report what failed, or "all passed".

**As `staff@`**
- [ ] Book a patient for today: the Booking screen opens with Confirmed, Check In Now, then Reschedule and Cancel. Book one for a later day: Notify Patient instead.
- [ ] Scroll to the bottom of a booking in each status (checked in, with the doctor, done, cancelled, not here): the big button is the next step; Reschedule and Cancel stay in the same two slots, greyed where not allowed.
- [ ] The send icon in the phone row opens the share sheet with the slip (the cancellation for a cancelled booking).
- [ ] Session Board: ⋮ on a checked-in row lists Mark priority, Reschedule, Undo check-in, then Cancel booking in rose; each works. Undo check-in puts the row back to Check In with a "Check-in undone" toast.
- [ ] ⋮ on a booked row: Reschedule and Cancel booking only. A priority row has no Mark priority.
- [ ] Reschedule a checked-in patient: they leave today's queue; the new booking is Booked.
- [ ] The same ⋮ on Today's cards, and on My Queue as `ravi@`.
- [ ] Mark Priority: tap a reason; the others fade and it folds to one row with × and "Chosen"; × brings the list back. Other focuses the note, and Prioritize needs the note.
- [ ] Cancel Booking opens with no reason chosen and Cancel Booking greyed; choosing one folds the same way.
- [ ] New Booking: choosing a patient or a doctor folds with the same fade, and × reopens it.
- [ ] ⋮ on any live queue row: View booking is first and opens the booking. On a priority row, Undo priority replaces Mark priority: a "Priority removed" toast, and the row goes back to its token place.
- [ ] A priority booking's Booking screen: the main button reads Undo Priority and works.
- [ ] Schedule (29) and a doctor's days (20d): the session card's ⋮ starts with Session settings, which opens Change a Day with that session's card open.

## Plan 23 · One Checkout: manual check

Plan: [23-one-checkout.md](feature_prompts/frontend/merchant/23-one-checkout.md). Report what failed, or "all passed".

- [ ] As `ravi@` (doctor), My queue: type a note, then Call Next. The Checkout sheet shows the note and "Checkout · Call N"; confirm: the patient is done with the note saved, the next is with the doctor, toast "Token X done · Y called".
- [ ] As the doctor with an empty note: the sheet warns "No note for …"; Checkout still works.
- [ ] As the doctor: Now seeing's Checkout (was Done) opens the same sheet without the Next row.
- [ ] As `staff@`, Session Board: Call Next with someone with the doctor opens the sheet with the note read-only; turn on Book follow-up and pick a session: done, follow-up booked, next called.
- [ ] Checkout from Now serving, Today's card and Booking (10): the same sheet. Swipe it down: nothing changes.
- [ ] New Booking → New patient from Today, Bookings and a Session Board: the tab stays highlighted; Save returns to the booking with the patient chosen.

## Plan 24 · Fee per visit, short Today cards, flat Bookings, other days: manual check

Plan: [24-fees-today-bookings-days.md](feature_prompts/frontend/merchant/24-fees-today-bookings-days.md). Report what failed, or "all passed".

- [ ] Booking (10): Edit the fee, tap Free, Save: "Fee updated", ₹0. Checkout then shows ₹0. Reschedule it: the new booking keeps ₹0.
- [ ] New Booking: Edit the fee to ₹200, Book: the Booking shows ₹200. Change the doctor: the fee resets to the new doctor's.
- [ ] Checkout: Edit, pick ₹ from the chips or type, Checkout: the visit keeps the new fee. The doctor sees the fee without Edit.
- [ ] Today: tap a card: it opens in place (chevron turns up); tap another: both stay open; Call Next on a short card works.
- [ ] Today → tomorrow and a past day: "Sessions" with the date; a card shows ⌄ and opens in place (progress, the first two bookings, or visits for a past day); Session Board opens its board. Today's ended sessions work the same way.
- [ ] On another day (or on a board opened from Today), tap the Today tab: it shows today's sessions and the strip scrolls back to Today.
- [ ] An afternoon or evening session shows its part tag (sunset or moon) on Today and its Session Board.
- [ ] Token stubs fill their row card's height on the Session Board, My Queue, Today's open cards and a patient's visits (try a long name that wraps).
- [ ] The part tag (pill: icon + word on the part's colour) shows the same way on New Booking's session options, Walk In, Schedule's weekly rows, Change a Day, Cancel, Reschedule, a patient's visits and "Other sessions today".
- [ ] A patient's visits use the Bookings row layout (date and doctor left; status over the part tag right). A priority booking shows a rose ★ Priority on Bookings.
- [ ] Bookings: search "sun": a flat list, each row naming its doctor and session. A patient's visits show the doctor tile.
- [ ] Live Session Board and My Queue: "Done today · N" under Next in line opens to the finished visits (latest first, with times); a row opens its booking.
- [ ] Pick another day on Today, Bookings and Schedule, then press that tab: each shows today again.
- [ ] A booking with the doctor shows a peach NOW stub on Bookings and in a patient's visits, as on the Booking screen and the board.

## Plan 25 · Session controls: manual check

Plan: [25-session-controls.md](feature_prompts/frontend/merchant/25-session-controls.md). As `staff@` and `ravi@`. Report what failed, or "all passed".

- [ ] With a patient with the doctor: Today's short card and the board dock read Checkout ("Token 8 · then token 11"); Pause and End are greyed with "Pause and End: check out token 8 first". After Checkout, both work.
- [ ] Today: open a live card: Walk In · Check In · Pause · End, then "Open Session Board ›". Pause it: the card stays in the same place, the button turns into Resume in the same slot, and Call Next greys. Resume brings it back.
- [ ] Board and My Queue while paused: Resume in slot 3; Call Next greyed with "Paused · Resume to call next".
- [ ] Give a doctor two sessions today. With the first live, the second's Start is greyed with "Dr X's Morning session is still running" and "Open that session ›", which opens the running one. After End, Start works.
- [ ] Resume a session after its end time: "Past its end time · End when the last patient is seen" under the row; End works.
- [ ] Same checks in हिंदी and मराठी: the four tile labels fit.

## Plan 26 · Account and Hospital Settings: manual check

Plan: [26-account-and-settings.md](feature_prompts/frontend/merchant/26-account-and-settings.md). As `owner@`, `staff@` and `ravi@`. Report what failed, or "all passed".

- [ ] Owner: tap the profile card, change name and mobile, Save: "Profile saved", and Account shows them. A bad mobile shows the error.
- [ ] Change Password with a wrong current password: "Current password is wrong." With the right one: "Password changed"; sign out and back in with the new password.
- [ ] Switch to हिंदी on Account: the whole app changes; the headings drop uppercase. Tap Dark: "Dark theme comes in a later update." and it stays Light.
- [ ] Owner: turn "I am also a doctor here" on: My doctor profile appears and opens Staff → Doctor. Off again (no bookings): it disappears. With future bookings: the error shows.
- [ ] Hospital Settings: change the booking window to 21, Save: "Settings saved"; New Booking offers 21 days. Discard resets unsaved changes.
- [ ] Edit Hospital: add an HFR ID, Save: the summary shows it. Copy the Hospital ID and paste it somewhere.
- [ ] Request Closure: the button stays greyed until the name is typed exactly. After the request: "Closure requested", who asked and when; the hospital still works. Withdraw Request returns to the normal section.
- [ ] Staff (`staff@`) and doctor (`ravi@`): no "I am also a doctor here"; Hospital Details is read-only with the Hospital ID. The doctor's My doctor profile opens the Schedule tab.

## Plan 27 · Eyebrow headings and role badge icons: manual check

Plan: [27-eyebrow-headings.md](feature_prompts/frontend/merchant/27-eyebrow-headings.md). Report what failed, or "all passed".

- [ ] Today, Session Board, My Queue, Bookings, Booking, New Booking, Reschedule, Cancel, Mark Priority, Checkout, Patient, New/Edit Patient, Doctor, Change a Day, Schedule, Staff, Staff Member, Invite, Account, Hospital Settings: every section title is the icon + uppercase eyebrow; right-hand notes ("In order of call", "Chosen", "Required") stay on the same line.
- [ ] Sheets (Checkout, Reschedule confirm, Request closure, Specialty and Type pickers, Language, date and time pickers): the title is centred and larger, with its icon.
- [ ] हिंदी and मराठी: no title is uppercased or letter-spaced; long titles wrap without clipping.
- [ ] Role badges show their icon on Staff, Staff Member, the invite card and Account.

## Plan 28 · The app follows your language: manual check

Plan: [28-language-follows-you.md](feature_prompts/frontend/merchant/28-language-follows-you.md). Report what failed, or "all passed".

- [ ] Account → Language → हिंदी: the whole app changes at once. Sign out, set Sign In's switch to English, sign in again: the app opens in हिंदी.
- [ ] Sign in on a second phone (or after reinstalling): it opens in your saved language.
- [ ] Choose Hospital with two hospitals: each opens in the language saved for you there.
- [ ] Tab headers (Today, Bookings, Patients, Staff, Schedule) have no language pill. Join, Register and Choose Hospital show 文A EN ⌄, which opens the language sheet.
- [ ] In हिंदी and मराठी, a date picker shows month and day names in that language; times stay 24-hour.
- [ ] A staff login and the display login follow their saved language too.

## Plan 29 · One Today for every role: manual check

Plan: [29-one-today.md](feature_prompts/frontend/merchant/29-one-today.md). Checked already: `ravi@` lands on Today with Mine selected, his upcoming session with Start, the "under All" line, Book and the tabs Today · Schedule · Patients; `staff@` has no Mine chip. Report what failed, or "all passed".

**As `ravi@` (doctor)**
- [ ] Start his session: his card opens by itself (06e) with Call Next, the next two, the control row and Open Session Board.
- [ ] Open Session Board: the part card and Now seeing with the note, Checkout and Not Here (07i). Back returns to Today.
- [ ] Call Next with someone with him: the Checkout sheet opens with his note editable and "Checkout · Call N".
- [ ] All shows every doctor's sessions; another doctor's board shows Now serving (staff view).
- [ ] Pick another chip, switch tabs and tap Today: back on Mine and today's date.
- [ ] Schedule → his session today: the board in the doctor's view; a past or later day's session: the usual history or upcoming board.
- [ ] Book opens New Booking inside the Today tab.
- [ ] End the session: Today (Mine) shows the ended card, with no extra card.

**Others**
- [ ] `owner@` with an active doctor record: Today opens on All, with no Today | My queue switch; Mine shows their sessions; their own live session opens by itself.
- [ ] Two phones: doctor on Today (Mine), reception on Today (All). Check In, Call Next and Checkout update on both.
- [ ] हिंदी and मराठी: the Mine chip and the "under All" line read naturally.

## Fix · Every role edits the fee: manual check

Branch `fix-fee-edit-all-roles`. Report what failed, or "all passed".

- [ ] As `staff@`, `owner@`, `admin@` and `ravi@` (doctor): New Booking shows the fee card with Edit; change it (or tap Free), Book: the Booking screen shows the new fee.
- [ ] Same four: Checkout from Today or the board shows Edit on the fee; change it, Checkout: the done booking shows the new fee.
- [ ] Booking (10) for a booked or checked-in visit: Edit, Save works for each of them.

## Plan 30 · Check out without calling: manual check

Plan: [30-checkout-without-calling.md](feature_prompts/frontend/merchant/30-checkout-without-calling.md). Needs a live session with a patient with the doctor and someone waiting. Report what failed, or "all passed".

- [ ] Today's card → Checkout: the sheet matches 17b ("Then token N is called", the "Call token N next" switch on, "Checkout · Call N"). Confirm: token N is with the doctor.
- [ ] Again, switch it off: matches 17d (caption "Nobody is called…", button "Checkout"). Confirm: nobody is with the doctor and the waiting count is unchanged; Pause is now available and pauses the session.
- [ ] The same from the board's dock, as staff, owner, admin and the session's doctor (note editable for the doctor).
- [ ] With the switch off, a fee change and Book follow-up are saved.
- [ ] Open Checkout again: the switch is on.
- [ ] The Now serving / Now seeing card's own Checkout: no switch, checkout only.
- [ ] हिंदी and मराठी: the switch row and caption fit.


## Plan 31 · Cash payments, Bookings status chips, doctor days: manual check

Plan: [31-fees-filters-doctor-days.md](feature_prompts/frontend/merchant/31-fees-filters-doctor-days.md). Checked already: Bookings shows the status chips (All statuses, Done, Missed with counts). Report what failed, or "all passed".

**Payments (compare with 10, 10c, 10e, 10f, 10g)**
- [ ] A booked booking: the fee card shows Due, the amount, Edit and Record Payment. Record Payment opens the sheet; Record ₹N Cash: ✓ Paid with "Cash · time · your name", Edit gone, a toast.
- [ ] Undo payment: the sheet's Undo is greyed until a reason; Other needs a note; undo: back to Due, a toast.
- [ ] As `staff@`, a payment recorded by someone else shows no Undo link; as `owner@` it does.
- [ ] A cancelled booking with no fee: "No fee charged" with the reason and Add fee. Add ₹200: "Cancellation fee", Due, Record Payment works.
- [ ] A rescheduled booking: "Fee moved", no actions.
- [ ] Checkout with a fee: "Paid in cash" on inside the fee card; Checkout: the booking shows Paid. Again with it off: still Due. Already paid: no switch.
- [ ] Try to edit a paid fee from another phone: "This fee is paid. Undo the payment to change it."

**Bookings chips**
- [ ] Booked, Checked in, Done, Cancelled and Missed filter the list; counts follow the doctor chip and the search; a new date resets to All statuses.

**Doctor days**
- [ ] A doctor added today: Schedule (29), Staff → doctor (20d) and Change a Day (22) start at Today, no earlier days.

**Dark**
- [ ] Account → Appearance → tap Dark five times quickly: one toast.

## Plan 32 · Contact us: manual check and launch item

Plan: [32-contact-us.md](feature_prompts/frontend/merchant/32-contact-us.md). Checked already: `/contact` signed out and `/account/contact` signed in match 02f, and signed in the tip names the Hospital ID. Report what failed, or "all passed".

- [ ] **Before launch:** replace the placeholder email, phone and WhatsApp in `apps/merchant/src/lib/support.ts`, and the hours in `contact.hoursValue` (en, hi, mr).
- [ ] On a phone: Email opens the mail app, Call the dialer, WhatsApp the chat; where an app is missing, the value is copied with a toast.
- [ ] Contact us from Sign In, Join, Register and Choose Hospital; Back returns there.
- [ ] हिंदी and मराठी: the screen reads naturally and fits.


## Plan 34 · Audit fixes: your steps and manual checks

Plan: [34-codebase-audit-fixes.md](feature_prompts/backend/34-codebase-audit-fixes.md).

- [ ] `npm run lint` on the Mac (the resolver rules couldn't run in Claude's shell); `graphify update .`.
- [ ] Checkout with "Call token N next" on: the visit is done and the next token is called. Two phones on the same Checkout: only one succeeds.
- [ ] End Session with Move: only the doctor's other sessions today are offered; Change a Day still moves to a later day.
- [ ] Sign out on a shared phone with a note draft open; sign in again: the draft is gone.
- [ ] A patient with today's date of birth (after midnight IST) is accepted.

