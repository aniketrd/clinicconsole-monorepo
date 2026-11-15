# 28 · The app follows your language, on any phone

Status: done
Scope: frontend (merchant), with a backend migration

Builds on plan 26 (Account's Language control) and plan 27. Branch `plan-28-language-follows-you`, made from `plan-27-eyebrow-headings`.

## Goal

When someone picks हिंदी or मराठी, the whole app follows it: every screen, sheet, picker and calendar. The choice is saved to their staff record, so the next time they sign in, on any phone, the app opens in their language.

## Decisions

From the user, 16 Nov:

- **No feature flags.** "Feature enabling" meant that the whole app follows the chosen language.
- **The language is saved per staff record**, as `hospital_members.app_language`. Someone at two hospitals can use a different language at each.
  - This adds a column to a table that already holds data. The user approved the schema change by choosing this option.
- **The language controls** (user, 16 Nov, review https://claude.ai/code/artifact/a64b61b3-9a36-44cc-a32b-7e71e65ed534):
  - Sign In (02) and Account (26, 26d) use the three-way switch (English | हिंदी | मराठी), as today.
  - The other screens before sign-in (Join, Accept, Register, Choose Hospital, Forgot password, Access removed, Invited back) use a header pill with the language icon, the short code and ⌄ (文A EN ⌄). It opens the language sheet (02e). The full name doesn't fit beside the brand at 390pt, so the pill keeps the code.
- **A person sets their language on the Account page**, and only there once signed in (user, 16 Nov). The EN▾ language pill comes off the signed-in tab headers (Today, Bookings, Patients, Staff, My Queue, Schedule); the avatar there opens Account. The pill stays only before sign-in (Sign In, Join, Register, Choose Hospital), where there is no Account yet.
- **Their saved language wins at sign-in.**
  - Before sign-in (Sign In, Join, Register, Choose Hospital), the EN▾ pill uses the phone's last choice, as today.
  - After sign-in, or after choosing a hospital, the app switches to that staff record's saved language.
  - The first time someone signs in (nothing saved yet), the phone's current choice becomes their saved language.

**What "the whole app" covers today:**
- **Strings:** complete in all three languages (`i18n:check`). The only Hindi and Marathi values that match English are IDs, placeholders and the version line, which is intended.
- **Gaps this plan fixes:**
  1. The choice lives only on the phone.
  2. The native date and time picker uses the phone's system locale instead of the app language.
  3. The web date picker and the gluestack `Calendar` have English month names, and the web picker has hard-coded "Cancel" and "Confirm".
- **Unchanged on purpose:** numbers keep the recorded digit rules. Tokens use Devanagari digits in Hindi and Marathi; dates and times use Latin digits, except that Marathi dates default to Devanagari; counts, fees, phone numbers and IDs stay Latin. Typed names stay as typed.

**Other defaults:**
- Changing the language on Account changes it at once on the phone and saves it to the staff record. If the save fails, the language still changes on the phone, and a toast says it couldn't be saved; the next change tries again.
- **Account's Language caption** changes from "For this phone" to "Saved for you at this hospital". Appearance stays "For this phone". This is a copy change on designs 26 and 26d.
- The display login (waiting-room TV) follows its saved language too.

## Out of scope

- Feature flags.
- New languages.
- A native-speaker review of the Hindi and Marathi text (launch readiness).
- Changing the digit rules.

## Steps

### 1. Design

- On 26 and 26d, change the Language caption to "Saved for you at this hospital".
- On the 13 pre-sign-in screens that draw the pill (02b, 02c, 02d, 03a, 03b, 04a, 04a2, 04b, 04c, 04d, 05a, 05b, 05b2), add the language icon before the code.
- Add 02e, the language sheet opened from the pill before sign-in. It's drawn over Join (05a): a centred LANGUAGE title with its icon, then English, हिंदी and मराठी as radio rows. Review: https://claude.ai/code/artifact/a64b61b3-9a36-44cc-a32b-7e71e65ed534. Sign In (02) keeps its three-way switch.
- Remove the EN▾ pill from the 22 signed-in designs that draw it: 06, 06b, 06c, 06d, 08, 08b, 08c, 08d, 08e, 08f, 11, 11b, 11c, 17b, 17c, 23, 23b, 28, 29, 29b, 29c and 29d. Auth screens (02 to 05) keep it.
- Re-render the PNGs, and update the README and DESIGN.md (Headers: "Tab screens: logo, brand and hospital, avatar"; Languages: set on Account only once signed in).
- Commit after the user approves.

### 2. Backend: migration `member_language`

- `alter table public.hospital_members add column app_language text check (app_language in ('en', 'hi', 'mr'))`. Nullable, meaning nothing is saved yet.
- `member_update_self` accepts `app_language`: one of `en`, `hi`, `mr`, otherwise `invalid_language`.
- `my_memberships()` also returns `app_language`. This means dropping and recreating it with the same body plus the column, and the same grants.
- Tests in `02_invites_staff.sql`:
  - a member saves `hi`
  - `xx` is refused with `invalid_language`
  - `my_memberships` returns the saved value
  - one member's language doesn't change their other membership
- Then push (`supabase db push --linked`; the user runs it if auto mode blocks it), run `scripts/db-test.sh`, and regenerate the types.

### 3. App: save and apply

- **`src/hooks/use-member-language.ts`**, used once in `src/app/(app)/_layout.tsx` once the member is ready:
  - If `member.app_language` is set and differs from `useLanguageStore`, call `setLanguage(member.app_language)`.
  - If it's empty, save the store's current language to the member (`member_update_self({ app_language })`), so first sign-in keeps the phone's choice.
  - Runs again whenever the chosen hospital changes.
- **`setAppLanguage(language)`** in the same file, used by Account's Language control and by the language sheet when signed in:
  - sets the store
  - calls `member_update_self({ app_language })`
  - invalidates `memberships`
  - on failure, shows the toast "Language changed on this phone only. Couldn't save it to your account."
- **`AppHeader`:** the auth pill gains the `Languages` icon before the code; the tab variant drops the pill (`LanguageSheet` is opened only from the auth header now, which sets the phone's language before sign-in).
- **Account:** the Language caption becomes `account.languageSaved`.

### 4. App: pickers and calendar

- **Native `DateTimePicker`:**
  - date mode passes `locale` from the app language (`en-IN`, `hi-IN`, `mr-IN`, through `intlLocale`, exported from `src/lib/format-date.ts`)
  - time mode keeps `en-GB` for 24-hour time
  - the trigger's own text uses `formatDate` and `formatTime` with the app language
- **Web `DateTimePicker` and `Calendar`:**
  - month names and the date label come from `Intl.DateTimeFormat` with the app locale
  - weekday initials do too, if the calendar shows them
  - "Cancel" and "Confirm" use `t("common.cancel")` and `t("common.confirm")`
- **Strings:** add `common.cancel`, `common.confirm`, `account.languageSaved` and the toast text, in all three languages.

### 5. Check, then docs

Run the Verification below. Then update:
- `docs/product-flows.md`: Roles and sign-in, the language rule
- `apps/merchant/AGENTS.md`: Languages
- the design doc
- the plan's Result
- `TODO.md`

## Verification

- `npm run lint`, `npm run typecheck`, `npm run i18n:check` and `scripts/db-test.sh` (with the race tests) pass.
- **Simulator, as `owner@`:**
  1. Set हिंदी in Account; the whole app changes. Tab headers have no EN▾ pill.
  2. Sign out. On Sign In, set the pill to English and sign in again: the app opens in हिंदी.
  3. Choose the other demo hospital: it opens in its own saved language, or the phone's choice if none is saved.
  4. Open a date picker in हिंदी: the month and day names are in Hindi.
- **Database:** `my_memberships` returns `app_language` after the change.
- **Flows** (in `TODO.md`): the same on a second phone; मराठी; a staff login; and the display login.

## AGENTS.md updates

- **`apps/merchant/AGENTS.md`, Languages:**
  - The app language is saved per staff record (`hospital_members.app_language`) and applied after sign-in or after choosing a hospital. Before sign-in, it's the phone's last choice.
  - Once signed in, the language is changed only on Account, through `setAppLanguage`. The EN▾ pill is for screens before sign-in only.
  - Pickers and calendars take the app locale from `intlLocale`.
- **`docs/product-flows.md`, Roles and sign-in:** the language rule above.

## Design document updates

- Tables: `hospital_members.app_language`.
- Public functions: `member_update_self` (`app_language`) and `my_memberships` (returns it).
- Status table: Account and hospital settings.
- `Last checked against`.

## Result

Built on 16 Nov 2026.

- **Design:** 02e (language sheet) added; the language pill gained its icon on 13 pre-sign-in screens and left 22 tab screens; Account's Language caption reads "Saved for you at this hospital".
- **Backend:** migration `20261116180000_member_language`, pushed to dev; types regenerated. `hospital_members.app_language`; `member_update_self` takes `app_language`; `my_memberships` returns it. 4 new checks in `02_invites_staff.sql` (one member's other memberships aren't tested: the value is per row by design).
- **App:** `useMemberLanguage` in the signed-in layout (applies the saved language whenever the record or its value changes, because memberships are cached for offline starts; saves the phone's choice on first sign-in) and `useSetAppLanguage` on Account (updates the cached memberships at once, then saves; a failure leaves the phone changed with a toast). The tab header has no language pill; the auth pill shows the language icon. Native picker locale and trigger, web picker label, Cancel/Confirm and placeholder, and the calendar's month names follow the app language.
- **Checked:** typecheck, lint (0 errors, same 25 warnings), i18n:check, `scripts/db-test.sh` with races. Simulator as owner: no pill on Today; Account caption; first start saved "en"; with "hi" saved on the record the app opened in Hindi on an English phone, and back. The demo record is restored to "en".
- **Found during the build:** the first version applied the saved language only once per record, so the cached value won at start-up; it now re-applies when the value changes.
