# DESIGN.md: Clinic Console Staff · Setu Light

**Status:** approved, 6 Nov 2026
**Source:** the 39 approved screens in *Generated Take 1 (6 Nov, reviewed)*, after the emil-design-eng + apple-design review pass.
**Platform:** Expo React Native (iOS, Android, web) + a 1280px landscape waiting-room display.
**Companion:** the "Clinic Console Setu Light" design system artifact (tokens, component previews, logo, reference screens).

This file is the single reference for building the app's UI. If code and this file disagree, this file wins until it's updated.

---

## 1. Principles

1. **One obvious action.** Exactly one peach (`primary`) button per screen. On inner screens it ends the content, below the last section; only the live queue (07, 07i) pins it in a bottom dock (user, 10 Nov: a pinned dock made screens look like they ended there).
2. **Colour means status.** The four status colours each have one meaning. Identity colours (sky, lilac) never mean status.
3. **The token is the hero.** Queue numbers sit in a notched ticket stub, as plain numbers (no "#", no leading zeros), the same on the phone, the slip and the TV. In Hindi and Marathi they use Devanagari digits (§3a).
4. **Calm surfaces, lifted focus.** Resting cards are flat (`shadow-rest`). Only focus objects lift (`shadow-card`).
5. **Fast and forgiving.** 44pt minimum touch targets. Instant press feedback. No animation on actions repeated all day.
6. **Three languages.** English, हिंदी and मराठी, each with its own type scale (section 3a).

---

## 2. Colour tokens

### Surfaces and text
| Token | Hex | Use |
|---|---|---|
| `bg` | #FFFAF4 | Page background |
| `card` | #FFFFFF | Cards, inputs on the page, rows, sheets |
| `ink` | #2B1A10 | Text and icons (16:1 on bg) |
| `muted` | #6B5A4C | Captions, meta, inactive tabs (6.3:1) |
| `placeholder` | #6F5F52 | Input placeholder (6.1:1) |
| `border` | #F3E2D4 | Rare hairlines |
| `field` | #F7F1EA | Input fill **inside** a white card |
| `scrim` | rgba(43,26,16,.35) | Behind sheets |

### Brand and action
| Token | Hex | Use |
|---|---|---|
| `primary` | #FFB27A | The one main button, the NOW token stub, the round + button. Ink text on it (9.5:1) |
| `strong` | #A8481A | Selected borders, links, accent icons, add-button outline and text (5.8:1 on white) |
| `tint` | #FFEBDC | Token stubs, active tab pill, now-serving panel, Owner/Now badge |
| `tint-2` | #F8F1EA | Sub-panels |
| `tint-strong` | #FFDCC5 | Strong tint fills (the STAFF pill until the 25 Nov rebrand removed it) |
| `tonal` | #F3ECE5 | Secondary buttons, back circle, language pill |
| `selected-fill` | #FFF6EF | Fill of a selected option card, date chip or session card |
| `switch-off` | #968676 | Unselected radio ring, switch off-track (3.5:1) |
| `avatar` | #8A4B22 | Account avatar |

### Status (pastel + ink pairs; every ink is ≥ 6.5:1 on its pastel)
| Meaning | Fill / Ink | Examples |
|---|---|---|
| Done, live, available, confirmed, active | `mint` #CFF0E0 / `mint-ink` #1C5A41 | Live, Checked In, Done, Verified, Staff role |
| Waiting, paused, warning, invited, due | `butter` #FFF0BF / `butter-ink` #6B4E00 | Waiting, Paused, Invited, Due, New Time |
| Upcoming, booked, not arrived | `neutral` #F3E9DF / `neutral-ink` #54483D | Upcoming, Booked, Display role |
| Cancelled, full, priority, destructive | `rose` #FBD9DF / `rose-ink` #8C2540 | Cancelled, Full, Priority, Cancel Booking |

### Identity only (never status)
| Token | Use |
|---|---|
| `sky` #CFE6FA / `sky-ink` #1E4A78 | Male patient, General Medicine, Doctor role |
| `lilac` #E4DCFA / `lilac-ink` #48338C | Senior patient, Admin role, Evening session |
| `rose`, `butter` (as tiles) | Female patient and Pediatrics; child patient, Orthopedics and Morning session |

### Session edge colours
`live-edge` #2E8B63 · `paused-edge` #E0A800 · `upcoming-edge` #B8A898 · `booked-seg` #F2A06A. These are used only for the 6px session-card stripes and the progress-bar segments. `loader-base` #F1D6C3 is the resting line under the splash loader.

---

## 3. Typography

**Font families:**
- Plus Jakarta Sans (400 to 800, plus italic 400 for the tagline) for all text.
- Noto Sans Devanagari (static TTFs, 400–800) for Hindi and Marathi. Bundle both as font files (`expo-font`); don't rely on system fonts, which differ between phones.
- Numbers use tabular figures.

| Style | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `token-hero` | 64 / 64 | 800 | −3% | Token on the slip (TV NOW SERVING: 132) |
| `splash-name` | 28 / 34 | 700 | −2% | Brand on splash, in `strong` |
| `page-title` | 26 / 31 | 700 | −1.5% | Tab and auth screen titles |
| `inner-title` | 20 / 25 | 700 | −1% | Inner header title and profile names. Never wraps |
| `section` | 17 / 22 | 700 | −1% | Section labels |
| `section-eyebrow` | 13 / 18 | 700 | +6%, uppercase | Section headings with an icon, in `strong` (plan 26; every screen moves to it in a follow-up plan). Hindi and Marathi: 14 / 21, no uppercase or letter-spacing |
| `button` | 16 / 20 | 600 | 0 | Full-width buttons |
| `row-title` | 16 / 21 | 600 | 0 | Names and option titles |
| `body` | 15 / 22 | 400 | 0 | Body and field values |
| `label` | 15 / 19 | 600 | 0 | Field labels |
| `caption` | 13 / 18 | 400 | 0 | Meta lines, helper text (muted) |
| `badge` | 13 / 18 | 600 | 0 | Badges and chips |
| `token-label` | 11 / 12 | 700 | +8%, uppercase | TOKEN / NOW / NOW SERVING only |
| `staff-pill` | 12 / 12 | 800 | +6%, uppercase | Unused since the 25 Nov rebrand (was the STAFF pill) |
| `tagline` | 15 / 22 | 400 italic | 0 | Splash tagline, muted |
| `brand` | 22 / 27 | 700 | −1.5% | "Clinic Console" on Sign In (02), `strong` |
| `dev-body` | 15 / 23 | 500 to 600 | 0 | Devanagari UI text |

