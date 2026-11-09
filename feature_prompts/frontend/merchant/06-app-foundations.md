# 06 · App foundations

Status: done
Scope: frontend (merchant app), with one backend migration

## Goal

The app can talk to Supabase safely. A signed-in person lands in their hospital with the right tabs for their role, sees translated errors, follows live updates, and gets a clear offline state. Later features add screens on top and don't touch this plumbing. This plan builds no product screens: tabs show placeholders, and the real sign-in arrives in plan 07.

## Decisions

### Answers from the user (2026-10-31)

- **Own staff records:** add `my_memberships()`. Row rules and existing isolation tests stay as they are.
- **Offline data:** only non-patient data is saved on the phone (schedules, doctors, session summaries, tokens). Patient details stay in memory, so they show offline while the app is open but not after a restart. This narrows the design document's "cache saved on the phone".

### From the current docs (checked 2026-10-31)

- Expo's Supabase guide needs no URL polyfill and sets `detectSessionInUrl: false`.
- Its default session store, `expo-sqlite/localStorage`, is not encrypted, so it is not used for sessions. A session holds a refresh token, and these are shared reception phones.
- `expo-secure-store` sets no size limit, but some iOS versions refused values over about 2,048 bytes, so sessions are split into chunks. It doesn't support web.
- Realtime checks access when a channel joins and caches the result for the connection. Without a fresh JWT, the socket disconnects at expiry, so tokens must reach the socket after a refresh.
- No Supabase breaking change affects this plan. Clients need modern TLS from 10 November 2026; the app runs on current OS networking.

### Defaults picked

- **Sessions:** a chunked `expo-secure-store` adapter on iOS and Android, with `localStorage` in the browser and a no-op during server rendering.
- **Saved query data:** `expo-sqlite/kv-store`, with a persist filter that keeps only queries marked `meta: { persist: true }`. Patient queries are never marked. Nothing is saved unless a query opts in.
- **Writes:** one RPC wrapper. Mutations never auto-retry; only `client_request_id` calls may be retried, by the user.
- **Tab bar:** Expo Router's JS `Tabs` styled to sheet section 10, because `NativeTabs` can't match the flat 74 high bar. Tabs a role doesn't have use `href: null`.
- **Language:** the saved choice, else the device language if it is `hi` or `mr`, else `en`.
- **Hindi and Marathi text** is a draft until the native review in plan 18.
- **Translation check:** a plain script, `scripts/i18n-check.mjs`, so no test framework is added.
- **Gallery:** moves to a development-only route. A development-only sign-in form there lets us test the shell until plan 07. It holds no stored passwords and is excluded from production by `__DEV__`.
- **`my_memberships()`** is `security definer` because row rules hide deactivated records. Like `create_hospital`, it is a documented exception to starting with `require_role`: it needs only a signed-in user and returns only that user's rows.

### New dependencies (approving this plan approves them)

Installed with `npx expo install` from `apps/merchant`, at SDK-matched, pinned versions:

| Package | Why |
| --- | --- |
| `@supabase/supabase-js` | Backend client |
| `@tanstack/react-query`, `@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister` | Server data and saved cache |
| `zustand` | App state |
| `i18next`, `react-i18next` | Languages |
| `react-hook-form`, `@hookform/resolvers`, `zod` | Forms |
| `@shopify/flash-list` | Long lists |
| `expo-secure-store` | Session storage |
| `expo-sqlite` | Saved non-patient cache and preferences |
| `expo-localization` | Device language |
| `@react-native-community/netinfo` | Offline detection |

`@arogyasetu/db-types` is added to the app as `"*"`. FlashList and forms have no use until plans 08 and 11, but they are installed here to settle the stack once.

## Out of scope

Real Welcome, Sign in and Forgot password screens, and the auth gate's full flow (plan 07). Every product screen. Language picker UI (plan 07). Custom SMTP (plan 18).

## Steps

### 1. Migration: memberships and the rate limit

Run `supabase migration new memberships`, then write:

