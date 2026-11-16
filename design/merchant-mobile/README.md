# ArogyaSetu React Mobile App: Design

The complete, approved UI design for **ArogyaSetu Staff**, the hospital OPD queue app for reception, nurses, doctors and owners.

| | |
| --- | --- |
| **Theme** | Setu Light (warm clinical pastel) |
| **Platform** | Expo React Native (iOS, Android, web), plus a 1280px landscape waiting-room TV |
| **Status** | 70 screens (13, 30, 06b, 06c, 08, 08b, 08c and 08f retired): 39 approved 6 Nov 2026; 05b2 and 23b added and 23 updated 9 Nov 2026; 02c and 02d added 10 Nov 2026; 07b, 12d and 18b added 14 Nov 2026; 06b, 06c, 07c, 08b–08e, 10b, 10c, 12e added and 10 updated 15 Nov 2026; 15b and 16b added and 15, 16 updated 16 Nov 2026; 17b added, 08 and 17 updated, 08d and 08e retired 16 Nov 2026 (plan 23); 06d and 17c added, 06, 10, 12, 17, 17b and 28 updated 16 Nov 2026 (plan 24); 07h added, 06, 07, 07b, 07c, 08, 08b and 08f updated 16 Nov 2026 (plan 25: one session control row, Checkout primary); 26 and 27 redesigned, 26b, 26c, 26d, 27b, 27c, 27d, 27e added 16 Nov 2026 (plan 26); 61 screens moved to eyebrow section and sheet titles with role badge icons 16 Nov 2026 (plan 27); 02e added, language pill gets its icon on the 13 pre-sign-in screens and leaves the 22 tab screens, Account's Language caption reads "Saved for you at this hospital" 16 Nov 2026 (plan 28); 06e and 07i added, 06b, 06c, 08, 08b, 08c and 08f retired, and the doctor's tab bar on 17b, 17c, 18, 29, 29b, 29c and 29d reads Today 15 Nov 2026 (plan 29: one Today for every role, no My Queue tab); 17d added and 17b updated 15 Nov 2026 (plan 30: check out without calling the next patient); 10e, 10f and 10g added, 10, 10b, 10c, 17, 17b, 17d and 28 updated 15 Nov 2026 (plan 31: cash payments, Bookings status chips); 02f added 15 Nov 2026 (plan 32: Contact us) |
| **Languages** | English, हिंदी, मराठी |

---

## What's in this folder

```
ArogyaSetu React Mobile App - Design/
├── README.md                     ← you are here
├── 01 Screens/                   41 approved screens
│   ├── index.html                ← open this to see every screen in one overview
│   └── <screen>/code.html, screen.png   (splash folders also have motion.mp4)
├── 02 PNG/                       the same 41 screens as PNG images only
├── 03 Splash/                    the two splash screens and their animation
│   ├── 01a_splash_glow/          code.html (live animation), screen.png, motion.mp4
│   ├── 01b_splash_watermark/     code.html, screen.png, motion.mp4
│   └── splash_options_side_by_side.mp4 / .png
├── 04 Design Rules/
│   ├── DESIGN.md                 ← the full spec: colour, type, components, wording, motion, layout, accessibility
│   ├── design_rules_summary.md   the short version on one page
│   └── design_review_emil_apple.md   the emil-design-eng + apple-design review behind the final fixes
└── 05 Design System/             a local copy of the design system
    ├── README.md                 brand book
    ├── tokens.json / tokens.css  colours, type (English + Hindi + Marathi), spacing, radius, shadow
    ├── fonts/                    Plus Jakarta Sans (400–800, italic), Noto Sans Devanagari (static 400–800); all TTF, the same files the app bundles
    ├── components/               15 components, 2 type specimens (LanguageType, DevanagariType) and the cover: README.md (rules) + preview.html each, bundle.css
    ├── previews/                 a PNG of every component preview
    └── assets/                   logo (banyan mark, app icon) and reference screens notes
```