**Casing:**
- **Title Case:** screen titles and buttons.
- **Sentence case:** section labels, field labels, toggle labels, helper text and links.

### 3a. Hindi and Marathi typography
*Revised 6 Nov 2026 after review: line heights raised to at least 1.5×, the 14px minimum applied everywhere, Devanagari digits for tokens, static font files, corrected sample text.*

Setting `lang="hi"` or `lang="mr"` on the root view switches every style to its Devanagari twin (Noto Sans Devanagari at the same weights as English: 400, 500, 600, 700, 800). In React Native, pick `fontFamily`, `fontSize` and `lineHeight` from the locale in one shared `<Text>` wrapper.

| Style | English | Hindi and Marathi (hi-* / mr-*) | Sample hi / mr |
|---|---|---|---|
| token-hero | 64/64 800 | 64/80 800 | १९ |
| token (stub number) | 22/26 800 | 22/28 800 | १५ |
| page-title | 26/31 700 | 26/40 700 | आज · शुक्र, 6 नव॰ / आज · शुक्र, 6 नोव्हें |
| inner-title | 20/25 700 | 20/30 700 | नई बुकिंग · टोकन १९ / नवीन बुकिंग · टोकन १९ |
| section | 17/22 700 | 17/26 700 | मरीज़ (3) / रुग्ण (3) |
| button | 16/20 600 | 17/26 600 | बुक करें · ₹500 / बुक करा · ₹500 |
| row-title | 16/21 600 | 17/26 600 | रमेश पाटील |
| body | 15/22 400 | 16/24 400 | हर मरीज़ एक अतिथि है। सुबह 09:00 – 13:00 / प्रत्येक रुग्ण हा अतिथी आहे. सकाळी 09:00 – 13:00 |
| label | 15/19 600 | 16/24 600 | मोबाइल नंबर / मोबाईल नंबर |
| caption | 13/18 400 | 14/21 400 | 54 वर्ष · पुरुष · ID K7M2-X9QA / 54 वर्षे · पुरुष · ID K7M2-X9QA |
| badge | 13/18 600 | 14/21 600 | प्रतीक्षा में · 4 / प्रतीक्षेत · 4 |
| token-label | 11/12 700 +8% caps | 14/20 700 | टोकन · अभी / टोकन · आता |
| tagline | 15/22 400 italic | 16/24 400, upright | हर मरीज़ एक अतिथि है। / प्रत्येक रुग्ण हा अतिथी आहे. |

**Rules:**
- **Size:** every text style up to 17px is one step larger than English (13→14, 15→16, 16→17), so Devanagari reads the same size as Latin and keeps the same hierarchy (row-title stays a step above body; label equals body, as in English). Titles keep the English size. Nothing is below 14px, including the token label.
- **Line height:** at least 1.5× for every style. Noto Sans Devanagari's line box is 1.30em but its stacked matras and conjuncts reach 1.9em, so anything tighter clips on Android and collides between lines.
- **Letter spacing:** always 0, and no case changes.
- **Font files:** the five static weights in `05 Design System/fonts/` (`NotoSansDevanagari-Regular|Medium|SemiBold|Bold|ExtraBold.ttf`). These are the exact files the app bundles; React Native picks each weight by file name, so a variable font is not used.
- **Digits:** token numbers use Devanagari digits (१९) in Noto Sans Devanagari 800 when the app is in Hindi or Marathi; the token slip and the TV follow the language they are shown in. Times, dates, phone numbers, Patient IDs, counts and money stay in Plus Jakarta Sans tabular 0–9 in every language. The `DevanagariType` card shows each case.
- **Dates:** localise weekday and month names with the platform formatter ("शुक्र, 6 नव॰" in Hindi, "शुक्र, 6 नोव्हें" in Marathi); the day number stays tabular Latin. Marathi formats with Devanagari digits by default, so always format with the `-u-nu-latn` extension (`mr-u-nu-latn`, `hi-u-nu-latn`).
- **Language names** (हिंदी, मराठी in the language switch and pill) always use the Devanagari face, even in English UI; Plus Jakarta Sans has no Devanagari glyphs.
- **Width:** Hindi runs about 15% wider than English and Marathi about 20%.
  - Titles truncate with an ellipsis.
  - Buttons and chips grow wider, not taller.
  - Test at 130% font scale.
- **Optical centring:** button labels get 3px extra top padding.
- **Strings:** separate Hindi and Marathi files, since Marathi uses "." and ळ and different verb forms. Have native speakers review both before release.

---

## 4. Space, radius, shadow

- **Spacing:** 4 · 8 · 12 · 16 · 20 · 24 (`space-1` to `space-6`). The screen gutter is 16, card padding 16, and the gap between sections 16 to 20.
- **Sizes:**
  - `tap-min` 44 (48dp on Android)
  - `button-h` 52 in docks, 56 on auth screens
  - `tabbar-h` 80
- **Radius:**
  - `r-sm` 12: token stubs, small icon buttons
  - `r-md` 14: segmented controls, notices
  - `r-lg` 16: buttons, inputs, date chips
  - `r-xl` 18: option cards, queue rows
  - `r-2xl` 20: cards
  - `r-3xl` 22: session, profile cards and TV columns
  - `r-pill` 999: chips, badges, switches, avatar, round + button