- `public.my_memberships()`, `stable`, `security definer`, `set search_path = ''`. Returns `member_id`, `hospital_id`, `hospital_name`, `hospital_city`, `role`, `member_status`, `hospital_status`, `last_seen_at` for `m.user_id = (select auth.uid())`, newest `last_seen_at` first, including deactivated members and closed hospitals. Reads as: no rows = no hospital yet; rows but none usable = removed.
- `revoke all ... from public, anon`, then `grant execute ... to authenticated, service_role`.
- `create or replace public.member_touch`, adding `perform private.hit('write', 120, interval '1 minute')` after the role check.

Tests:

- Add `my_memberships` to the stranger exclusion in `supabase/tests/01_isolation.sql`, because a stranger gets an empty list. The anon refusal test covers it unchanged.
- In `supabase/tests/02_invites_staff.sql`, add: a user sees only their own rows; a deactivated member gets their row with status `deactivated` while `hospital_members` stays empty for them; a display login gets its row with role `display`; a user with no hospital gets none; closed hospitals show status `closed`; the 121st `member_touch` in a minute gets `rate_limited`.

**You run:** `supabase db push`, `scripts/db-test.sh`, then the type generation command from `AGENTS.md`.

Done when all tests pass and `database.types.ts` includes `my_memberships`.

### 2. Install and configure

Install the table above. Add `@arogyasetu/db-types`. Add config plugins only where `npx expo install` or the docs require them. Run `npx expo-doctor`. Check each package's SDK 58 docs before use. **You confirm** `apps/merchant/.env` holds `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Claude can't read it.

Done when typecheck passes and the app still boots.

### 3. Supabase client

- `src/lib/session-storage.ts`: the chunked adapter (a chunk count key plus numbered keys, stale chunks removed on write, values restored in order).
- `src/lib/supabase.ts`: typed client using `Database`, `persistSession`, `autoRefreshToken`, `detectSessionInUrl: false`. A clear error if env vars are missing. Start and stop auto refresh with `AppState`, following the current supabase-js docs.

Done when a development sign-in survives an app restart.

### 4. Server data layer

- `src/lib/query-client.ts`: `QueryClient`, `onlineManager` wired to NetInfo, `focusManager` wired to `AppState`, the persister with the opt-in filter, and a version buster.
- `src/lib/clear-local-data.ts`: signs out, clears the query cache, the saved cache and stores. Used by every sign-out path.

Done when a marked query survives a restart, an unmarked one doesn't, and sign-out removes both.

### 5. RPC wrapper and errors

- `src/lib/rpc.ts`: typed `callRpc(name, args)` that throws `AppError` with `code`, `detail` and `isNetwork`. It reads the code from the PostgREST error message.
- `src/lib/error-message.ts`: code to translated text, including prefixed codes such as `required:<field>` and `too_long:<field>`, with a generic fallback.

Done when `session_full`, `required:phone` and a network failure each give the right text in all 3 languages.

### 6. Languages

- `src/lib/i18n.ts` and `src/locales/{en,hi,mr}.json`: common labels, every enum value, every specialty code, every error code.
- `src/stores/language-store.ts`: saved choice.
- `scripts/i18n-check.mjs`: reads `Constants` from `database.types.ts`, every `private.fail` code and specialty in `supabase/migrations`, then fails if any key is missing from a locale or a locale has keys the others lack.
- Add `"i18n:check"` to the root scripts.

Done when the script passes, and removing one Marathi key makes it fail.

### 7. Session and hospital context

- `src/stores/hospital-store.ts`: chosen hospital id, saved until sign-out.
- `src/hooks/use-memberships.ts`: reads `my_memberships`, marked for persistence since it holds no patient data.
- `src/hooks/use-current-member.ts`: returns the current hospital, role and status, refusing unusable memberships.
- Call `member_touch` once when a hospital is entered.

Done when a login with one hospital enters it directly and a user with two can be switched in the development form.

### 8. Live updates

`src/hooks/use-live-updates.ts`: takes a topic and query keys, joins a `{ private: true }` channel, invalidates those keys on every message, on rejoin and on return to the foreground, and leaves on unmount. Tokens reach Realtime after each refresh and on start (`supabase.realtime.setAuth`). Topic builders are in `src/lib/topics.ts`, so nothing else writes `h:<hospital>:...` by hand.

