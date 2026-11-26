# Clinic Console Staff: web and tablet rules

These rules add to `DESIGN.md`. Colours, type, tokens, components, wording and accessibility all come from `DESIGN.md` and the design system unchanged. This file only covers what is different on a large screen.

## 1. Sizes and layout

| Width | Name | Navigation | Content |
| --- | --- | --- | --- |
| 1280 and up | Desktop (designed at 1440) | Sidebar with labels, 248px | Two columns: list + detail, or main + side panel |
| 900 – 1279 | Tablet landscape (designed at 1024) | Icon rail, 76px | Side panels become drawers; grids reflow |
| up to 899 | Tablet portrait (designed at 768) | Icon rail, 76px | One column; detail opens full width with a Back button |
| 1280×720, 1920×1080 | Waiting-room TV | None | Fixed, scales with screen width |

- Page padding: 28px desktop, 24px at 1024, 20px at 768.
- Each screen keeps the same parts at every size. Only the layout reflows.
- Fewer pages than mobile: small tasks open as a **drawer** (right side, 480–620px) or a **dialog** (centred, up to 560px) over the page they belong to.
  - Drawer: forms and detail (New patient, Session, Change a Day, Booking detail, Add staff, Chamber board, Reschedule).
  - Dialog: a decision with a consequence (Cancel booking, Mark priority, Pause, End session).
  - Drawer and dialog footers: **Discard** (secondary) on the left, the action on the right.

## 2. Navigation

Sidebar items by role (same order everywhere):

| Role | Items |
| --- | --- |
| Owner / Admin | Today, Patients, Doctors, Staff, Settings, Display |
| Staff | Today, Patients |
| Doctor | Today, Schedule, Patients |
| Display | TV only, no sidebar |

- Active item: light tint (`tint`) with burnt-orange icon and label, like the mobile tab bar. Never solid peach.
- The sidebar holds the brand, the hospital name, the language switch (EN / हिं / मरा) and the signed-in person. These are **not** repeated in the top bar.
- Top bar: page title (26px). A small subtitle only where the date or session matters (Today, Chamber). Page-level primary action on the right (New patient, Add doctor, Add staff).

## 3. Colour and emphasis

- **One peach (primary) button per screen**, for the main action of that screen. Everything else is secondary (beige), tint, ghost or danger.
- Selected chips, segments and options: a 2px `strong` border (option cards fill with `selected-fill`, as on mobile). Never filled peach.
- Add buttons ("Add Session", "Add Someone on This Number"): white with a solid `strong` border.
- Doctor colours, used for the specialty icon and the chamber pill, everywhere (Today, TV, Doctors, Staff):
  - Dr. Rajesh Varma, General Medicine, Chamber 101: sky, stethoscope
  - Dr. Sunita Kulkarni, Pediatrics, Chamber 104: rose, baby
  - Dr. Amit Verma, Orthopedics, Chamber 108: butter, bone
- Status: Live = mint, Paused / Waiting / New time = butter, Priority / Cancelled = rose, Not arrived / Starts = neutral, Done = mint.
- Web-only tokens (defined in `components/web.css` `:root`; there is no hover or side panel on mobile):

  | Token | Value | Use |
  | --- | --- | --- |
  | `row-hover` | #FFFBF7 | Row hover (token, patient, staff rows); fill of the dashed "add" tile |
  | `outline-soft` | #E3C6AF | Border of small row buttons, dashed "add" tiles and guard notes |
  | `panel-muted` | #8A6550 | Muted text on the sign-in / register brand panel and its vertical steps |

## 4. Type

- Headings: 26 (page and detail titles), 20 (dialogs, drawers, side panels), 17 (card headings). No other heading sizes.
- Minimum text size 13px in English. Only the "TOKEN" label inside a token stub may be 11px. Hindi and Marathi never go below 14px (`DESIGN.md` §3a).
- Title Case for screen, dialog and drawer titles and all buttons ("Book Appointment", "Add Someone on This Number"). Sentence case for section headings, labels and body text.
- Hindi and Marathi follow `DESIGN.md` §3a. Checked on Today (हिंदी) and Patients (मराठी): no overflow at 1440. The tightest label is "फिर शुरू करें" (Resume).

## 5. Lists

- **Search sits on the list it searches**, not in the top bar. `/` focuses it.
- Filter chips under the search, with counts.
- Token rows: token stub · line 1 patient name + age/sex · line 2 one doctor pill (`101 · Dr. Rajesh Varma`, in the doctor's colour) · status badge · one action · ⋯ menu.
- Today's list is one list in desk order: in chamber, next, waiting (priority first), not arrived, done (faded). Future dates are grouped by doctor.
- Next in line on chamber cards: token stubs with a thin divider between entries. Priority = rose stub + a rose badge with a star and the word "Priority" (`.pstar`, 13px 600, `rose-ink`, no wrapping); the name truncates before the badge does. Never colour or icon alone (9 Nov 2026, matching mobile's clinical-warning rule).

## 6. Dates and wording

- Dates: `Fri, 6 Nov`. Date chips: `Today 6 Nov`, `Mon 9 Nov`.
- Staff screens say **Paused**; the waiting-room TV says **On break · back 10:50**.
- A session that hasn't started: **Starts 11:00**, everywhere.
- Token numbers never use "#".

## 7. Waiting-room TV

- No sidebar or controls. One column per chamber (1–4 fit; 5+ page every 15 s).
- Names as first name + last initial ("Ramesh P."). Priority shown only by the rose stub, never the word.
- Language rotates every 20 s unless fixed in Settings → Waiting-room TV.
- Now calling: a 6-second banner with the chime; reduced motion = appears without animation.
- Offline: butter footer "Reconnecting…" with the last update time; the board stays visible.

## 8. Saving

- Detail panels show Save / Discard only after something changes.
- Settings: a sticky bar at the bottom, "2 unsaved changes · Discard · Save Changes", and a dot on the tab.

## 9. Sample data (keep consistent)

- Hospital: **CareWell Health Centre**, 42 Senapati Bapat Road, Pune 411004, ID **CW-PUN-8492**.
- Signed-in admin: **Anil Shinde** (AS). Owner: Dr. Rajesh Varma.
- Invited doctor: Dr. Ananya Sharma (pending, invite code AR8L-41KP).
- Patients include Ramesh Patil (54 M, ID K7M2-X9QA, Token 14), Sunita Patil (49 F), Aarav Patil (6 M), Fatima Begum (68 F, priority), Shobha Kale, Vikas More, Priya Nair, Anand Desai. Chamber 104 (Pediatrics) has children only.