- **Shadow:**
  - `shadow-rest` `0 1px 3px rgba(43,26,16,.06)`: every resting card, row, chip and plain input
  - `shadow-card` `0 4px 14px rgba(43,26,16,.10), 0 1px 3px rgba(43,26,16,.06)`: session cards, now-serving panel, token slip, profile headers, queue rows
  - `shadow-fab` `0 8px 22px rgba(168,72,26,.28), 0 2px 6px rgba(43,26,16,.10)`: the round + button
- **Borders:** cards use shadow, not borders. The only coloured borders are selection (2px `strong`), the add-button outline (1.5px `strong`) and the session status edges (6px, left **and** right).

---

## 5. Components

| Component | Spec |
|---|---|
| **Button** | **Primary:** `primary` with ink text, one per screen. **Secondary:** `tonal`, never white. **Destructive:** `rose`/`rose-ink`. **Add:** white with a 1.5px `strong` border and text. All have a leading Lucide icon (18–20) and a Title Case label. Edit screens pair **Save** with **Discard**. |
| **TokenStub** | `tint` ticket, 12px radius, 5px notches on both sides, with `token-label` above the number. **NOW:** `primary`. Plain numbers; Devanagari digits in Hindi and Marathi. |
| **Badge** | Pill, `badge` style. Live states add a leading dot. Colour from the status map. |
| **Chip** | White with `shadow-rest`. **Selected:** white with a 1.5px `strong` border and `strong` text. Optional count pill. Rows scroll sideways. |
| **SegmentedControl** | `tonal` track. **Selected:** white with an inset 1.5px `strong` ring. Used for language, gender and Active/Pending. **Pill shape** (Sign In language switch, made smaller 7 Nov): full-radius track 32px, pills 24px with 10px side padding, `badge` text, unselected labels `muted`; 10px hit slop above and below keeps a 44pt tap. |
| **Checkbox** | 22px, 6px radius. Off: white with a 2px `switch-off` ring. On: filled `strong` with a white check. Label in `body`. Used for "Remember this device" on Sign In. |
| **Steps** | Register progress card (04a–04c): 36px circles with labels below, 3px lines between. Done: `mint` with a `mint-ink` check and label. Current: `primary` with a 5px `tint-strong` ring. Upcoming: `tonal` with a `border` ring and `muted` number. |
| **Summary list** | Section title (optional mint "Completed" badge) over a white card of icon rows (`strong` 20px icons) split by 1.5px dividers; the first row is set heavier. Owner, Hospital and Team on 04b–04d. |
| **Language sheet** | The auth header's EN▾ opens a bottom sheet (white, 24px top corners, grabber, scrim) with one radio card per language. |
| **Switch row** | The whole row is tappable. Sentence-case label, optional helper line. **On:** `primary`. **Off:** `switch-off`. |
| **Input** | Label above. **On the page:** white with `shadow-rest`. **Inside a card:** `field`. Leading icon in `muted`. 44px trailing icon button. |
| **OptionCard** | Radio card. **Selected:** 2px `strong` border with `selected-fill`. Leading person icon or tile. **HospitalOption** (02b, 04b): peach hospital tile, name (two lines), pin + city, role badge (Owner peach, Doctor sky, Staff mint, Admin lilac, Display neutral). |
| **DateChip strip** | Today / Tomorrow / weekday, then "6 Nov". A third line only when useful ("Fri", "+7 days"). Selected = `strong` border and text. A calendar button opens the full picker. |
| **Session card** | 6px status edges on both sides, `shadow-card`. Specialty tile, name and status badge. A time · chamber line. A progress bar (Done / Waiting / Booked / free). Three count tiles. |
| **QueueRow** | Token stub, name (never wraps), meta, then a status badge or an orange-outline small action (Check In / Call Next). In call order. |
| **Notice** | **Warning:** butter. **Success:** mint. **Info:** tonal. Bold consequence first, one detail line. At most one per screen. |
| **Person icons** | **Patients (circle):** man sky, woman rose, child butter, senior lilac. **Doctors (tile):** General Medicine sky stethoscope, Pediatrics rose baby, Orthopedics butter bone. **Sessions:** Morning butter sun, Afternoon peach sunset, Evening lilac moon. |
| **Headers** | The brand is the Clinic Console mark (transparent, never on a tile) and the script "ClinicConsole" name image (`Wordmark`); there is no STAFF pill (rebrand, 25 Nov). **Auth:** back, 36px mark and the name (centred when there's a back button), a language pill (the `Languages` icon, the short code and ⌄: 文A EN ⌄) that opens the language sheet (02e); Sign In (02) has the three-way switch instead. Join and Register entry screens use the **hero** layout: back and the language pill only, then a centred 72px mark, the name and a centred title; their later steps keep the compact auth header. **Tab screens (plan 28, 36):** mark, name + hospital, avatar (no language pill: once signed in the language is set on Account only), then a `page-title` with the date or count on the right (`TabHeader`). **Inner:** back, mark, name + hospital, avatar, no language pill, then the `inner-title` on its own row. |
| **Tab bar** | **Owner/Admin:** Today, Bookings, Staff, Patients. **Staff:** Today, Bookings, Patients. **Doctor:** Today, Schedule, Patients (plan 29). **Display:** none. The active tab shows a `tint` pill behind its icon. |
| **Role badges (plans 26, 27)** | Every role badge carries its role icon in its role colour, the same as the role tiles: Owner peach with a crown, Admin lilac with a shield-check, Doctor sky with a stethoscope, Staff mint with an ID card, Display neutral with a monitor. A doctor who is also an owner or admin shows Doctor, then the role. Everywhere a role shows (Staff 23, 25, Add Staff 24, invites 05b, Account 26). |
| **Section heading (plans 26, 27)** | Every section title on a screen or inside a sheet: a 16px `strong` icon, 8px gap, then the title in `section-eyebrow`, above its card or group; a right-hand note ("In order of call", "3 of 12") stays on the same line. A sheet's own title is the eyebrow a step up: centred, 15/20, letter-spacing +5%, 18px icon, 12px above the content. Screen titles in the header and field labels don't change. One icon per title, everywhere: Address `map-pin`; App preferences `sliders-horizontal`; Basic details `contact`; Booking / Current booking `calendar-check`; Close hospital `triangle-alert`; Consultation fee `indian-rupee`; Date / Today / Yesterday `calendar`; Days `calendar-days`; Doctor / Clinical role `stethoscope`; Doctor's note `notebook-pen`; Done today `circle-check`; Emergency contact `phone-call`; Follow-up date `calendar-plus`; Guardian `user-check`; Hospital / Hospital profile `hospital`; Invite code `key-square`; Languages `languages`; Late arrivals `alarm-clock`; Medical `heart-pulse`; Move waiting patients / Move booked patients `arrow-right-left`; My profile `id-card`; Next in line `list-ordered`; Note `sticky-note`; Owner `crown`; Password `key-round`; Patient `user-round`; Reason `message-square-text`; Role `user-cog`; Security and login `shield`; Session / Sessions / Booking rules `calendar-clock`; Status `circle-dot`; Team / Waiting patients `users`; This phone `smartphone`; Time `clock`; Token slip `ticket`; Visits / Bookings `clipboard-list`; Weekly schedule `calendar-range`; When the session ends `circle-stop`; You `user`. Others on {phone} `users`. Sheet titles by kind: Checkout… `log-out`; Finish… `megaphone`; Move… `calendar-sync`; Ask to close… `circle-stop`; Specialty… `stethoscope`; Language `languages`; date and time pickers `calendar`, `clock`; Type `building`; End Session `circle-stop`; Cancel `circle-x`. A new section title adds its icon here first. |
| **Session controls (plan 25)** | One row everywhere (Today's open card 06, the board dock 07 and its doctor view 07i): **Walk In · Check In · Pause/Resume · End**, four equal tonal buttons with the icon over a short label, at least 48pt; End is rose and opens End Session (18). Pause and Resume share slot 3 and flip in place (no motion). A control that can't be used greys in place, with one line under the row saying why ("Pause and End: check out token 14 first"); colour is never the only signal. Pause and End are unavailable while a patient is with the doctor. Today's open card ends with an "Open Session Board ›" link, since navigation isn't a session action. Today's cards are ordered by start time, so a status change never moves a card. |
| **Mine chip (plan 29)** | On Today, for anyone with an active doctor record: **Mine** first in the status chip row (their sessions on the chosen day, with a count in the neutral tone; identity, not status). Doctors open on Mine; owners and admins who are doctors open on All; a tab press resets it. Status chips keep counting every session. Their own live or paused session today opens by itself whichever chip is on, without moving (cards stay in start-time order). Under Mine, when other doctors have sessions that day, a muted centred caption follows the cards: "Other doctors' sessions are under All." No "no more sessions" card: ended cards say it. Their own session's board shows the doctor view (07i) on any tab. |
| **Bottom dock** | Live queue only (07, 07i): pinned at `tabbar-h` + the safe-area inset. The primary on top says the next thing that happens (plan 25, user 16 Nov): **Checkout** while a patient is with the doctor (opens the Checkout sheet with "Call token 17 next" on, which can be switched off to check out only; subtitle "Token 14 · then token 17"), **Call Next** when nobody is (greyed while paused or when nobody is checked in), **Start** before the session starts. Below it, the **Session controls** row. |
| **Stepper** | − value + with round 38px buttons. **On the page:** white pill with `shadow-rest`. **Inside a white card** (20, 21): `tonal` track with white buttons. |
| **Choose, then lock** | A list where you pick one item and the screen carries on from it (patient and doctor on 12/12b, the reason on 15 and 16) folds to the chosen card after the tap: 2px `strong` border, `selected-fill`, a white × (Change) in place of the radio, and "🔒 Chosen" (caption, Lock icon) beside the section title. × reopens the list. Nothing is pre-chosen, and the screen's main button stays greyed until a choice is made. Motion: the other rows fade out in 150ms ease-out while the content below moves up (transform only); × reverses this in 200ms; reduce motion keeps the fade. **Compact** OptionCard (reasons): one line, no caption, 30pt tile with a 15pt icon, 8/12 padding, at least 48pt tall, 6pt gaps. Not for two-way decisions (18, 22), form fields (roles), Choose Hospital, sessions or chips. |
| **Sheet select** | A field that looks like Input (leading icon, value, ⌄) and opens a bottom sheet of radio OptionCards; picking one closes it. Specialty on 20b/20c. |
| **Locked field** | A value that can't change on this screen (20b Email): `field` fill, no shadow, `muted` text, trailing lock, a caption under it saying why. |
| **Date and time pickers** | gluestack DateTimePicker in our look: the trigger is an Input-style field (clock or calendar icon), `strong` border while open; on iOS the native spinner sits in our bottom sheet (grabber, `section` title, primary **Done**). Times in 24-hour with 5-minute steps. A round `tonal` calendar button beside a section label opens the date picker (22). |
| **Day chips** | 21: Mon–Sun as seven equal chips; several can be on. **On:** 2px `strong` border on `selected-fill`. **Off:** white with `shadow-rest`. Count ("6 days") on the right of the label. |
| **Weekday dots** | 20: seven 34px letters. **On:** `tint` with a `strong` ring. **Off:** `tonal`. |
| **Day session card** | 22, 29: part icon (22) or session tile (29), name and badge; times (an old start struck through when a date was moved) and "{booked}/{limit} booked"; a caption. **22:** tapping a card opens it (no Change button); open: 2px `strong` border on `selected-fill`, times in `strong`, a **radio list** (`field` panel) and its fields, then a `tonal` **Close** (X) bottom right; Close or the header folds it and keeps its change. Upcoming: No change / Cancel / Change Time / Change Token Limit. Live or Paused: No change / Change End Time / Change Token Limit. Cancelled and not yet over: Keep Cancelled / Restore Session (mint **Restore**). A part with no session: **Not scheduled**, Not Scheduled / Add Session (mint **New**) (22b, 22c). **29 and 20d:** the card opens the Session Board for that session, for every role and date (plan 21): live today (07), a later day's bookings (07e), an ended or past session's history (07d); 30 is retired; a ⋮ menu (Menu) beside the badge while it can change. A part with no session on today or later: greyed card (`field`, no shadow, dimmed tile and name) with a chevron (→ 22 Add Session). **Passed** (end time gone, never started): neutral **Time passed** badge (TimerOff), "Not started · can't be changed now". Past dates (7 back) are read-only. |
| **Chevron** | A card or row that opens another screen is pressable as a whole and ends with a muted chevron (`ChevronRight`, `muted`), vertically centred, or level with the title on tall cards. One destination per card; no pencil icon buttons (user, 13 Nov 2026). Examples: 20 profile → 20b, 20 weekly parts → 21, 23 staff rows, 25c, 26, 29 Not scheduled → 22 Add Session, 29 weekly rows → 21, 30 "Change this session" → 22. |
| **Booking screen (plan 22)** | One screen for a booking in every status, in the token slip layout (10, 10b–10d; 13 retired): status badge beside "Token slip", the ticket (its stub runs the full height of the upper half, number centred, notches on the middle line; user, 16 Nov), phone row (Copy, Call, Notify), Status timeline, doctor's note once done, fee, then the next-step button and Reschedule + Cancel in fixed slots, greyed when not allowed. Queue rows (07g) add a ⋮: View booking first on every row, then the actions that booking allows (Mark priority, or Undo priority on a priority row; Reschedule; Undo check-in; Cancel booking, last, in rose). A priority booking's primary is Undo Priority. Session cards' ⋮ (29d) starts with Session settings (Change a Day, 22, on that session). |
| **Menu (⋮)** | 29 session cards (29d): a muted vertical ⋮ (32pt, `HIT_SLOP`, tonal circle while open) beside the badge, only when the session can still change; the card itself opens 30. The menu is a white card (16 radius, `shadow-card`, no border) from the ⋮, 44pt rows with a `strong` icon and body text; a destructive item sits last, after a divider, in `rose-ink` with its icon. Only items that apply: upcoming → Change time, Change token limit, Cancel this date; live/paused → Change end time, Change token limit; cancelled and not over → Restore session. Each opens 22 on that option. Enters at 0.95 scale + fade, 160ms; exits 120ms. |
| **Fee card (plan 24)** | One card on New Booking (12), Booking (10) and the Checkout sheet (17): butter ₹ tile, "OPD Consultation", "Collect at the desk", Due badge, the visit's amount and an explicit **Edit** link (never tap-the-number). Editing (17c): the ₹ Input (as on 20b), the hint "Dr. X's fee ₹N", chips **Free** and the doctor's fee, and "Reset to ₹N" when it differs; no motion. Saved with the screen's button (12 Book, 17 Checkout); on 10, Save and Cancel in the card. A visit with no fee shows a small tonal "Add fee". **Plan 31 (payments, user 15 Nov):** on Booking (10) the card follows what was paid: **Due** (butter badge, amount, Edit, caption "Dr. X's fee", a tonal **Record Payment** in the card); **✓ Paid** (mint badge with a check, amount, caption "Cash · HH:MM · Name", an **Undo payment** link with its icon; no Edit while paid); **No fee charged** (neutral ₹ tile, the reason as caption, a small tonal **Add fee**) for cancelled, no-show and not-seen bookings, whose fee then reads "Cancellation fee" / "No-show fee" / "Not-seen fee"; **Fee moved** for rescheduled (no actions). Checkout (17, 17b, 17d) adds **Paid in cash** inside the card under a hairline ("Recorded with checkout"), on each time, hidden once paid. |
| **Record payment sheet (plan 31)** | A form sheet over Booking (10f): sheet title "Record payment" with the banknote icon; a tint row (token stub, name, fee label, amount); **Paid by** as a plain row "Cash · Received at the desk" while cash is the only method (it becomes a radio list when UPI is added); primary **Record ₹N Cash**, tonal **Not Now**; the action ignores taps for 250ms. |
| **Undo payment (plan 31)** | A ConfirmSheet (10g): "Undo ₹N cash payment?"; a tint row with token, name, "Paid HH:MM by Name" and a butter **Due again** badge; Reason as compact reason rows with icon tiles that fold to the chosen one, as on Cancel (Entered by mistake, Refunded to the patient, Other with a required note); "Choose a reason to undo. The payment stays in the booking's history."; rose **Undo Payment** greyed until a reason is chosen, tonal **Keep Payment**. Nothing is deleted. |
| **Bookings status chips (plan 31)** | On Bookings (28), a second chip row under the doctor chips: **All statuses**, Booked, Checked in, With doctor, Done, Cancelled, Missed (no-show, not seen), counts in the badge tones (neutral, butter, neutral, mint, rose, neutral). Only chips with bookings show; the chosen one always shows; they combine with doctor and search and reset on a date change. |
| **Done today (plan 24)** | While a session is live, the Session Board (both views) folds finished visits (Done, No-show, Not seen, Cancelled) under Next in line: one card row "Done today" with the count and ⌄ (turns up when open). Opened: those visits latest first, as read-only queue rows with their visit times and status badge; tap → Booking. Today's open card links to it ("N done today ›" opens the board with it open). Ended sessions keep their full list (07d). |
| **Tabs show today (plan 24)** | Pressing a tab always brings its screen back to today: Today, Bookings and Schedule reset their date strip to today and scroll it into view; inside a tab's stack the press also returns to its first screen. |
| **Part tag, everywhere (plan 24)** | One look for Morning, Afternoon and Evening across the app (user, 16 Nov): the Part tag pill, **neutral** for every part (`neutral` fill, `neutral-ink` word), with a white circle holding the part icon, and only the icon tinted (Sun `butter-ink`, Sunset `strong`, Moon `lilac-ink`). Colour on a row stays for status (apple-design: one colour, one meaning; emil-design-eng: colour is scarce), followed by the time except on Bookings rows. **Regular** (22pt circle, `label`): session cards (06, 07), session options (12, 12b, 12d, 17), Schedule's weekly rows (29, 21) and day cards without a tile (22). **Small** (16pt circle, `badge`): secondary lines (Bookings rows 28 and visits 19 under the status badge, without a time, the Booking ticket 10, Cancel 15 and Reschedule's current booking 12b with the day and times, "Other sessions today" on 07). Round part tiles on Schedule's day cards stay (an avatar, not a label). Sentences stay plain text. |
| **Part tag (plan 24)** | Every doctor session card (Today 06/06d, the Session Board card 07/07d/07e) says which part of the day it is: a neutral pill on its own line under the doctor, with a 22pt white circle holding the tinted part icon, and the word, then the times and the chamber. Word and icon, never colour alone. The doctor's tile keeps the specialty. |
| **Session card, short (plan 24)** | Today (06): the session card look of 29/20d (status edge, specialty tile, doctor and specialty, status badge), then the part tag line (part, times, chamber), then NOW + who's with the doctor + "N waiting · N done", the next step as a small outline button (Call Next, Start, Resume; the dock rule) and a chevron. **Chevrons:** down = expands here, up = collapse (rotates 180°, 200ms ease-out); right = opens another screen. Expanded: progress bar, the next two in line, then Walk In / Check In / Pause (reads "Paused" while paused) / Session Board. Several cards can be open. Every card on Today opens in place, whatever its day (user, 16 Nov): other days (06d) and today's ended sessions show "N booked of N" (or the done count) and ⌄; opened, they show progress, the first two bookings by token (a past day: visits with their outcomes; tap → Booking) and Session Board, with no queue actions. |
| **Token stub colour (plan 24)** | One rule on every screen (user, 16 Nov): peach `primary` stub reading **NOW** while the patient is with the doctor (`in_consultation`), light `tint` stub reading **TOKEN** in every other state; `neutral` with "--" only when nobody is being served. Applies to Bookings rows (28), a patient's visits (19), the Booking ticket (10), Now serving / Now seeing, Today's cards, queue rows, Checkout, Cancel, Mark Priority and confirm rows. The notch takes the colour of the surface behind it. |
| **Token stub in a row card (plan 24)** | In every list row card that leads with a token stub (Bookings 28, queue rows 07/07i/06, a patient's visits 19) and on the Booking ticket (10), the stub runs the card's full content height (`self-stretch`), number centred, notches on the middle line. Stubs inside a summary card (15, 16, 17) keep their own size. |
| **Booking row (plan 24)** | Bookings (28) and a patient's visits (19), reviewed with apple-design and emil-design-eng (user chose layout B, 16 Nov): a full-height token stub; on the left the patient's name (two lines max), "Age G" with a rose ★ Priority (word and icon) when marked, and the doctor's name in muted text (on 19: the date, then the doctor); on the right a column with the status badge on top and the small Part tag below, so both line up down the list. No doctor tile. Single-session lists (boards, both views) keep the queue row. |
| **Checkout sheet (plan 23)** | Every way a visit ends is **Checkout** and opens this sheet (17, 17b): a native form sheet over the queue (0.92 detent, grabber; swipe down cancels). Title "Checkout token 3?"; NOW row; the doctor's note (the session's doctor edits it, carried over from Now seeing, with the butter "No note for …" warning when empty; others read it on `selected-fill`); the fee Due card; Book follow-up with date and session; in call next mode (Call Next with someone with the doctor) the subtitle "Then token 4 is called" and the next patient as a switch row ("Call token 4 next", name and age under it; plan 30, user 15 Nov), on each time the sheet opens, never remembered. Switched off (17d): the subtitle reads "Nobody is called. Pause from the controls after.", the primary just "Checkout", and nobody is called; flipping it swaps the label and caption in place, no motion. Then the primary ("Checkout", "Checkout and Book Follow-up", "Checkout · Call 4") and a tonal "Not yet". The action ignores taps for 250ms. Calling with nobody to finish goes straight through. |
| **Confirm sheet** | The standard double confirmation for consequential actions (user, 15 Nov 2026; `05 Design System/components/ConfirmSheet`). Bottom sheet: question title naming the result, optional butter warning, a `tint-2` summary card (one row per change, with the resulting status badge), then the action (`primary`, or `rose` when it ends, cancels or can't be undone) and a `tonal` way out. Enters 200ms ease-out, exits 150ms; the action ignores taps while it enters. Not for finishing a visit (that's the Checkout sheet) or for easily undone all-day actions (Check In, Pause). |
| **Round + button** | 62px `primary` with `shadow-fab`, bottom-right above the tab bar. New Booking (Today, Bookings), New Patient (Patients), Add Staff (Staff). |
| **Contact us footer** | At the very bottom of every auth and onboarding screen, and of Account; opens Contact us (02f). |
| **Contact us screen (plan 32)** | 02f, auth frame before sign-in (`/contact`, language pill) and the inner header after (`/account/contact`, from Account; no pill). Title "Contact Us" and one line; **Support**: Email, Call and WhatsApp rows (tint tile with a strong icon, label, value, an ↗ "opens outside" icon, never a chevron) that open the mail app, the dialer or WhatsApp, or copy with a toast when they can't; **Hours**: one row without a tile; an ⓘ tip to mention the Hospital ID (signed in, it names the hospital's ID); the app version. No Contact us footer on it. Support details are placeholders until launch. |