Done when a `check_in` run elsewhere refetches an open screen in under 3 seconds, and the socket keeps working after a token refresh.

### 9. App shell

- `src/app/_layout.tsx`: add QueryClient, i18n and online providers around the existing theme providers, keeping the splash until session and fonts are ready.
- `src/app/index.tsx`: redirect by state. Move the gallery to `src/app/dev/gallery.tsx` and add `src/app/dev/index.tsx` (development sign-in), both redirecting away unless `__DEV__`.
- `src/app/(app)/_layout.tsx` and `(app)/(tabs)/`: tabs for today, bookings, queue, schedule, patients and staff, shown by role as in plan 03. The header shows the hospital name and avatar. Each tab is a marked placeholder.
- `src/app/(display)/[hospital].tsx`: placeholder that a display login lands on.
- `src/components/system/`: offline banner, access removed, hospital suspended, error with retry. Each uses existing `Alert`, `Button`, `Text`, `Icon` and design tokens, and wording from locales. Any value with no token is listed here before use.

Done when each role's seeded login sees exactly its tabs, in light and dark, in all 3 languages.

## Verification

1. `npx tsc --noEmit` and `npx expo lint` pass; `npx expo-doctor` reports nothing new.
2. `scripts/db-test.sh` and `node scripts/realtime-check.mjs` pass; `npm run i18n:check` passes.
3. Sign in as each seeded role on the iOS simulator: owner and staff get Today, Bookings; doctor gets My queue; display goes straight to the display placeholder.
4. Deactivate a test member: on their next request they leave the app with the access-removed state, and `my_memberships` shows `deactivated`. A new login with no hospital is reported as having none.
5. Kill and reopen the app: the session and marked data remain, and no patient data is on disk (inspect the kv store).
6. Sign out: the session, caches and stored hospital are gone.
7. Airplane mode: the offline banner appears and a write shows the network message. Turning it off refetches.
8. Live: a change from `realtime-check.mjs` updates a test screen; backgrounding past a token refresh still receives updates.
9. Web production build still works, with no crash from native-only storage during server rendering.
10. A production bundle contains no `dev/` routes, and no service key appears in the app bundle.
11. Android: same checks if an emulator is available; otherwise reported as not checked.

## AGENTS.md updates

- Who owns what: remove "Most of this stack isn't installed yet"; note sessions in chunked SecureStore, and that saved query data is opt-in with `meta: { persist: true }`, never patient data.
- Backend: `my_memberships()` is a documented exception to starting with `require_role`.
- Commands: add `npm run i18n:check`.

## Design document updates

- Status table: App shell and sign-in plumbing.
- High-level design and Frontend architecture: installed layers, cache wording, frontend layers diagram.
- Backend: 45 public functions, `my_memberships()` in the table, the `member_touch` note removed.
- Security: own memberships. Risks: close the two rows and update the plan differences table.
- `Last checked against`.

## Result

Done 9 Nov 2026. The app connects to Supabase with sessions in chunked SecureStore, TanStack Query (non-patient data saved only when marked `meta: { persist: true }`), role-based tabs, translated errors, live updates and the offline, access-removed and suspended states.

- Live updates: `scripts/realtime-check.mjs` passed 16 of 16, and the Developer tools "refreshed" time moved on its own (11:27:25 → 11:32:26) in Expo Go on the iOS simulator. The script now books one demo patient when today has no booking, because the seed only books the day it runs.
- Offline: the banner appears with Wi-Fi off and clears when it returns.
- Access removed: with `staff@`'s membership deactivated, sign-in shows the No access screen.
- Suspended: with Sahyadri suspended, Home shows "This hospital is read-only for now. Contact support for help." Both changes were restored afterwards.
- Not checked: Android, and backgrounding past a token refresh.
- In Expo Go, open routes with `exp://127.0.0.1:8081/--/<route>`; the `arogyasetumerchantapp://` scheme only works in a development build.
