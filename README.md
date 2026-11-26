# Clinic Console

Hospital management for many hospitals. Each hospital is its own workspace; patients book a doctor's session and get a token, and every phone updates live. English, Hindi and Marathi.

## What's in this repo

| Folder | What |
|---|---|
| `apps/merchant` | Expo (SDK 58) app for hospital staff: owners, admins, doctors, reception and nurses |
| `packages/` | Shared code used by the apps |
| `supabase/` | Backend: database, access rules, server functions, live updates (added by plan 04) |
| `feature_prompts/` | Plans, by type of work: `product/`, `frontend/`, `backend/`, `architecture/` |
| `design/` | Design references, by app |

`AGENTS.md` holds every decision that is still true and how features are built.

## Get started

From the repo root:

```bash
npm install          # installs every workspace, one lockfile
npm run start        # starts the merchant app (Expo)
npm run ios          # opens it in the iOS simulator
npm run lint
npm run typecheck
```

Expo, EAS and gluestack commands run from `apps/merchant`:

```bash
cd apps/merchant
npx expo install <package>
npx expo-doctor
```

## Share a test build (Android)

Test builds are built in the cloud by EAS and shared as an installable APK link. No Play Store, Android Studio or Xcode needed.

- Expo project: [`@clinicconsole/clinic-console-app`](https://expo.dev/accounts/clinicconsole/projects/clinic-console-app)
- Profile: `preview` in `apps/merchant/eas.json` (internal distribution, `.apk`, version code bumps on every build)
- Supabase URL and publishable key come from the Expo `preview` environment, not from `.env` (it is gitignored, so EAS never sees it)

### Build a new version

```bash
cd apps/merchant
git status                                                   # commit first, so the build matches a commit
npx eas-cli@latest build --platform android --profile preview
# add --no-wait to get the terminal back; check progress with:
npx eas-cli@latest build:list --platform android --limit 3
```

A build takes about 20–30 minutes on the free plan (30 builds a month). When it finishes, open the build on the Expo project page → **Install** for the link and QR code, and send that to testers.

**Builds expire after 14 days.** Make a new build before the old link stops working.

### Change the Supabase keys

Editing `.env` alone does not reach EAS. Update the Expo environment, then rebuild:

```bash
cd apps/merchant
set -a; source .env; set +a
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --value "$EXPO_PUBLIC_SUPABASE_URL" --environment preview --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "$EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY" --environment preview --visibility sensitive
npx eas-cli@latest env:list --environment preview
```

Never put the Supabase `service_role` or secret key in an `EXPO_PUBLIC_` variable: it ends up inside the APK.

### What testers do

1. Open the install link on the Android phone (Chrome) and tap **Install**/**Download**.
2. If Android blocks it: **Settings → Allow from this source**. If Play Protect warns: **More details → Install anyway**.
3. Open Clinic Console and sign in with the test account they were given.

A new build installs over the old one. "App not installed" / "package conflicts" means a differently signed copy (such as a local dev build) is on the phone: uninstall it first. Testers share the dev Supabase project, so made-up patient details only.

### Good to know

- `.easignore` (repo root) keeps `design/`, `docs/`, `supabase/` and agent folders out of the upload (~11 MB instead of ~180 MB). It **replaces** `.gitignore` for EAS, so copy any `.gitignore` change into it.
- The Android keystore is stored by EAS (`npx eas-cli@latest credentials`). Every build is signed with it, which is what lets new builds install over old ones. Don't delete it.
- `patches/expo-modules-jsi+*.patch` (applied by `patch-package` on `npm install`) fixes a Swift compile error with Xcode 26.2/26.3 for local iOS builds. Remove it once an `expo-modules-jsi` release builds without it.
- Later: Google Play internal testing (up to 100 testers, automatic updates) uses a `production` build (`.aab`) and `npx eas-cli@latest submit -p android`.