**Online versions:**
- Design system: [ArogyaSetu Setu Light](https://claude.ai/artifact/KySCvfFRUesmRVXkPT1gRK)
- Short design rules: the "Screen Generation" Claude project, `setu-light-design-rules.md`

**How to view:**
- **Screens:** open `01 Screens/index.html` in a browser and click any screen to open its live HTML. The HTML is a mockup for reference; build real React Native components from it.
- **Splash:** play `motion.mp4`, or open the splash `code.html` to see the live animation.

---

## Screens (41)

### Getting in
| # | Screen | Notes |
| --- | --- | --- |
| 01a | Splash: glow bloom | heartbeat logo, warm sunrise glow, pulse-line loader |
| 01b | Splash: breathing watermark | heartbeat logo, large soft banyan behind |
| 02 | Sign In | first screen after splash; English / हिंदी / मराठी switch |
| 02b | Choose Hospital | when an account belongs to more than one hospital |
| 02c | Access removed | every hospital deactivated this login and none has invited it back (10 Nov) |
| 02d | Rejoin Hospital | deactivated, and that hospital has invited them again: invite card, You, Invite code field, Rejoin, Sign Out (10 Nov) |
| 02e | Language sheet (plan 28): opened from the language pill before sign-in; centred LANGUAGE title, English, हिंदी, मराठी as radio rows | Join, Register, Choose Hospital |
| 02f | Contact Us (15 Nov, plan 32): Support (Email, Call, WhatsApp rows with ↗), Hours, the Hospital ID tip, the app version; auth frame before sign-in, inner header from Account | — / Account |
| 03a | Reset Password: verify email | 6-digit code |
| 03b | Reset Password: new password | password checklist |

### Registering a hospital and joining
| # | Screen | Notes |
| --- | --- | --- |
| 04a | Register Hospital: owner | step 1 of 3 |
| 04a2 | Register Hospital: existing owner | "I already have an account" |
| 04b | Register Hospital: hospital details | "I am also a doctor here" |
| 04c | Register Hospital: team | invite doctors and staff |
| 04d | Hospital Registered | success |
| 05a | Join with Invite Code | |
| 05b | Accept Invitation | new account: name, new password |
| 05b2 | Accept Invitation: existing account | 04a2 pattern: Password, Forgot password?, Sign In and Join (9 Nov) |

### Daily queue (staff, owner, doctor)
| # | Screen | Tab |
| --- | --- | --- |
| 06 | Today (16 Nov, plan 24): date strip; short session cards (doctor, times, status; NOW + waiting and done; the next step: Call Next, Start, Resume; chevron down) that expand in place (chevron up) into progress, the next two and Walk In / Check In / Pause / Session Board; several can be open | Today |
| 06d | Today on another day: title "Sessions" with the date; that day's sessions as short cards with "N booked of N" that open in place like today's (one open: progress, the first two bookings, Session Board) | Today |
| 06e | Today for a doctor (15 Nov, plan 29): the same Today with a **Mine** chip first (their sessions, with a count; doctors open on it, owner- and admin-doctors on All); their own live or paused session opens by itself with Call Next or Checkout, the next two, the control row and Open Session Board; "Other doctors' sessions are under All." under the cards; Book; tab bar Today · Schedule · Patients. With every session ended, only the ended cards (no extra card) | Today |
| 07 | Session Board: search reads "Name, phone or Patient ID" (14 Nov) | Today |
| 07b | Session Board scrolled: session card and Now serving scroll away; the search sticks under the header (hairline when stuck); the dock's Check In focuses it (14 Nov) | Today |
| 07d | Session Board, ended or past (history): Ended card with the date and final counts, every visit by token with its outcome and times, no dock (15 Nov) | Today / Schedule / Staff |
| 07e | Session Board, a later day: Upcoming card with the date, bookings by token (Booked), no dock (15 Nov) | Today / Schedule / Staff |
| 07h | Session Board with a patient with the doctor (16 Nov, plan 25): the dock's primary reads Checkout ("Token 14 · then token 17"); Pause and End greyed with "Pause and End: check out token 14 first" | Today / Schedule / Staff |
| 07i | Session Board seen by its doctor (15 Nov, plan 29; replaces My Queue 08): inner header, part card, Now seeing (past visits, visit reason, note, Checkout, Not Here), the board's search, rows and dock. Shown whenever the signed-in doctor opens their own session's board, from Today, Schedule or Staff | Today / Schedule / Staff |
| 07g | Session Board: a ⋮ on every row; View booking first, then only what that booking allows (Mark priority or Undo priority, Reschedule, Undo check-in, Cancel booking) (16 Nov) | Today / Schedule / Staff |
| 07c | Session Board: a Not here row ("61 F · Not here") with an outline Return button (15 Nov) | Today |
| 08 | **Retired 15 Nov (plan 29):** one Today for every role (06e, 07i). Was: My Queue, the Session Board seen by the doctor; now 07i | |
| 08f | **Retired 15 Nov (plan 29):** one Today for every role (06e, 07i). Was: My Queue scrolled; the board scrolls as 07b | |
| 08b | **Retired 15 Nov (plan 29):** one Today for every role (06e, 07i). Was: My Queue before Start; the doctor's upcoming card on 06e has Start | |
| 08c | **Retired 15 Nov (plan 29):** one Today for every role (06e, 07i). Was: My Queue with no sessions left; the ended cards say it, Schedule is a tab | |
| 08d | **Retired 16 Nov (plan 23):** finishing is the Checkout sheet (17b). Was: Call Next confirm sheet with a note | |
| 08e | **Retired 16 Nov (plan 23):** its no-note warning moved into 17b. Was: Call Next confirm sheet without a note | |
| 06b | **Retired 15 Nov (plan 29):** one Today for every role (06e, 07i). Was: Today \| My queue switch for an owner-doctor; they get the Mine chip | |
| 06c | **Retired 15 Nov (plan 29):** one Today for every role (06e, 07i). Was: the switch's My queue side | |
| 09 | Public Display (TV, 1280px) | Display login |
| 18 | End Session | Today / Schedule / Staff |
| 18b | End Session (interim, until 18): Notice, session counts, "When the session ends" (Done / Not seen / No-show rows), End Session + Keep Session Open after the content (14 Nov) | Today |

### Bookings
| # | Screen | Tab |
| --- | --- | --- |
| 12 | New Booking: patient and doctor chosen and locked (× clears); the others on the number show as figure tiles (first name, age; one tap to switch) under "Others on {phone}" ("No one else on {phone}" when alone), with a + Add tile; doctor cards show their next opening; fee from the doctor (14 Nov) | Today / Bookings |
| 12c | New Booking: choosing the patient by name, phone or Patient ID; Book disabled until chosen (14 Nov) | Today / Bookings |
| 12d | Walk In: New Booking from a session; the doctor and today's session are one locked Session card (next token, "checked in on Book"); Book and Check In after the content (14 Nov) | Today |
| 12e | Reschedule confirm sheet: "Move Ramesh to Tue, 10 Nov?" (15 Nov) | Bookings |
| 12b | Reschedule: Current booking card (patient, token, doctor, session), then doctor, date, session (13 Nov) | Bookings |
| 13 | **Retired 16 Nov (plan 22):** its slip layout became Booking (10) for every status. Was: Booked (token slip): token stub with the date and session beside it, booking code, Check In Now for today, Reschedule → 12b, Cancel → 15 (13 Nov) | |
| 10 | Booking (16 Nov, plan 22): the token slip layout for every status. "Token slip" with a status badge (Confirmed right after booking, then Checked In, With doctor, Done…); the ticket (big token, NOW when with the doctor, date, session, code, patients ahead, patient, doctor); phone row with Copy, Call and Notify (send); Status timeline; doctor's note once done; fee; the next-step button, then Reschedule and Cancel in fixed slots (greyed when not allowed) | Today / Bookings / Patients |
| 10b | Booking, checked in: 3 patients ahead, Mark Priority (Undo Priority when the booking already has priority), Reschedule (allowed) and Cancel (16 Nov) | Today / Bookings / Patients |
| 10c | Booking, done: doctor's note, Book Follow-up; Reschedule and Cancel greyed (16 Nov) | Today / Bookings / Patients |
| 10e | Booking, cancelled (15 Nov, plan 31): Cancelled badge, Booked → Cancelled timeline, fee card "No fee charged" with Add fee, Book Again | Today / Bookings / Patients |
| 10f | Record payment sheet (15 Nov, plan 31): token, name, amount; Paid by Cash; Record ₹500 Cash / Not Now | Today / Bookings / Patients |
| 10g | Undo payment (15 Nov, plan 31): Due again preview, reason rows, Undo Payment greyed until a reason / Keep Payment | Today / Bookings / Patients |
| 10d | Booking, just booked: Confirmed badge, Check In Now (today) or Notify Patient (later day) (16 Nov) | Today / Bookings / Patients |
| 15 | Cancel Booking: compact one-line reasons (no captions), nothing chosen, Cancel Booking greyed until a reason is chosen (16 Nov, plan 22) | |
| 15b | Cancel Booking, reason chosen: the list folds to the chosen row with × and "Chosen" (16 Nov) | |
| 16 | Mark Priority: compact one-line reasons (no captions), nothing chosen, Prioritize greyed until a reason is chosen; the note's placeholder carries the hint (16 Nov, plan 22) | |
| 16b | Mark Priority, reason chosen: the list folds to the chosen row with × and "Chosen" (16 Nov) | |
| 17 | Checkout sheet (16 Nov, plan 23): over the queue; staff view with the note read-only, fee Due, Book follow-up on with date and session; Checkout and Book Follow-up / Not yet | Today / Bookings / Patients |
| 17b | Checkout sheet from Call Next, as the doctor (16 Nov; 15 Nov plan 30): editable note, fee, follow-up off, "Call token 4 next" switch row (on each time); Checkout · Call 4 / Not yet | Today |
| 17d | Checkout sheet, call switched off (15 Nov, plan 30): "Nobody is called. Pause from the controls after.", the switch off, Checkout / Not yet; nobody is called, so Pause works after | Today |
| 17c | Checkout sheet, fee being edited (16 Nov, plan 24): ₹ field, Free and the doctor's fee as chips, Reset to the doctor's fee | Today |
| 28 | Bookings (16 Nov, plan 24): one flat list by session time; every row names its doctor and session (`Dr. Rajesh Varma · Morning 09:00`); date strip, search and doctor chips as before; status chips under the doctor chips (15 Nov, plan 31) | Bookings |

### Patients
| # | Screen | Tab |
| --- | --- | --- |
| 11 | Patients: everyone, "A–Z"; typing a name, phone or Patient ID shows "Matching “…”" and the header count reads "6 of 26" (14 Nov) | Patients |
| 11b | Patients: search results on a number ("On {phone}", header "N of total"), last visit per row, Add Someone on This Number (14 Nov) | Patients |
| 11c | Patients: no one on the number, New Patient with the phone filled in (13 Nov) | Patients |
| 19 | Patient (view): card with phone and details → 19c (chevron), Visits, "Others on {phone}" with figure tiles and + Add (as on 12; a tile opens that patient), floating Book (14 Nov) | Patients |
| 19b | New Patient (no allergies; blood group A+ … O−, Not known last; 13 Nov) | Patients |
| 19c | Edit Patient | Patients |
| 19d | New Patient: possible duplicate after Save, Is this them? card, Save as New Patient (13 Nov) | Patients |

### Schedules, staff, settings
| # | Screen | Tab |
| --- | --- | --- |
| 20 | Doctor: profile, late arrivals, Morning / Afternoon / Evening (→ 21), Schedule (→ 20d) | Staff (from 25c); Account → My doctor profile |
| 20d | Doctor's days (staff): doctor card + the same day view as 29 (no weekly rows) | Staff (from 20) |
| 20b | Edit Doctor (name, read-only email, specialty, qualification, reg. no., chamber, consultation fee; 13 Nov) | Staff / Schedule |
| 20c | Specialty sheet | Staff / Schedule |
| 21 | {Part} Session: days, times, token limit, Delete Session | Staff / Schedule |
| 22 | Change a Day: tap a session to change it, move or cancel booked patients | Staff / Schedule |
| 22b | Change a Day: restore a cancelled session (Keep Cancelled / Restore Session) | Staff / Schedule |
| 22c | Change a Day: add a session for a part with none on that date | Staff / Schedule |
| 29 | Schedule (doctor): 7 days back to the booking window; session card → 30, ⋮ menu → 22 on an option; Not scheduled → 22 Add; weekly row → 21 | Schedule |
| 29b | Schedule: a missed session (Time passed), Live and Upcoming | Schedule |
| 29c | Schedule: a past day, read-only | Schedule |
| 29d | Schedule: a session's ⋮ menu open (Session settings first: opens Change a Day on this session, 16 Nov) | Schedule |
| 30 | **Retired 15 Nov (plan 21):** every session card opens the Session Board (07, 07d, 07e). Was: Session (interim): session card, Change this session → 22, queue coming soon | Schedule (from 29) |
| 23 | Staff | Staff (9 Nov: every row uses its role tile, doctors included) |
| 23b | Staff: Pending tab | Staff (9 Nov) |
| 24 | Add Staff | Staff |
| 25 | Staff Member: active | Staff |
| 25b | Staff Member: pending invite | Staff |
| 25c | Staff Member: doctor (Profile and schedule row) | Staff |
| 26 | Account for owners and admins (16 Nov, plan 26; opens above the tabs, so no tab bar on 26–27e). Sections in one order for every role: My profile (card with email, mobile and role badges; the whole card opens Edit Profile, 26b), App preferences (Language and Appearance for this phone, the same segmented control; Appearance is Light \| Dark, Dark arrives with the dark theme), Clinical role (I am also a doctor here, My doctor profile), Hospital (Hospital Settings), Security and login (Change Password → 26c); Sign Out. Staff and doctors: 26d | avatar |
| 26d | Account for staff and doctors, same order: My profile, App preferences, Clinical role (doctors: My doctor profile), Hospital (Hospital Details → 27e, read-only), Security and login | avatar |
| 26b | Edit Profile: name; email locked ("Email changes come in a later update."); mobile number | Account |
| 26c | Change Password: current, new ("At least 8 characters, with 1 number."), confirm | Account |
| 27 | Hospital Settings (16 Nov, plan 26, owners and admins): Hospital profile (summary card with address, phone and registration numbers, opens 27b; Hospital ID with Copy, "Staff use it with their invite code to join."), Booking rules, Save; Close hospital for owners (a request). No hospital languages until the display plan uses them. No logo or certificate upload for now | Account |
| 27b | Edit Hospital: name, type, address, city, PIN, phone; time zone locked; HFR ID and Clinical Establishment reg. no. (optional) | Hospital Settings |
| 27c | Request closure (ConfirmSheet): a developer reviews every closure; type the hospital's name; Request Closure | Hospital Settings |
| 27d | Hospital Settings with a closure requested: who asked and when, Withdraw Request | Hospital Settings |
| 27e | Hospital Details, read-only for staff and doctors: Hospital profile (summary and Hospital ID with Copy), booking rules as values; "Owners and admins can change these." | Account |

**Tabs by role:**
- Owner / Admin: Today, Bookings, Staff, Patients
- Staff: Today, Bookings, Patients
- Doctor: Today, Schedule, Patients (plan 29: Today opens on Mine)
- Display login: TV screen only

---

## The design in one minute

- **Colour:**
  - Cream background `#FFFAF4` with ink `#2B1A10`.
  - **Peach `#FFB27A`** is used only for the one main button per screen and the NOW token.
  - **Dark orange `#A8481A`** marks selection, links and accents.
  - **Beige `#F3ECE5`** is for every secondary button.
- **Status colours:** mint = done / live; butter = waiting / warning; neutral = upcoming; rose = cancelled / priority.
- **Buttons:**
  - one peach main button, pinned at the bottom on inner screens
  - beige secondary
  - light-rose destructive
  - white with an orange outline for "add" actions
  - Save + Discard on edit screens
- **Tokens:** plain numbers in a notched peach ticket. Never "#", never leading zeros. Devanagari digits (१९) in Hindi and Marathi.
- **People:** patients get figure icons coloured by group (man sky, woman rose, child butter, senior lilac). Doctors get specialty tiles (General Medicine blue stethoscope, Pediatrics pink baby, Orthopedics yellow bone).
- **Type:** Plus Jakarta Sans for English. Noto Sans Devanagari for Hindi and Marathi, one step larger, at least 1.5× line height, never below 14px. Token numbers use Devanagari digits in Hindi and Marathi; times, dates, phones and IDs stay Latin.
- **Wording:**
  - Title Case for titles and buttons; sentence case for labels, helper text and links.
  - "Booking", "Check In", "Walk In", "Now serving", "Checkout".
  - 24h times, dates like "Fri, 6 Nov".
- **Motion:**
  - Press shrinks to 97%; no tab-switch animation.
  - Splash heartbeat with the logo visible from the first frame.
  - One highlight on the TV when the token changes.
  - Reduce motion means content without movement.
- **Accessibility:**
  - text contrast 4.5:1 or more
  - 44pt touch targets
  - test at 130% font size
  - solid backgrounds instead of blur on Android

---

## Building it in React Native

1. **Fonts:** load the files in `05 Design System/fonts` with `expo-font`.
2. **Tokens:** turn `tokens.json` into a theme object (colours, spacing, radius, shadows, text styles). The Hindi and Marathi styles are `hi-*` / `mr-*`.
3. **Text component:** build one `<Text>` wrapper that picks font, size and line height from the app language.
4. **Icons:**
   - Lucide via `lucide-react-native`, stroke 2, 18–20pt.
   - Patient figures from Tabler.
5. **Components:** follow `05 Design System/components/<Name>/README.md`. The spring values and safe-area rules are in DESIGN.md, sections 7 and 9.
6. **Layout:**
   - The live queue's pinned dock (07, 07i) and the round + button sit at the tab-bar height plus `useSafeAreaInsets().bottom`.
   - Use `@gorhom/bottom-sheet` for sheets.

---

## Still open

- **Translations:** the Hindi and Marathi sample text is a working translation and needs review by native speakers.
- **Digits:** decided 6 Nov 2026: token numbers use Devanagari digits in Hindi and Marathi; everything else stays Latin (DESIGN.md §3a).
- **Optional extras, not designed yet:** an owner overview card on Today, and an "Invite sent" sheet after Add Staff.
