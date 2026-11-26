# Clinic Console Setu Light

The design system of **Clinic Console Staff**. It's an Expo React Native app (phone and web) that hospital reception, nurses, doctors and owners use to run the OPD queue: booking, check-in, calling the next token, checkout, schedules and staff. A waiting-room TV shows live tokens. Every value here comes from the 39 screens approved on 6 Nov 2026 ("Generated Take 1"), checked by two reviews (emil-design-eng and apple-design).

> *"Every patient is an atithi."* Warm, calm and clinical. Staff work fast at a busy desk, so the most important action is always the most obvious one.

## Principles

1. **One obvious action.** Each screen has exactly one peach button (`--primary`). Everything else is beige (`--tonal`), rose for things that destroy or cancel, or outlined in orange for adding.
2. **Colour means status, not decoration.** The four status colours each mean one thing: mint = done or live, butter = waiting or warning, neutral = upcoming, rose = cancelled or priority. Sky and lilac only mark identity (patient group, doctor specialty, role).
3. **The token is the hero.** Queue numbers live in a notched peach ticket (`TokenStub`). They are plain numbers, never "#", and the same on the phone, the token slip and the TV; in Hindi and Marathi they use Devanagari digits.
4. **Calm surfaces, lifted focus.** Resting cards use `shadow-rest`. Only the things that need attention (session cards, the now-serving panel, the token slip, profile headers, queue rows) use `shadow-card`.
5. **Fast and forgiving.** Touch targets are at least 44pt. Press feedback is instant. Nothing animates on actions that are repeated dozens of times a day.
6. **Three languages.** English, हिंदी and मराठी in Plus Jakarta Sans and Noto Sans Devanagari. Devanagari gets its own type scale (see Hindi and Marathi typography).

## Content and voice

- **Casing.**
  - Screen titles and buttons: Title Case ("Register Hospital", "Book Appointment", "Check In").
  - Section labels, field labels, toggle labels, helper text and links: sentence case ("Forgot password?", "Contact us", "Notify patient", "Show all 12").
- **Words.**

  | Use | Not |
  | --- | --- |
  | Booking | appointment |
  | Check In | check-in |
  | Walk In | walk-in |
  | Now serving | now seeing |
  | Checkout | done / close visit |
  | Discard | Cancel (when leaving an edit) |

  Roles are Doctor, Staff, Admin and Display, plus the Owner badge. "Cancel" only means cancelling a booking or a session.
- **Numbers and dates.** 24-hour times ("09:00 – 13:00"). Dates as "Fri, 6 Nov". People as "54 M · ID K7M2-X9QA". Phones as "+91 98220 44109". Tokens as "19" ("१९" in Hindi and Marathi).
- **Supporting text only when it helps.** Notices lead with the consequence ("Token 19 will be released") and follow with one line of detail.
- **v1 scope.**
  - No fees except as information ("OPD Consultation · ₹500, Paid at the desk").
  - No automatic SMS or WhatsApp: patients get slips through the phone's share sheet.
  - No ABDM, no audio, no "#".
- **Patient search.** Patients are found by phone number then tapping a name, or by Patient ID. Patient names are never typed into search.

## Visual foundations

