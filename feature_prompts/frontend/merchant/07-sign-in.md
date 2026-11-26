# 07 · Sign in

Status: approved
Scope: frontend (merchant)

## Goal

A signed-out person opens the app and lands on the Sign In screen (design 02). They pick a language, sign in with email and password, and go on to the existing start gate (Today, My queue, display or the access-removed screen). If they untick "Remember this device", closing the app signs them out.

## Decisions

- Scope is screen 02 only (user, 7 Nov 2026). Choose Hospital (02b), Forgot password (03a/03b), Welcome and the rest of the F3 gate stay for later plans; the roadmap's plan 07 row is split, and this is the first part.
- Plan 06 stays open; its live-update check is easier to run once this screen exists (user, 7 Nov 2026).
- "Remember this device" is ticked by default. Unticked keeps the Supabase session in memory only, so it ends when the app closes. On the next start, the app also clears the saved query cache and chosen hospital that person left behind (user, 7 Nov 2026).
- Register Hospital, Join with Invite Code, Forgot password? and Contact us open a "coming soon" screen with a Back button. Plans 08, 09 and later replace them (user, 7 Nov 2026).
- Route: `src/app/sign-in.tsx`. `src/app/index.tsx` redirects `signed-out` there. The `no-hospital` and `choose-hospital` states keep today's fallback (dev tools in development, the placeholder in production).
- Sign-in calls `supabase.auth.signInWithPassword` directly. It is a Supabase Auth call, not a table write, so the "writes go through RPC" rule doesn't apply.
- Form: react-hook-form + zod (both installed). Email is trimmed and lower-cased; zod checks the format; password must not be empty. Errors are checked on submit, then again as the person types.
- Error messages: `invalid_credentials` → "Email or password is wrong."; `email_not_confirmed` → "Confirm your email first. Check your inbox for the link."; `over_request_rate_limit` and `over_email_send_rate_limit` → the existing `errors.rate_limited`; a network failure → `errors.network`; anything else → `errors.unknown`. The message shows in a rose `Notice` (word plus icon) above the Sign In button.
- While signing in, the button shows its spinner and the fields are disabled. After success the screen calls `router.replace("/")`, and the gate routes from there. The splash isn't shown again.
- The language switch writes `useLanguageStore`, the same store the rest of the app uses.
- Checkbox: add gluestack `checkbox` with the CLI. The design system has no checkbox, so it is styled from 02's `code.html` (below).
- Strings go under a new `signIn` namespace in `en`, `hi` and `mr`. Claude drafts the Hindi and Marathi; you review them at close-out.
- Dev tools (`/dev`) keep their own sign-in form for deep-link testing.

### Design (02 Sign In), from `code.html`

Top to bottom, 16px side gutter, `bg-background`, scrollable, safe-area aware:

1. **Header row:** right-aligned language switch (English, हिंदी, मराठी), with a 1.5px `border` line under it at 80% opacity, 14px vertical padding. The switch is a `Segmented` in a pill shape: `tonal` track, 48px tall, 4px padding, `rounded-full`; each segment is 40px tall, 14px side padding, `rounded-full`. Selected: white with a 1.5px `strong` ring and `strong` text. Unselected: `muted` text, weight 500.
2. **Brand block** (centred, 24px below the header, 8px gaps): `LogoMark` at 104px with 26px radius (needs a new `xl` size; the logo rule already gives 26px at 104px). 10px below it, `Wordmark` with "Clinic Console" in `strong` at 22/700 and the STAFF pill. Then the quote in `tagline` style, `muted`, centred, max width 290px.
3. **Fields** (24px below): "Email" label (`label`, 15/19 600), 8px gap, plain `Input` (min height 52, `shadow-rest`) with a Mail icon in `muted`. Email keyboard, no autocapitalise, autocomplete `email`. 16px gap. "Password" label, plain `Input` with a Lock icon, secure entry, and an Eye / EyeOff toggle on the right (44px touch target, label "Show password" / "Hide password").
4. **Options row** (14px below, space-between): checkbox 22px, 6px radius, filled `strong` with a white Check when ticked, and an empty white box with a `switch-off` border when not; then the label "Remember this device" (15px, `foreground`). On the right, "Forgot password?" as a link (`strong`, 600, 15px).
5. **Primary** (24px below): `Button variant="primary" size="auth"` (min height 56) with a LogIn icon and "Sign In".
6. **Divider row** (22px above, 14px below): a `border` line, "New to Clinic Console?" (`caption`, 14px, `muted`), another line.
7. **Secondary** (10px gap): two `Button variant="tonal"` (min height 52): Hospital icon + "Register Hospital", KeyRound icon + "Join with Invite Code".
8. **Footer** (24px below): divider, then `ContactFooter`.