**Icons:**
- Lucide (`lucide-react-native`), stroke 2, 18–20px, coloured `strong` for accents and `muted` for meta.
- Tabler for the patient figures.
- No emoji, no "#" glyph.

---

## 6. Content and voice

- **Words:**

  | Use | Not |
  | --- | --- |
  | Booking | appointment |
  | Book | Book Appointment (on the New Booking button) |
  | Check In | check-in |
  | Walk In | walk-in |
  | Now serving | now seeing |
  | Checkout | done / close visit |
  | Discard | Cancel (when leaving an edit) |

  "Cancel" only means cancelling a booking or session.
- **Roles:** Doctor, Staff, Admin and Display, plus an Owner badge.
- **Formats:**
  - 24-hour times: "09:00 – 13:00"
  - dates: "Fri, 6 Nov"
  - people: "54 M · ID K7M2-X9QA"
  - phones: "+91 98220 44109"
  - tokens: "19" ("१९" in Hindi and Marathi)
- **Patient search:** phone number then tapping a name, or Patient ID. Patient names are never typed into search.
- **Supporting text only when it adds meaning.** Notices lead with the consequence.
- **v1 scope:** no fees except as information (₹500, "Paid at the desk" / "Due" at checkout). No automatic SMS or WhatsApp (patients get the share sheet). No ABDM. No audio.

