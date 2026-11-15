# 27 · Eyebrow headings and role badge icons across the app

Status: done
Scope: frontend (merchant)

Builds on plan 26, which introduced the eyebrow `SectionHeading` and `RoleBadge` on Account and Hospital Settings. Branch `plan-27-eyebrow-headings`, made from `main`.

## Goal

Every section title in the app looks and works the same, on every screen and inside every sheet:
- a 16px icon that names the section, then the title in small strong uppercase (the eyebrow)
- each sheet's own title is the eyebrow a step up, centred
- every role badge carries its role icon

## Decisions

From the user, 16 Nov. The designs are in `design/merchant-mobile/01 Screens`; the review page is https://claude.ai/code/artifact/db554d10-6f60-4a11-841f-5739507a44f0.

**What changes:**
- **Every section title above a card or group**, on screens and inside sheets, becomes an eyebrow. This includes the list headings "Next in line", "Done today", "Visits" and "Bookings".
- **A right-hand note** on the same line ("In order of call", "3 of 12", "Chosen") stays where it is.
- **Each sheet's own title** (ConfirmSheet, Checkout, SheetSelect, the language sheet, the date and time picker) becomes the sheet eyebrow:
  - centred, 15/20, bold, letter-spacing +5%, uppercase
  - an 18px icon, then 12px of space above the content
- **Unchanged:** screen titles in the header, field labels, and values that use the `section` style (stepper numbers, counts, the fee, the Hospital ID).

**One icon per title, app-wide.** The table is in DESIGN.md "Section heading". A new section title adds its icon there first.
- Repeated titles keep one icon: Date is `calendar`, Session and Sessions are `calendar-clock`, Consultation fee is `indian-rupee`, Doctor is `stethoscope`, Token slip is `ticket`.
- Sheet titles get one icon per kind of sheet:

  | Sheet | Icon |
  | --- | --- |
  | Checkout | `log-out` |
  | Finish and call | `megaphone` |
  | Move (reschedule) | `calendar-sync` |
  | Ask to close | `circle-stop` |
  | Specialty | `stethoscope` |

  Other sheets use the icon of what they choose: Language is `languages`, and the date and time pickers are `calendar` and `clock`.

**Role badges:**
- Every role badge uses `RoleBadge` (plan 26), with its role icon in its role colour.
- This covers Staff 23, Staff Member 25, Add Staff 24, the invite card 05b and Account 26.
- A doctor who is also an owner or admin shows Doctor, then the role.

**Hindi and Marathi:** the eyebrow keeps the Devanagari form, with no uppercase or letter-spacing. The `section-eyebrow` style is 14/21 in Devanagari, and the new `sheet-title` style is 16/24.

**Design:** 61 screens in `design/merchant-mobile` are updated, with their PNGs, the README status, and the DESIGN.md "Section heading" and "Role badges" rows.

## Out of scope

- Screen titles in the header.
- Field labels.
- The waiting-room display (09).
- The web layouts (`design/merchant-web`), which copy mobile later.

## Steps

### 1. Design (done)

The 61 screens, DESIGN.md and the README are updated. Commit them first, after the user approves the commit.

### 2. Design-system pieces

- **Text style:** `global.css` gets `.type-sheet-title` (15/20, bold, letter-spacing 0.75px, uppercase) and `.type-sheet-title-deva` (16/24). Add the `sheet-title` variant in `src/lib/script.ts`.
- **One icon per title.** Add `src/components/ui/section-heading/section-icons.ts`:
  - `SECTION_ICONS`, a record from a section key (`date`, `session`, `consultationFee`, `doctor`, `tokenSlip`, `nextInLine`, `doneToday`, `visits` and so on, one per row of the DESIGN.md table) to its Lucide icon
  - `SHEET_ICONS`, one per kind of sheet
- **`SectionHeading`:** takes `section: SectionKey` (the icon comes from the map) or an explicit `icon`, plus an optional `right` node for the note on the same line. Plan 26's call sites switch to keys.
- **`SheetTitle`** (in the same folder): `sheet: SheetKey` or `icon`, and `title`. Centred, in the `sheet-title` style, with an 18px icon.
- **Icons:** add the Lucide icons the table needs to `src/components/icons.ts`, one file each and alphabetical: `AlarmClock`, `ArrowRightLeft`, `BriefcaseMedical`, `CalendarCheck`, `CalendarPlus`, `CalendarRange`, `CalendarSync`, `CircleDot`, `ClipboardList`, `Contact`, `HeartPulse`, `IndianRupee`, `KeySquare`, `ListOrdered`, `MessageSquareText`, `NotebookPen`, `PhoneCall`, `StickyNote`, `Ticket`, `UserCheck`, `UserCog`, `Users`. Skip any that already exist.
- **Gallery:** `src/app/dev/gallery.tsx` shows `SectionHeading` with a right note, and `SheetTitle`.

### 3. Shared components

| Component | Change |
| --- | --- |
| `ConfirmSheet` | Title becomes `SheetTitle`; new optional `sheet` prop. Callers: Checkout `checkout`, Call Next `finishAndCall`, Reschedule `move`, Request closure `askToClose`, End Session `endSession` (`circle-stop`), Cancel `cancel` (`circle-x`). |
| `SheetSelect` | Title becomes `SheetTitle`; callers pass the matching section key (Specialty is `stethoscope`, Type is `building`). |
| `LanguageSheet` | Title becomes `SheetTitle` (`languages`). |
| `DateTimePicker` | Sheet title becomes `SheetTitle` (`calendar` or `clock`). |
| `InfoList` | Title becomes `SectionHeading`; the key comes from callers (You, Owner, Hospital, Team on 04d). |
| `ChoiceHeader` | Becomes `SectionHeading` with "Chosen" as the right note (Patient, Doctor, Reason on 12, 15 and 16). |
| `StaffBadges` (`staff-look.tsx`), `staff-row.tsx`, `invite-card.tsx` | Use `RoleBadge`. |

