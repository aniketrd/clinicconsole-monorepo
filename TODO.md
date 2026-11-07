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
- [ ] Forgot password?, Register Hospital, Join with Invite Code and Contact us each open "coming soon"; Back returns to Sign In.

**Also**
- [ ] Email's return key moves to Password; Password's return key signs in.
- [ ] The eye icon shows and hides the password.
- [ ] Switching language updates every string.
- [ ] Hindi and Marathi copy reads naturally (`signIn` in `apps/merchant/src/locales/hi.json` and `mr.json`).
