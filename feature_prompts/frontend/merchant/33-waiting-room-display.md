# 33 · Waiting-room display

Status: pending (user, 15 Nov: keep this plan pending; the drafts are not approved yet)
Scope: frontend (merchant), with a backend change

> **Review and revisit before implementing (user, 15 Nov).** This plan and its drafts were set aside on purpose. Before building, go through it again with the user: the decisions below, the drafts and their review, and anything that changed in the app since (Today, the queue, `display_board`). Rewrite the plan from what still holds, then get approval. Do not build from this file as it stands.

Today `/(display)/[hospital]` is a placeholder ("This screen is coming soon"). This plan builds the waiting-room TV board. When it resumes, start at step 4 of the workflow: ask the user to approve the drafts, then write the full plan below.

## Decided so far (user, 15 Nov)

- **Design:** 09's layout with W06's extras, and **no patient names** (the privacy rule in `docs/architecture.md`).
  - One column per doctor:
    - the doctor tile, name and specialty;
    - NOW SERVING (token stub), On break, or Starts at with the part;
    - the chamber pill;
    - "Next in queue" with the next three tokens (priority as a rose stub, no word) and "N waiting" on the same line.
  - The header shows the hospital, a passive language indicator (EN · हिंदी · मराठी), Live and the clock.
  - A one-line footer in the language showing.
- **Language:** the whole board rotates EN → हिंदी → मराठी every 20 s. Token digits are Devanagari in Hindi and Marathi; times and chamber numbers stay Latin. Devanagari leading (1.5×) applies to words only, never the token digits.
- **Now calling:** a 6 s card over the dimmed board ("Token N → Please go to Chamber X · Dr. Y"), with a chime. Several calls queue one after another. The board behind already shows the called token as NOW SERVING.
- **Offline:** the board stays. The header pill becomes butter "Reconnecting…", and the footer turns butter with "Showing the last update from HH:MM. Ask at the front desk if your number was called."
- **Five or more doctors:** pages of up to four columns every 15 s, with a page indicator.
- **Motion:**
  - On a NOW change, the column flashes once (1.2 s) and the number crossfades (250 ms), with the chime on the same frame.
  - The card enters in 250 ms (fade + scale from 0.96) and leaves in 200 ms.
  - Language changes crossfade in 300 ms with no layout shift.
  - Reduced motion: fades only.
- **Size:** 1280 × 720 (16:9), scaling to 1920 × 1080. TV minimum text sizes (DESIGN.md) are kept.
- **Devices:** a TV browser (the web build) **and** an Android TV box or tablet in landscape.
- **Dependencies (user approved):** `expo-audio` (chime, a small sound file of about 20 KB), `expo-keep-awake`, and `expo-screen-orientation` (landscape on the display route only; the app stays portrait). Install with `npx expo install`. Android needs a development build.
- **Server:** `display_board` also returns the chamber, specialty, the doctor's local name, the session part and a priority flag per next token. Still no patient names or IDs.

## Drafts

- **Review page**, with an Emil Kowalski and Apple review table (six changes made) and the motion spec: https://claude.ai/code/artifact/3139096f-6568-49ae-8c58-68eb3a58ea92
- The drafts were built from `design/merchant-mobile/01 Screens/09_public_display/code.html` (board in English and Hindi, Now calling, offline). When approved, they become design screens 09 (updated), 09b (Hindi), 09c (Now calling) and 09d (offline).

## Still to decide when it resumes

- Approval of the drafts, or changes.
- Whether Hospital Settings gets a "Waiting-room TV" section (fixed language instead of rotation). W06 mentions it; out of scope unless asked.
