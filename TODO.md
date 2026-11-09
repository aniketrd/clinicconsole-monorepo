# To do

Open items that need you, across all plans. When one is done, tell Claude the result; Claude closes the plan and removes the item here.

## Plan 06 · App foundations: live-update check

Details: `## Remaining` in [06-app-foundations.md](feature_prompts/frontend/merchant/06-app-foundations.md).

- [ ] With the app on Developer tools, signed in as `staff@demo.arogyasetu.test`, note the "refreshed" time and run this from the repo root. Report the output and whether the time changed.
  `(set -a; . apps/merchant/.env; set +a; SUPABASE_URL=$EXPO_PUBLIC_SUPABASE_URL SUPABASE_PUBLISHABLE_KEY=$EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY node scripts/realtime-check.mjs)`
- [ ] On a device, see the removed and suspended states and the offline screen.

## Plan 07 · Sign In: manual tap-and-type check

Plan: [07-sign-in.md](feature_prompts/frontend/merchant/07-sign-in.md). Run on the simulator or a phone, signed out, with Metro running. Demo accounts and their password are on line 2 of `supabase/seed.sql`. Sign out between steps with the gear button (dev tools). Report what failed, or "all passed".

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
- [ ] `meera@…` (doctor): My queue.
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

- [ ] Sign in as `meera@`: Choose Hospital lists both with Doctor badges, Sahyadri selected. Tap Sunrise City Clinic, then Continue: My queue, header shows Sunrise City Clinic.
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
