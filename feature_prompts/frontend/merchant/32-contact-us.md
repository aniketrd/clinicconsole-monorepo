# 32 · Contact us

Status: done
Scope: frontend (merchant)

From the user, 15 Nov. Design 02f approved after an Emil Kowalski and Apple design review. Branch `plan-32-contact-us`, made from `main`. No backend change.

## Goal

"Contact us" opens a real screen instead of "coming soon". It shows Clinic Console support's email, phone and WhatsApp, which open the mail app, the phone or WhatsApp, plus support hours, a tip to mention the Hospital ID, and the app version. People reach it before sign-in (the footer link on every auth and onboarding screen) and after (the Contact us link at the bottom of Account).

## Decisions

All from the user, 15 Nov.

- **Content (02f):**
  - Title "Contact Us", then "Questions about signing in, your hospital or the app? Reach the Clinic Console team."
  - Support section (headset icon) with three rows, each with a tint tile and a strong icon, the label, the value, and an "opens outside" ↗ icon (never a chevron):
    - **Email** opens `mailto:`.
    - **Call** opens `tel:`.
    - **WhatsApp** opens `https://wa.me/<digits>`.
  - Hours section (clock icon): one row, "Mon–Sat, 9:00–19:00" with "We reply within a working day", and no tile.
  - A muted ⓘ line: "Tell us your Hospital ID if you have one. It helps us find you faster."
  - "Clinic Console Staff · version X" from `expo-constants`.
- **Placeholder details (user's choice):** the email, phone, WhatsApp number and hours live in one file, `src/lib/support.ts`, marked as placeholders. Replacing them before launch goes in `TODO.md`. The hours text is translated; the email and numbers stay Latin.
- **If an app can't open** (no mail app, or a simulator without a phone): copy the value and show a toast, "Copied: …".
- **Where it opens:**
  - Before sign-in: `/contact`, an auth-style screen (Back, the brand, the language pill), from the `ContactFooter` on `AuthScreen` and Sign In.
  - Signed in: `/account/contact`, under Account with the inner header "Contact Us" and no language pill (plan 28: the language changes only on Account), from Account's Contact us link. Both routes use one `ContactUs` component.
  - Contact us itself has no Contact us footer.
- **No motion** beyond press feedback.

## Out of scope

- The real support details (placeholders until launch).
- A message form, tickets or chat.
- Contact us in the web layout beyond what the app's web build shows.

## Steps

### 1. Design (done before planning)

- **02f** is drawn and approved: `design/merchant-mobile/01 Screens/02f_contact_us/` and `02 PNG/02f_contact_us.png`.
- Add to DESIGN.md:
  - a "Contact us screen" row: the content above, ↗ for rows that open another app, placeholder details.
  - 02f in the inventory, and a pointer from the Contact us footer row.
- Add 02f to the README (screen table, status line) and the index.

### 2. App

- **`src/lib/support.ts`:** `SUPPORT = { email, phone, whatsapp }` (placeholders, with a comment) and `supportLinks()` building the `mailto:`, `tel:` and `wa.me` URLs.
- **`src/components/system/contact-us.tsx`:** the content as above, built from `SectionHeading`, `Card`, rows in `PressableScale` (min-h 64, `HIT_SLOP` not needed), `Icon`, and `Text` variants.
  - Opening: `Linking.canOpenURL`, then `Linking.openURL`; otherwise `expo-clipboard` and a toast.
  - Props: `variant: "auth" | "inner"`. The auth variant uses `AuthScreen` without the footer; the inner variant uses `AppHeader variant="inner"`.
- **Routes:** `app/contact.tsx` (auth) and `app/(app)/account/contact.tsx` (inner).
- **Links:** `AuthScreen` and Sign In's `ContactFooter` go to `/contact`; Account's goes to `/account/contact`. Remove Contact us from `coming-soon.tsx`'s comment.
- **Strings** in en, hi and mr, under `contact.*`.

### 3. Check, then docs

- Run lint, typecheck and `i18n:check`.
- In the simulator, open `/contact` signed out and `/account/contact` signed in, and compare with 02f.
- Update product flows (Roles, sign-in and invites: Contact us), the design document's status, and `TODO.md` (replace the placeholders; tap each row on a phone).

## Verification

- ✅ Lint, typecheck and `i18n:check` pass.
- Sign In → Contact us opens 02f; Back returns to Sign In. The same from Join, Register and Choose Hospital.
- Signed in: Account → Contact us opens it with the inner header and no language pill.
- Tapping Email, Call and WhatsApp on a phone opens the mail app, the dialer and WhatsApp. On the simulator, Call copies the number with a toast.
- Hindi and Marathi: the copy fits; the email and numbers stay Latin.

## AGENTS.md updates

- `docs/product-flows.md`, Roles, sign-in and invites: Contact us (02f) opens from every auth screen's footer and from Account; support details are placeholders in `src/lib/support.ts` until launch.

## Design document updates

- `docs/architecture.md`: add the routes (`/contact`, `/account/contact`), the status and `Last checked against`.

## Result

Built 15 Nov 2026 on `plan-32-contact-us`.

- **Design:** 02f was drawn from 03a, reviewed against the Emil Kowalski and Apple guidance (↗ instead of a chevron for rows that open another app; no repeated clock tile on Hours) and approved. DESIGN.md, the README and the index are updated.
- **App:**
  - `components/system/contact-us.tsx` (auth and inner variants), `lib/support.ts` (placeholders), and the routes `/contact` and `/account/contact`.
  - The Contact us links on AuthScreen, Sign In and Account point there. AuthScreen gets a `footer` flag so Contact us has no footer of its own.
  - Strings in en, hi and mr.
- **Change after a second review of the built screens (user asked):** signed in, the Hospital ID tip names the hospital's ID (`useHospitalCode`) instead of asking whether they have one. It's information the app already has (Apple: don't make people do work the system can do).
- **Checked:**
  - Typecheck, lint (0 errors) and `i18n:check` pass.
  - The simulator shows both variants matching 02f.
  - Opening the apps, Hindi and Marathi, and the real details are in `TODO.md`.