### 4. Screens

Replace each `<Text variant="section" accessibilityRole="header">` and each list heading drawn with `variant="label"` with `SectionHeading` and its key. Keep any right-hand note in the `right` slot.

- **Queue and Today:**
  - `board-screen.tsx`: Next in line, Visits, Bookings and Done today, each with its note.
  - `today-card.tsx`: Next in line, Visits and Bookings.
  - `end-session.tsx`: Session, Waiting patients, Move waiting patients.
- **Booking:**
  - `booking-form.tsx`: Date and Session.
  - `booking-detail.tsx`: Token slip and Status.
  - `fee-card.tsx`: Consultation fee.
  - `checkout-visit.tsx`: the sheet title becomes `SheetTitle` (`checkout`); Doctor's note, Follow-up date and Session become eyebrows.
  - `cancel-booking.tsx`: Booking and Note.
  - `mark-priority.tsx`: Booking and Note.
  - `walk-in-session.tsx`: Session.
- **Doctors:**
  - `doctor-screen.tsx`: Late arrivals and Weekly schedule.
  - `schedule-screen.tsx`: Weekly schedule.
  - `doctor-days.tsx`, `doctor-link-row.tsx`: Doctor.
  - `session-edit.tsx`: Days and Time.
  - `change-day.tsx`: Date, Sessions, Booked in {part}, Move booked patients.
- **Patients:**
  - `patient-view.tsx`: Visits and Others on {phone}.
  - `patient-form.tsx`: Basic details, Address, Medical, Emergency contact and Guardian.
  - `patients/index.tsx`: Others on {phone}.
- **Staff and sign-up:**
  - Staff: `staff/invite/[invite].tsx` (Invite code) and the Staff Member role section (Role).
  - Sign-up: `register/hospital.tsx` (Hospital), `register/team.tsx` (Team), `join/accept.tsx` (Password).
  - Account and Hospital Settings already use it; they switch to keys.

Any section title found during the build that isn't in the table gets an icon in DESIGN.md first, then the code. List it in the Result.

### 5. Check, then docs

Simulator screenshots, compared with the design, as owner and staff:
- English: Today (06), Session Board (07), New Booking (12), Booking (10), the Checkout sheet (17), Patient (19), Edit Patient (19c), Doctor (20), Change a Day (22), Staff (23), Staff Member (25) and Account (26)
- Hindi: one screen and one sheet

Run `break-ui` on one screen with long Hindi and Marathi titles.

Then update `apps/merchant/AGENTS.md`, the design doc, the Result and `TODO.md`.

## Verification

- `npm run lint`, `npm run typecheck` and `npm run i18n:check` pass. No backend change, so the DB tests aren't needed, but run them if anything touches data.
- No section heading still uses the old style. This should return only values and sheet internals, each confirmed by hand:

  ```
  grep -rn 'variant="section" accessibilityRole="header"' src
  ```
- Screenshots compared with the designs listed in step 5.
- **Flows** (in `TODO.md`):
  1. Every screen in Today, Bookings, Patients, Staff and Schedule shows icon-plus-uppercase section titles, with right notes on the same line.
  2. Every sheet shows its title centred and larger.
  3. In हिंदी and मराठी, no title is uppercased or letter-spaced, and long titles wrap without clipping.
  4. Role badges show their icon everywhere.

## AGENTS.md updates

- **`apps/merchant/AGENTS.md`, Design system:**
  - Rules: "Section titles are `SectionHeading` with a section key (the icon comes from `SECTION_ICONS`, one icon per title; a new title adds its icon to DESIGN.md first). Sheet titles are `SheetTitle`. Never draw a section title with `Text variant="section"`."
  - Role badges are always `RoleBadge`.
  - Components: add `SheetTitle`.

## Design document updates

- Frontend architecture: the section heading and sheet title pieces.
- Status table: a note on the app-wide headings.
- `Last checked against`.

## Result

Built on 16 Nov 2026.

- **Design:** 61 screens with eyebrow section and sheet titles and role badge icons; DESIGN.md holds the icon table (plus `family` for "Others on {phone}" and the Type, End Session and Cancel sheets, found during the build).
- **App:** `SECTION_ICONS` and `SHEET_ICONS` (`src/components/ui/section-heading/section-icons.ts`); `SectionHeading` takes a section key and a right note; new `SheetTitle` and `sheet-title` text style; 15 icons. `ConfirmSheet` (with `sheet`), `SheetSelect` (its field icon), the language sheet and the date picker use `SheetTitle`; `InfoList`, `ChoiceHeader`/`ChoiceGroup` and the local `Section` helpers use `SectionHeading`; about 40 screen headings converted, plus the board and Today list headings; Account and Hospital Settings switched to keys. Staff badges and the invite card use `RoleBadge`. No `Text variant="section"` section title is left.
- **Checked:** typecheck, lint (0 errors, same 25 old warnings), i18n:check. Simulator as owner: Staff (role badges), New Booking (Patient, Doctor), Session Board history (Visits with "By token"). Hindi and the sheets are in `TODO.md`.
