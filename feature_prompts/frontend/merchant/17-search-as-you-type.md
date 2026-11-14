# 17 · Search patients as you type, and FlashList for list screens

Status: approved
Scope: frontend (merchant), with one read function

## Goal

The patient search box filters as you type: by phone, by Patient ID, or by **name**. This applies on Patients (11), New Booking (12) and Bookings (28).

The three list screens (Patients, Bookings, Staff) move to FlashList, as AGENTS.md already says for long lists.

## Decisions

- **The rule changes (user, 14 Nov 2026).** Plan 03 said "names are never typed to search". The user chose to search names too.
  - Phone + name stays the patient's identity.
  - A complete phone number still lists everyone on it (11b), and a full Patient ID still finds that one patient.
  - AGENTS.md and the design document are updated to match.
- **When search starts:** from 2 letters, or 3 digits.
  - **Digits** match the start of the phone number. A leading +91 or 0 is dropped.
  - **Letters and digits** match the start of a Patient ID. The dash is optional and case doesn't matter.
  - **A name** matches anywhere in the name, ignoring case and extra spaces (`name_key`). It also matches by sound across scripts (`name_phonetic`), so रमेश finds Ramesh Patil.
  - Results are A–Z, up to 20, with a "Showing the first 20" caption when there are more.
- **One read function:** `public.search_patients(p_hospital uuid, p_query text)`.
  - Like `find_patients`, it runs as the caller under the row rules, refuses a hospital that isn't the caller's (`not_allowed`), and skips archived patients.
  - It cleans the query (Devanagari digits, spaces, `+`, `-`). It returns `setof public.patients`, ordered by name, at most 20.
  - **Indexes:** `pg_trgm` GIN indexes on `name_key` and `name_phonetic`, so "contains" stays fast as hospitals grow. `pg_trgm` is available on Supabase; it's enabled in the migration if missing.
  - Tests cover: phone prefix, ID prefix (any case, dash optional), a name part, Devanagari ↔ Latin, archived patients hidden, another hospital refused, the 20-row cap, and short queries (under 2 letters or 3 digits) returning nothing.
- **Patients (11):**
  - While typing, the list below shows the matches; an empty box shows the first 20 A–Z.
  - A full phone keeps 11b's "On {phone} · N people" header and Add Someone on This Number.
  - **No matches:** a name or partial number shows "No patients match"; a full phone keeps 11c's New Patient offer.
  - Rows show the phone line, as on 11.
- **New Booking (12):** the patient section uses the same search. Matches are radio cards; Add Someone appears only for a full phone.
- **Bookings (28):** the box filters the day's rows locally by phone start, Patient ID start or name. There's no server call, since the day is already loaded.
- **Typing speed:** the server search waits until typing pauses for 150 ms (user, 14 Nov; was 250). Results stay on screen while the next ones load.
- **Placeholder:** "Name, phone or Patient ID" in en, hi and mr.
- **FlashList, one rule for the app (user, 14 Nov 2026):**
  - **Rule:** a screen whose main content is a list of server data renders it with FlashList (`@shopify/flash-list` 2.3.2, already installed). Short, fixed choices inside forms keep plain rows: reasons, sessions, the doctor picker, and Visits and Others on a patient (capped at 20).
  - **Patients (11):** a FlashList whose header is the search box, the section heading and the notices, with pull to refresh and the Fab on top.
    - The empty box loads A–Z **20 at a time** as you scroll (`range` paging, `onEndReached`), so it no longer stops at 20. The "First 20" aside and the search hint are dropped.
    - Search results stay capped at 20 with a "Showing the first 20" caption.
  - **Bookings (28):** one FlashList over a flattened list of items.
    - The items are a session header, a booking row, and "Show all N".
    - Item types are given to FlashList (`getItemType`) so each one is recycled with its own kind.
    - The date strip, search box and doctor chips form the list header.
  - **Staff (23, 23b):** a FlashList of `StaffRow`s. The header holds the search, the Active/Pending switch and the filter chips.
  - **Unchanged:** looks and press feedback. Rows keep their own spacing, with gaps added as item separators.

## Out of scope

- Typo-tolerant search beyond the existing sound-alike key.
- Searching by booking code.

## Steps

1. **Migration** `search_patients`: the function, the trigram indexes and the tests. Apply it, run the tests, regenerate the types.
2. **Query parsing:** `parsePatientQuery` adds `name` and `prefix` kinds next to `phone` and `id`. `usePatientSearch` calls `search_patients` for prefix and name queries (after a 150 ms pause) and `find_patients` for a complete phone or ID.
3. **Patients (11):** new matching states, captions and strings.
4. **New Booking (12) and Bookings (28):** the same.
5. **FlashList:** Patients (11) with paging, Bookings (28) flattened, Staff (23). Screenshot each one, before and after, to show the look is unchanged.
6. **Check:** simulator checks with `?q=` (a name, Devanagari, a partial phone, a lower-case ID). Lint, typecheck and i18n pass.

## Verification

- `scripts/db-test.sh` passes, including the new tests. Lint, typecheck and i18n pass.
- **Patients:**
  - `?q=pat` lists the Patil family and Riya Patel.
  - `?q=रमेश` finds Ramesh Patil.
  - `?q=98220` lists everyone on numbers starting 98220.
  - `?q=c74y` finds Ramesh by Patient ID.
  - `?q=9822044109` shows the 11b header and Add Someone.
  - `?q=zzzz` shows "No patients match".
- **New Booking and Bookings:** a name filters the list.

## AGENTS.md updates

- **Who owns what, long lists:** add the rule: list screens use FlashList (Patients, Bookings, Staff); short choices inside forms stay as plain rows.
- **Flow decisions, patients:** replace "names are never typed to search" with: search by name (contains, sound-alike across scripts), phone start or Patient ID start, from 2 letters or 3 digits; phone + name stays the identity.

## Design document updates

- **Patients row:** the new search. **Public functions:** `search_patients`. **Status:** plan 17 done.

## Result

Built on `plan-17-search` (14 Nov 2026).

- **Backend:** `search_patients` (a role check, at most 20, A–Z). `pg_trgm` GIN indexes on `name_key` and `name_phonetic`; `text_pattern_ops` indexes for phone and Patient ID starts, confirmed used by the query planner (the database's collation stops plain indexes serving prefix searches). 11 new tests; `04_patients.sql` 72 passed.
- **App:**
  - `parsePatientQuery` now has `empty`, `short`, `phone` and `search`, plus `matchesPatientQuery` for the Bookings filter. `useDebounced` waits 150 ms.
  - Patients A–Z is an infinite query, 20 per page.
  - Patients, Bookings and Staff are FlashLists: header items in `ListHeaderComponent`, `keyExtractor`, `getItemType` on Bookings, memoized `renderItem` with `extraData`.
- **Recorded:** FlashList practices in AGENTS.md (Who owns what) and the design document (Frontend architecture, "Lists"), from the FlashList v2 docs.
- **Checked in the simulator:**
  - "pat": 6 matches, including Riya Patel (sound-alike);
  - "रमेश": Ramesh Iyer and Ramesh Patil;
  - "98220": everyone on numbers starting 98220;
  - "c74y": Ramesh Patil.
  - Staff, Patients A–Z and Bookings look unchanged on FlashList.
- **Not checked:** scrolling to load the next page of A–Z (the demo hospital has 26 patients, and I can't scroll the simulator), and typing in New Booking. Both are in TODO.md.
