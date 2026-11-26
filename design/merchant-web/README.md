# Clinic Console React Web App: Design

The web and tablet UI design for **Clinic Console Staff**, the hospital OPD queue app. It covers everything the mobile app does in 9 screens, using small drawers and dialogs in place of extra pages.

| | |
| --- | --- |
| **Theme** | Setu Light (same design system as mobile) |
| **Sizes** | Desktop 1440, tablet 1024 and 768, waiting-room TV 1280×720 and 1920×1080 |
| **Status** | all 9 screens approved and reviewed, 7 Nov 2026 |
| **Languages** | English, हिंदी, मराठी |
| **Mobile version** | `Clinic Console React Mobile App - Design` (next to this folder) |

---

## What's in this folder

```
Clinic Console React Web App - Design/
├── README.md                     ← you are here
├── 01 Screens/                   9 screens, 68 images
│   ├── index.html                ← open this to see every screen and state in one overview
│   └── W0x_<screen>/
│       ├── code.html             the responsive page (resize the browser to see 1440 / 1024 / 768)
│       ├── <state>.html          each dialog, drawer, language and empty/error state as its own page
│       └── <state>.png           an image of each
├── 02 PNG/                       the same 68 images in one folder, named W0x_<state>.png
├── 03 Design Rules/
│   ├── WEB.md                    ← web and tablet rules: layout, sizes, navigation, lists, TV
│   ├── DESIGN.md                 the full spec shared with mobile: colour, type, components, wording
│   ├── design_rules_summary.md   the short version on one page
│   ├── web_review.md             the 26-point consistency review and what was fixed
│   └── design_review_emil_apple.md   the mobile design review
└── 04 Design System/             same as the mobile design system
    ├── tokens.json / tokens.css  colours, type (English + Hindi + Marathi), spacing, radius, shadow
    ├── fonts/                    Plus Jakarta Sans, Noto Sans Devanagari
    ├── components/               component rules and previews, bundle.css, web.css (web layout)
    ├── previews/                 a PNG of every component
    └── assets/                   logo and app icon
```

**Online design system:** [Clinic Console Setu Light](https://claude.ai/artifact/KySCvfFRUesmRVXkPT1gRK)

**How to view:** open `01 Screens/index.html` in a browser. Click an image to open its live HTML. The HTML is a mockup for reference; build real React components from it. Fonts load from Google Fonts, so open it while online.

---

## Screens (9)

| # | Screen | Mobile screens it covers | Images |
| --- | --- | --- | --- |
| W01 | **Sign In & Join** | 01a, 02, 02b, 03a, 03b, 05a, 05b | sign in, choose hospital, reset (verify, new password), join with code, accept and join, loading, wrong password, expired invite, tablet 1024, 768 |
| W02 | **Register Hospital** | 04a, 04a2, 04b, 04c, 04d | owner (new, existing), hospital, team, done, tablet 1024, 768 |
| W03 | **Today & Live Queue + Quick Booking** | 06, 07, 10, 12, 13, 15, 16, 28 | desktop, हिंदी, booked slip, booking detail, chamber board, reschedule, cancel, mark priority, session full, tablet 1024, 768, row layout options |
| W05 | **Chamber Workspace** | 08, 17, 18 | desktop, pause session, end session, tablet 1024, 768 |
| W06 | **Waiting Room TV** | 09 | 1920×1080, 1280×720, हिंदी, now calling, offline |
| W07 | **Patients** | 11, 19, 19b, 19c | desktop, मराठी, new patient, edit patient, no results, tablet 1024, 768 list and detail |
| W08 | **Doctors & Schedules** | 20, 21, 22, 29 | desktop, doctor's own schedule, session, change a day, edit profile, tablet 1024, 768 |
| W09 | **Staff** | 23, 24, 25, 25b | active, pending, add staff, invite sent, tablet 1024, 768 |
| W10 | **Settings & Account** | 26, 27, 21 (defaults) | hospital (unsaved changes), booking rules, languages, waiting-room TV, my account, tablet 1024, 768 |

There is no W04: the mobile Bookings screen (28) is part of W03 (pick a future date in the token list).

---

## Key decisions

**Layout**
- A sidebar shows only the items each role uses. At 1024 and 768 it becomes an icon rail.
- Small tasks open as drawers or dialogs, not new pages.
- Search sits on the list it searches.

**Today (W03)**
- Quick booking is always open on desktop, and a button opens it as a drawer on tablet.
- The token list is one list in desk order: patient on line 1, a doctor pill on line 2.
- Chamber cards show the progress bar and the next 2 in line as token stubs.

**Look and wording**
- One peach button per screen.
- Selected chips and options are white with a strong border.
- Buttons and titles use Title Case. Headings are 26 / 20 / 17.
- Each doctor has a colour and a specialty icon used everywhere: 101 sky stethoscope, 104 rose baby, 108 butter bone.

**Waiting-room TV**
- Names show as first name and last initial.
- The word "Priority" never appears on the TV.
- The language rotates. It has a 6-second "Now calling" banner and an offline footer.

**Kept from the original web designs**
- Clinical notes and the "e-Rx coming soon" card in the chamber workspace.
- "Walk-ins when a session is full" in Booking rules.

---

## Synced with mobile (9 Nov 2026)

- `03 Design Rules/DESIGN.md`, `design_rules_summary.md` and all of `04 Design System/` (tokens, fonts, components, previews) are now copies of `design/merchant-mobile/`, which is the single source for shared rules. Change them there first, then copy them here. `web.css`, `WEB.md` and `web_review.md` are web-only.
- This brought in mobile's 6–7 Nov changes: Devanagari token digits in Hindi and Marathi, at least 1.5× Devanagari line height, 14px minimum, static font files, `tint-strong` and `loader-base`, and the Checkbox, Steps, Summary list, Language sheet and HospitalOption specs.
- Fixes made in the HTML screens: the priority star on chamber "next in line" stubs is now a badge with the word "Priority" (W03); token numbers use Devanagari digits in the हिंदी Today, मराठी Patients and हिंदी TV pages; web-only colours became the `row-hover`, `outline-soft` and `panel-muted` tokens (WEB.md §3), and selected option cards use `selected-fill`.

## Open items
- **PNG images are out of date** for the fixes above (`02 PNG/` and each screen's `.png`). The HTML pages are correct; re-export the images.
- **TV priority:** WEB.md §7 shows priority on the TV by the rose stub alone, with no word. That breaks the rule that priority always has a word and an icon. Decide whether patient privacy on the TV is a deliberate exception.
- **Old names elsewhere:** mobile screens and the Stitch images still use the earlier sample names and the older hospital name / ID.
- **Translations:** a native speaker should review the Hindi and Marathi wording.
- **Tagline:** not decided yet. The sign-in panel still uses the earlier line.