Proposed values with no token (approve or map):

| Value | Where | Proposal |
| --- | --- | --- |
| 104px tile, 26px radius | Logo | `LogoMark size="xl"` (the logo rule) |
| 22px, 700, `strong` | Wordmark name on sign-in | `Wordmark size="auth"` using `page-title` weight; or add a `brand-auth` text style |
| 22px box, 6px radius | Checkbox | Fixed in the checkbox component |
| White (#FFF) check | On `strong` | Use `card` (#FFFFFF) |
| Pill segmented (48/40px, full radius) | Language switch | New `shape="pill"` prop on `Segmented` |
| Border at 80% | Header line | `border-border/80` |

Copy (English, from the design): Email · Password · Remember this device · Forgot password? · Sign In · New to Clinic Console? · Register Hospital · Join with Invite Code · “Every patient is an atithi. Manage their care from arrival to recovery.” · Contact us.

## Out of scope

- Choose Hospital (02b), Forgot password (03a/03b), Welcome, registration (08), invites (09).
- Biometric unlock, password managers beyond the platform autofill hints, and magic links.
- A real Contact us destination (no support address yet).

## Steps

### 1. Remember-device storage

In `src/lib/session-storage.ts`, add `setRememberDevice(remember: boolean)`. When `remember` is false, `setItem` keeps the value in an in-memory `Map` and removes any stored copy; `getItem` reads the map first; `removeItem` clears both. The flag defaults to true, so an existing stored session still restores. Store a `remember-device` marker in `savedStorage` (`"false"` while an unremembered session is live). At start-up, in `src/stores/auth-store.ts` before routing, if the marker is `"false"`: clear the persisted query cache and the chosen hospital (reuse the clear steps in `src/lib/clear-local-data.ts`, without the Supabase sign-out), then remove the marker. `signOutAndClear` also removes the marker.

Done when: signing in unremembered, killing the app and reopening lands on Sign In with no memberships cached; a remembered session still restores.

### 2. Components

- `npx gluestack-ui@latest add checkbox --path src/components/ui` from `apps/merchant`, then style it to the table above. Add it to the gallery.
- `LogoMark`: add `xl` (104px, `rounded-[26px]`). `Wordmark`: add the sign-in size.
- `Segmented`: add `shape="pill"`.
- `src/components/icons.ts`: add `LogIn`, `Mail`, `Eye`, `EyeOff`, `Hospital`, `KeyRound` (one file each).

Done when: the gallery shows the checkbox (on and off) and the pill switch in all three languages, and lint passes.

### 3. Strings

Add a `signIn` namespace to `src/locales/en.json`, `hi.json` and `mr.json`: labels, the quote, link and button text, show and hide password, the two new errors (`invalidCredentials`, `emailNotConfirmed`), and the email and password validation messages. Add `common.comingSoonTitle` if the placeholder needs a title. `npm run i18n:check` passes.

### 4. Sign In screen

Create `src/app/sign-in.tsx` to the design above. Use `ScrollView` with `keyboardShouldPersistTaps="handled"` and `automaticallyAdjustKeyboardInsets`, and move the focus from email to password with the return key ("next", then "go" submits). Text uses `Text`/`Heading` variants only. Map Supabase `AuthError.code` to the messages in Decisions. On submit: `setRememberDevice(remember)`, write the marker, sign in, then `router.replace("/")`. If a session already exists when the screen mounts, redirect to `/`.

Done when: wrong and right credentials behave as described, in all three languages.

### 5. Routing and placeholders

- `src/app/index.tsx`: `signed-out` → `<Redirect href="/sign-in" />`.
- Add `src/app/coming-soon.tsx`: a `StatusScreen` with `common.comingSoon` and a Back button (`router.back()`). The four links push it.
- Read the Expo Router v58 docs for `Redirect` and `router.replace` before writing this.

Done when: a signed-out start goes from the splash straight to Sign In, and each link opens the placeholder and comes back.

### 6. Design check

Load `emil-design-eng` and `apple-design`. Open `/sign-in` in the iOS simulator in English, Hindi and Marathi, take screenshots, and compare them with `design/merchant-mobile/02 PNG/02_sign_in.png`. Fix every difference and list what was estimated.

## Verification

1. `npx tsc --noEmit`, `npx expo lint` and `npm run i18n:check` pass.
2. Fresh install, no session: the splash hands off to Sign In.
3. Empty submit shows both field errors; a bad email shows the format error; a wrong password shows "Email or password is wrong." with an icon; airplane mode shows the network message.
4. Sign in as `staff@demo.arogyasetu.test`, remembered: lands on Today; kill and reopen → still Today.
5. Same, unticked: lands on Today; kill and reopen → Sign In, and `/dev` shows no memberships.
6. Sign in as the demo doctor → My queue; the display login → display screen.
7. Switch to हिंदी and मराठी: every string changes, no clipping at system text size 1.3×.
8. Each of the four links opens the coming-soon screen and Back returns.
9. Screenshots match the design (step 6).

## AGENTS.md updates

- Flow decisions: sign-in has "Remember this device"; unticked keeps the session in memory only and clears the person's cached data on the next start.
- Design system → Components: add Checkbox; `Segmented` has a pill shape for the language switch.

## Design document updates

- `docs/architecture.md`: the start-up flow gains the Sign In route and the remember-device storage; plan 07 status becomes "07 part 1 done (Sign In)".
- `design/merchant-mobile/04 Design Rules/DESIGN.md`: add the Checkbox to the component table and the pill language switch, with the values above once approved.

## Remaining

Steps 1–6 are built. Lint, typecheck and `i18n:check` pass. AGENTS.md, DESIGN.md and architecture.md are updated.

Checked by Claude (7 Nov 2026, iOS simulator, Expo Go):
- Cold start with no session: splash → Sign In; English matches design 02.
- Hindi and Marathi (language set in the app's saved storage, then cold start): every string switches, Devanagari fonts load, nothing clips.
- Start-up clearing: with `clinicconsole-forget-device` planted, a cold start removed the marker, reset the chosen hospital and emptied the saved query cache.

- Compact layout (user, 7 Nov 2026): the page overflowed a 852pt phone, more in Hindi and Marathi. When the full layout is taller than the screen, `sign-in.tsx` tightens gaps, and if that isn't enough hides the quote; the logo stays 104px (option C, user, 7 Nov 2026; recorded in DESIGN.md). The language switch was also made smaller (32px track, 24px pills, user, 7 Nov 2026).

Open:
- [ ] **You:** run the manual tap-and-type check in [TODO.md](../../../TODO.md) (Verification 3–6 and 8, plus the Hindi and Marathi copy). Claude can't tap here: no idb, Maestro or accessibility access.
- [ ] **Claude:** fix anything found, add `## Result`, set `Status: done` and remove the item from `TODO.md`.

- Notes: the gluestack checkbox template didn't typecheck; its icon wiring was simplified to match Input. The new `brand` text style (22/27 bold) carries the sign-in name.