### Colour
The background is a warm cream (`--bg` #FFFAF4) with ink text (`--ink`, 16:1). The four colours that carry the brand:
- **peach** `--primary` #FFB27A: the main action and the NOW token
- **dark orange** `--strong` #A8481A: selected borders, links and accents (5.8:1 on white)
- **light peach** `--tint`: token stubs and the active tab
- **beige** `--tonal`: secondary buttons

Every pastel has an `-ink` partner that passes 4.5:1 on it. Unselected radio rings and switch tracks use `--switch-off` (3.5:1).

### Type
- **Fonts:** Plus Jakarta Sans from 400 to 800 (plus italic 400 for the tagline) for everything, and Noto Sans Devanagari for Hindi and Marathi. Both ship as font files in this system (fonts/), so every preview and the Typography view use the real faces. Both are SIL Open Font License. Numbers use tabular figures.
- **Titles:**
  - `page-title`: 26/31 bold, on tab and auth screens
  - `inner-title`: 20/25 bold, never wraps
  - `section`: 17/22 bold
- **Body and labels:**
  - `body`: 15/22
  - `label`: 15/19 semibold
  - `caption`: 13/18, muted
  - `badge`: 13/18 semibold
- **Tracking:** −1% to −1.5% from 17px up. The only uppercase text is the `token-label` (TOKEN, NOW), at +8%.

### Hindi and Marathi typography
The app runs in English, हिंदी and मराठी. Setting `lang="hi"` or `lang="mr"` on the root switches every text style to its Devanagari twin. The `hi-*` and `mr-*` styles in tokens.json hold the exact values, the LanguageType component shows all three languages side by side, and DevanagariType shows the full letter set, numbers and weights.

- **Font:** Noto Sans Devanagari, five static TTF weights (400–800) in fonts/, the same files the app bundles, at the same weights as English: 400 body, 600 labels and buttons, 700 titles, 800 the token number.
- **Size:** one step up from English for every style up to 17px (button and row-title 16→17, body and label 15→16, caption and badge 13→14, token-label 11→14), so Devanagari looks the same size as Latin text and keeps the hierarchy. Nothing is below 14px.
- **Line height:** at least 1.5× everywhere (page-title 26/40, inner-title 20/30, section 17/26, button 17/26, body 16/24, caption 14/21). Noto Sans Devanagari's glyphs reach 1.9em, so tighter leading clips matras on Android.
- **Letter spacing:** always 0, with no uppercase. Token labels read **टोकन**, and NOW is **अभी** (Hindi) or **आता** (Marathi).
- **Digits:** token numbers use Devanagari digits (१९) in Noto Sans Devanagari 800. Times, dates, phone numbers, IDs, counts and money stay in Plus Jakarta Sans tabular 0–9 in every language. Weekday and month names are localised with the platform formatter ("शुक्र, 6 नव॰", "शुक्र, 6 नोव्हें"), always with `-u-nu-latn` so Marathi dates keep Latin digits.
- **Language names** (हिंदी, मराठी) always use the Devanagari face, even in English UI.
- **Width:**
  - Hindi runs about 15% wider than English, and Marathi about 20%.
  - Titles never wrap (ellipsis).
  - Buttons and chips grow in width, not height.
  - Test the longest Marathi string at 130% font scale.
- **Optical centring:** Devanagari sits high in its line box, so button labels get 3px extra top padding.
- **Translate separately:** Marathi uses "." and ळ, and its verb forms differ ("बुक करा" vs Hindi "बुक करें"). Keep separate string files and have native speakers review them.

| Style | English | Hindi | Marathi |
| --- | --- | --- | --- |
| page-title | 26/31 · Today | 26/40 · आज | 26/40 · आज |
| inner-title | 20/25 · New Booking | 20/30 · नई बुकिंग | 20/30 · नवीन बुकिंग |
| section | 17/22 · Patient | 17/26 · मरीज़ | 17/26 · रुग्ण |
| button | 16/20 · Book | 17/26 · बुक करें | 17/26 · बुक करा |
| row-title | 16/21 · Ramesh Patil | 17/26 · रमेश पाटील | 17/26 · रमेश पाटील |
| body | 15/22 · Every patient is an atithi. | 16/24 · हर मरीज़ एक अतिथि है। | 16/24 · प्रत्येक रुग्ण हा अतिथी आहे. |
| label | 15/19 · Mobile number | 16/24 · मोबाइल नंबर | 16/24 · मोबाईल नंबर |
| caption | 13/18 · 54 M | 14/21 · 54 वर्ष · पुरुष | 14/21 · 54 वर्षे · पुरुष |
| badge | 13/18 · Waiting | 14/21 · प्रतीक्षा में | 14/21 · प्रतीक्षेत |
| token-label | 11/12 +8% · TOKEN | 14/20 · टोकन | 14/20 · टोकन |
| token | 22/26 · 15 | 22/28 · १५ | 22/28 · १५ |

### Space and shape
- **Spacing:** 4px base (`space-1` to `space-6`), a 16px screen gutter, 16px card padding, 12–20px between sections.
- **Radius:**
  - `r-lg` 16px: buttons and inputs
  - `r-xl` 18px: option cards and queue rows
  - `r-2xl` 20px: cards
  - `r-3xl` 22px: session and profile cards
  - `r-pill`: chips, badges, switches, avatar and the round + button
- **Borders:** cards are white with a shadow, not borders. The only coloured borders are selection (2px `--strong`), the add-button outline and the 6px session status edges on both sides.

### Layout
- **Phone width:** 390px.
- **Tab screens:** header, then a large title with the date or a count on the right, an optional search, filter chips and content. The round + button sits bottom-right for creating things (New Booking, New Patient, Add Staff).
- **Inner screens:** an inner header, sections with a label above each card, and the primary action pinned in a bottom dock above the tab bar (`tabbar-h` plus the safe-area inset).
- **Auth screens:** the compact Setu header, content, and "Contact us" at the very bottom.
- **TV:** 1280px landscape, three doctor columns, NOW SERVING stubs, "Next in queue", and a footer line in English, Hindi and Marathi.

### Motion (emil-design-eng + apple-design)
- **Easing:** `cubic-bezier(.23,1,.32,1)` for anything entering. No ease-in. Interface motion stays under 300ms.
- **Press:** scale .97 (.98 for full-width cards), 60ms in and 160ms out.
- **No animation** on tab switches or queue taps that repeat all day.
- **Sheets:** a spring of stiffness 439, damping 34, interruptible.
- **Queue reorder:** stiffness 322, damping 36.
- **Toggles:** stiffness 632, damping 50.
- **Splash:**
  - The logo is visible from the first frame.
  - A "lub-dub" heartbeat every 1.4s, with the background glow or watermark beating twice and then resting.
  - A heart-trace loader runs until the app is ready.
  - It leaves with a 200ms fade.
- **Reduce motion:** no movement, and content is always visible.
- **TV:** one highlight when the NOW token changes, never looping.

## Iconography
- **Icon set:** Lucide icons (`lucide-react-native`), 20px in rows and 18px in buttons, stroke 2, coloured `--strong` for accents and `--muted` for meta.
- **Patient figures:** the man, woman, child and senior figures come from Tabler (`tabler-icons-react-native`).
- **No emoji.** No "#" glyph; the PIN code field uses a mailbox icon.

## Logo
The banyan-tree mark has a heartbeat line between the roots (assets/Logos). Use `arogyasetu-mark` in headers, sitting on a light peach tile. The full app icon is only for the launcher. Write the name as **Clinic Console** followed by the **STAFF** pill. On the splash the name is set in `--strong`.

## Using this system
- **Colours and styles:** colour, spacing, radius and shadow tokens are CSS variables with the same names (`--primary`, `--r-lg`, `--shadow-card`). `components/bundle.css` holds the component classes the previews use.
- **Previews:** these are static HTML examples, so build React Native components from them.
- **Screens:** reference screens are in assets/Screens. The full set of 39 is in the "Generated Take 1 (6 Nov, reviewed)" folder.
- **Build notes:**
  - Keep touch areas at least 44pt (48dp on Android), using hit slop where the visual control is smaller.
  - Skip backdrop blur on Android.
  - Test layouts at 130% system font size.