---

## 7. Motion

| What | Spec |
|---|---|
| Easing | `cubic-bezier(.23,1,.32,1)` for entering and leaving. Never ease-in. UI under 300ms |
| Press | Scale .97 (cards .98), 60ms in, 160ms out. In RN: `withTiming(.97,{duration:80})`, then release `withSpring(1,{stiffness:439,damping:42})` |
| Toggles | `withSpring` stiffness 632, damping 50. Thumb and track colour driven from one value |
| Sheets | `@gorhom/bottom-sheet`, spring stiffness 439 / damping 34 after a flick, damping 42 when opened or closed in code. Drag to dismiss with velocity |
| Queue reflow | `LinearTransition.springify().stiffness(322).damping(36)`. Crossfade the NOW number in 200ms |
| Tab switch | No animation |
| Splash | Logo visible from the first frame (matches the native splash). A "lub-dub" every 1.4s (+7%, dip, +4%). The background glow (01a) or watermark (01b) beats twice, then rests. A heart-trace loader runs until the app is ready. 200ms fade out. **App build (7 Nov):** the app uses 01b. The logo sits 128pt above the screen centre (the mockup's ~35% on a 390×844 phone): on iOS the native splash image is padded below the logo so both frames match exactly; Android 12+ can only centre a square icon, so there the logo glides up from the centre in 300ms. The splash stays for at least the two-beat intro (~2.7s) and longer if the app isn't ready; the watermark and the logo shadow fade in over 300ms so the hand-off from the native splash doesn't pop |
| TV | When the NOW token changes: one column highlight (`primary` → `tint`, 1.2s, once) and a 250ms number crossfade |
| Reduce motion | No movement. Opacity and colour changes only. Content is always visible |

---

## 8. Layout patterns

- **Phone frame:** 390pt wide, 16pt gutter.
- **Tab screen:** header, large title (+ date or count, `caption` muted, one line), then the toolbar (`TabToolbar`, plan 36): 16px between rows, the date strip bleeding to the edges with its first chip on the 16px margin, then the search (`SearchField`: 48px, 15px text, a "Search …" placeholder naming the fields, ✕ to clear, the magnifier turns into a spinner while searching); then filter chips or a segmented control, content, round + button, tab bar.
- **Inner screen:** inner header, a label above each card section, then the action buttons at the end of the content, tab bar. (Live queue 07/07i: pinned dock.)
- **Auth and onboarding screen:** Setu header, title, steps (if any), fields, primary, secondary, "Contact us" at the bottom.
  - **Sign In (02) fit steps (7 Nov; logo 25 Nov):** the logo is the 160px transparent mark, 120px in the compact step. When the full layout is taller than the screen, gaps tighten first (header 8px, brand 12px, fields and Sign In 16px, divider row 14/8, footer 12px). If that is still too tall, the quote is hidden. Anything left scrolls; Sign In stays above the fold on every phone from the iPhone SE up. Steps are chosen by measuring the real layout, never by screen size, so language and text size count.
  - **Register Hospital (04c, 04d), 7 Nov:** 04c has a "Skip for now" ghost link under Invite Team. 04d has a muted hint above Go to Dashboard: invites are saved but not sent yet (no invite email until plan 18).
  - **Register Hospital (04b) with existing hospitals, 8 Nov:** someone who already belongs to a hospital sees, under Owner, a **Registered Hospitals** section of 02b hospital cards (HospitalOption: peach hospital tile, name up to two lines, pin + city, role badge; the first is selected), then the grey ⓘ hint line "Adding a new hospital isn't available in this version. It will be supported in a later version.", then the peach Continue (→), which opens the selected hospital. This matches 02b Choose Hospital (9 Nov). The hospital form, switches and Register Hospital are not shown (9 Nov; it was a disabled form on 8 Nov). While memberships load, a skeleton stands in.
  - **Join (05b2) and Staff (23, 23b), 9 Nov:** someone who already has an account accepts an invite on 05b2: the 05b invite and You cards, a grey ⓘ hint "You already have an Clinic Console account. Sign in with it to join.", one Password field, Forgot password? and a peach **Sign In and Join** (log-in icon), as on 04a2. On the Staff screens (23, 23b, 25, 25b) every person leads with their role tile, the same as Add Staff (24): Doctor a sky stethoscope whatever the specialty, Staff a mint ID card, Admin a lilac shield, Display a neutral monitor (user, 9 Nov: one consistent icon per role). Every row's caption is the email, doctors included; the specialty shows on the doctor's Staff Member page (user, 10 Nov). Staff records hold no gender, so patient figures are not used. The Pending tab (23b) lists invites with the role badge and the butter "Invited" dot badge. On 25b the invite code is its own text style, `invite-code` (26px Plus Jakarta Sans ExtraBold, 1.56px tracking, tabular, Latin in every language), in `strong` on a `tint` panel with a 44px white round Copy button (Button `surface`). Copy copies the whole invite (hospital, Hospital ID, code); there is no Share or Resend (user, 10 Nov: no share sheet anywhere). The section is "Invite code": the code panel, "They enter this on Join with Invite Code.", a full-width tonal **New Code** (RefreshCw) and "Code expired? Make a new one. The old one stops working.", worded to match Join's "Code expired? Ask your hospital admin for a new one." The Hospital ID is not shown here; Copy includes it (user, 10 Nov).
  - **Access removed (02c) and Rejoin Hospital (02d), 10 Nov:** auth-style screens without Back (the logo sits left, as on Sign In). 02c: "Access removed", "Your access to **{hospital}** was removed. Ask the hospital admin to invite you again." (hospital names in ink semibold), the You card, **Sign Out** as the screen's one primary. No Join with Invite Code: with an invite they would be on 02d. 02d: "Rejoin Hospital", the 05b invite card captioned "You're invited back to" plus a "Code expires {date}" row (CalendarClock), the You card, the 05a Invite code field, "Ask your hospital admin for the code.", **Rejoin** (BadgeCheck) and a tonal **Sign Out** (LogOut). The code is typed here, not on another page (user, 10 Nov: one field, one step). Buttons are title case, so `common.signOut` is "Sign Out".
- **TV (1280 × 800):**
  - Header: logo, hospital, Live, clock.
  - Three doctor columns: status edges, NOW SERVING stub or status block, a chamber pill aligned across columns, and "Next in queue" as TOKEN stubs.
  - Footer: in English, Hindi and Marathi.
  - Margins 48 horizontal, 32 vertical.
  - Minimum text sizes: TOKEN 18, labels 22, specialty 20.

---

## 9. Accessibility

- **Text contrast:** ≥ 4.5:1 (every token pair above passes).
- **Controls and focus rings:** ≥ 3:1.
- **Focus ring:** 3px `rgba(168,72,26,.35)` at 3px offset, distinct from the selected border.
- **Touch targets:** 44pt (48dp on Android). Use hit slop where the visual control is smaller: chips, `btn-sm`, avatar, copy and call buttons, steppers.
- **Text scaling:** test at 130% system font size. Set `maxFontSizeMultiplier` ≈1.3 on token stubs, tab labels and badges.
- **Android:** no backdrop blur; use opaque `rgba(255,250,244,.96)`.
- **Reduced transparency:** the app bar, tab bar and dock become solid `bg`.

---

## 10. Screen inventory (approved)

| # | Screen | Role / tab |
|---|---|---|
| 01a, 01b | Splash: glow bloom, breathing watermark | — |
| 02 | Sign In | — |
| 02f | Contact Us (plan 32) | — / Account |
| 02b | Choose Hospital (first hospital selected; Back and Use Another Account sign out) | — |
| 02c, 02d | Access removed; Rejoin Hospital (invited back, code typed on the same screen) | — |
| 03a, 03b | Reset Password: verify email, new password | — |
| 04a, 04a2, 04b, 04c, 04d | Register Hospital: owner, existing owner, hospital, team, success | — |
| 05a, 05b, 05b2 | Join with Invite Code, accept (new account), accept (existing account) | — |
| 06d | Today on another day | Today |
| 06 | Today | Staff / Owner |
| 06e | Today for a doctor: Mine chip, own live session open | Doctor, owner/admin-doctor |
| 07 | Session Board | Staff / Owner |
| 07i | Session Board seen by its doctor (Now seeing, note) | Doctor |
| 08, 08b, 08c, 08f | Retired (plan 29): My Queue; one Today for every role (06e, 07i) | |
| 10b, 10c | Booking detail: checked in, done (actions by status; fee Due / Paid, plan 31) | Today, Bookings, Patients |
| 10e | Booking, cancelled: No fee charged with Add fee (plan 31) | Today, Bookings, Patients |
| 10f, 10g | Record payment sheet; Undo payment (plan 31) | Today, Bookings, Patients |
| 12e | Reschedule confirm sheet | Bookings |
| 08d, 08e | Retired (plan 23): finishing is the Checkout sheet (17, 17b) | |
| 06b, 06c | Retired (plan 29): the Today \| My queue switch; owner- and admin-doctors get the Mine chip | |
| 07c | Session Board: a Not here row with Return | Staff / Owner |
| 09 | Public Display (TV) | Display |
| 10 | Booking (detail) | Today |
| 11, 11b, 11c | Patients: A–Z, search results, no match | Patients |
| 12, 12b, 12c | New Booking (patient chosen), Reschedule, New Booking (choosing the patient) | Today, Bookings |
| 13 | Booked (token slip) | Today |
| 15 | Cancel Booking | Today |
| 15b | Cancel Booking, reason chosen | Today |
| 16 | Mark Priority | Today |
| 16b | Mark Priority, reason chosen | Today |
| 17 | Checkout sheet (staff; follow-up on) | Today, board |
| 17b | Checkout sheet from Call Next (doctor; editable note, "Call token 4 next" switch on) | Today, board |
| 17d | Checkout sheet with the call switched off: Checkout only, nobody called (plan 30) | Today, board |
| 17c | Checkout sheet, fee being edited | Today, board |
| 18 | End Session | Today, board |
| 19, 19b, 19c, 19d | Patient: view, new, edit, possible duplicate | Patients |
| 20 | Doctor: profile, late arrivals, Morning / Afternoon / Evening, Schedule (→ 20d) | Staff (from 25c); Account → My doctor profile |
| 20d | Doctor's days (staff): the day view of 29 under a back header and the doctor card | Staff (from 20) |
| 20b, 20c | Edit Doctor; Specialty sheet | Staff / Schedule |
| 21 | {Part} Session (days, times, token limit, Delete Session) | Staff / Schedule |
| 22 | Change a Day (per-session change; move or cancel booked patients) | Staff / Schedule |
| 23, 23b | Staff: Active, Pending | Staff |
| 24 | Add Staff | Staff |
| 25, 25b, 25c | Staff Member: active, pending invite, doctor (Profile and schedule row) | Staff |
| 26 | Account | avatar |
| 27 | Hospital Settings | Account |
| 28 | Bookings (status chips, plan 31) | Bookings |
| 29, 29b, 29c | Schedule (today, time passed, a past day) | Doctor |
| 30 | Session (interim: card + Edit; queue later) | Doctor (from 29) |
