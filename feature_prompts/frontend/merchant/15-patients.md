# 15 · Patients

Status: approved
Scope: frontend (merchant), with one small backend change

## Goal

Owners, admins, staff and doctors use the Patients tab to:
- find a patient by phone number or Patient ID;
- see the patient's details, visits and the others on that number;
- register a new patient with full details;
- edit a patient.

On a new patient or a name or phone change, the server's duplicate check catches a similar name on the same number before a second record is made.

## Decisions

**Design and scope**
- **Screens:** 11, 11b, 11c, 19, 19b, 19c and 19d in `design/merchant-mobile/01 Screens/`, approved 13 Nov 2026 after these changes (user):
  - 11 lists the **first 20 patients A–Z**, not recent ones.
  - 11b rows show **Last visit** instead of repeating the searched phone.
  - **Allergies are left out** everywhere. The idea is in `docs/feature-ideas.md`, and the `patients.allergies` column stays unused.
  - **Blood group chips** are A+, A−, AB+, AB−, B+, B−, O+, O−, then Not known.
  - 19 opens Edit Patient by tapping the patient card (chevron), the same as Doctor (20). The card holds the phone, address, date of birth and emergency contact. There is no separate Edit button.
  - **Add Someone on This Number** stays on both 11b and 19.
- **Book** (rows on 11, 11b and 19, and the main button on 19) opens `/coming-soon` until the booking plan connects it to New Booking (12).
- **All four working roles** have the Patients tab: owner, admin, staff and doctor. All can register and edit (`private.staff_roles()`). Display has no access.

**Search (11, 11b, 11c)**
- **One box for phone or Patient ID.**
  - Digits are converted to Latin as they're typed. Spaces, `+`, `-`, `(` and `)` are dropped.
  - A leading `+91`, `91` or `0` on a 10-digit number is stripped, as `find_patients` does.
  - A 10-digit phone starting 6–9 searches that number.
  - 8 letters or digits (dash optional, any case) search a Patient ID.
  - Anything shorter keeps the A–Z list showing. Anything else that is complete shows a caption: "Type all 10 digits of the phone, or the 8-character Patient ID."
  - Search runs when the input becomes complete; no button.
- **Keyboard:** the default keyboard with `autoCapitalize="characters"` and no autocorrect. The one-tap keypad switch from flow F5 comes later (Out of scope).
- **11b** lists the people on that number: header "On 98220 44109" and "N people". The Add button opens 19b with the phone filled in.
- **11c, phone search with no match:** beige Notice "No one on {phone}" and the New Patient add button (phone filled in).
- **11c, Patient ID search with no match:** "No patient with ID {id}". The body asks to check the ID; no add button, because there is no phone to fill in. This is the only variant not drawn: it uses the same Notice.
- **Header count:** "{n} registered" counts patients who aren't archived (`count: 'exact', head: true`). Latin digits with thousands separators.

**Reads**
The app reads tables under the existing row rules. No new read functions.
- **Patients A–Z:** `patients`, not archived, ordered by `full_name`, limit 20.
- **Others on this number:** `patients` with the same phone, not archived, other than this patient.
- **Visits on 19:** `appointments` with `sessions(session_date, start_time, block:schedule_blocks(name))` and `doctors(full_name)`.
  - Newest session date first, limit 20.
  - Row: TokenStub, "Fri, 13 Nov · Morning" (part from the block code; time label if no block), "Dr. Name", "· Follow-up" when `follow_up_of_id` is set, and the status Badge.
  - Visit rows aren't tappable until Booking detail (10) is built.
- **Last visit** means the latest session date on or before today with status `completed`. On 11b it's one query over the listed patients' completed appointments, taking the newest per patient. A patient with no visits shows "No visits yet".
- **Patient data is never saved on the phone:** no `meta.persist`.
- **No live channel.** Lists refetch on focus and after a save, with pull to refresh on 11 and 19.

**Forms (19b, 19c)**
- react-hook-form and zod, shared by New and Edit.
- **Fields sent to `patient_create` / `patient_update`:**
  - `full_name`, `phone`, `gender` (`male`/`female`/`other`);
  - `age_years` **or** `dob`, never both. Picking a date of birth clears the age, and typing an age clears the date. The picker is the DateTimePicker in our look; dates can't be in the future.
  - `address_line`, `city`, `pin` (6 digits);
  - `guardian_name` and `guardian_relation`;
  - `blood_group`;
  - `emergency_name` and `emergency_phone`.
- **Guardian section:**
  - Required when the age is under 18. The relation is a code: `mother`, `father` or `other`.
  - At 18 or over it collapses to the note card "Only needed for patients under 18" (19c), and its values are sent as `null`.
- **Codes and display:**
  - Blood group is stored as a code: `A+` … `O-` (ASCII minus), or `not_known`. The UI shows `−`.
  - `preferred_language` stays at the server default (`en`); it's not on the design.
  - The emergency contact is one name field; the design's "Sunita Patil · Wife" is typed text.
- **Validation** mirrors the server: a name is required (at most 120 characters); phones are 10 digits starting 6–9; PIN is 6 digits; age is 0–130. Server error codes map to field errors (`required:<field>`, `invalid_dob`, `invalid_age`, `guardian_required`, `duplicate_patient`, `invalid_value:<field>`) through `error-message.ts`.
- **Save results:**
  - `{ patient, existing: false }`: replace with 19 for the new patient.
  - `{ patient, existing: true }`: the same phone and name already exist. Replace with that patient's 19 and show the toast "Already registered".
  - `{ possible_duplicates }`: show the 19d butter section above the dock. Each match card opens that patient's 19. The primary becomes **Save as New Patient**, which sends `p_confirm_new: true`. Changing the name or phone hides the section again.
  - Edit uses the same flow: `patient_update` checks only when the name or phone changed.
- **Buttons and leaving:**
  - The dock has Save Patient (peach) and Discard (tonal). Discard goes back without saving.
  - Leaving with unsaved changes uses the same `beforeRemove` confirm sheet as Edit Doctor (20b), if that screen has one; otherwise Discard only.
  - Save is disabled with a spinner while saving.

**Backend (one migration)**
- `create or replace function private.possible_duplicates`, same signature. Its `last_visit` becomes the latest **completed** visit on or before today, matching the app's "Last visit".
- Add a test to `supabase/tests/04_patients.sql`.
- No table or grant changes.

**Seed (guarded block, demo hospital)**
- Patil family on `9822044109`: Ramesh (54 M), Sunita (49 F), Aarav (6 M, guardian Sunita, mother) and Kamla (78 F).
- Riya Patel (5 F) on the same number, so typing "Riya Patil" hits 19d.

**Routes**
The `patients` tab becomes a folder with a Stack (no header), so the tab bar stays.
- `/patients`: 11.
- `/patients/new?phone=`: 19b.
- `/patients/[patient]`: 19.
- `/patients/[patient]/edit`: 19c.

**Components**
- **New `PatientRow`** in `src/components/patient/`: PersonIcon tile, name, caption lines, and an optional Book `sm` add-style button with `HIT_SLOP`. Used on 11, 11b and 19.
- **Person group** comes from gender and age: under 13 is a child, 60 and over a senior, otherwise man or woman (`other` uses the man tile until designed). It lives in `patient-format.ts` with `formatPatientId` (`K7M2-X9QA`), `ageOf` (DOB, or the recorded age plus years since) and the "54 M" short label.
- Gender letters are translated: M/F/O in English, पु/स्त्री/अन्य in Hindi and Marathi. Native review is pending (plan 18).
- **Strings:** a `patients.*` namespace in en/hi/mr, plus enum labels for blood groups and guardian relations. `npm run i18n:check` passes.
- **No new tokens or icons.** The icons already in `icons.ts` are used: Search, CircleX, UserPlus, CalendarPlus, ChevronRight, Copy, Phone, MapPin, Cake, Siren, Droplet, TriangleAlert, Check and X. Any that are missing get one file each, the same way.

## Out of scope

- New Booking (12) and Booking detail (10). Book and visit rows wait for them.
- Allergies, archive or unarchive, merging patients, and preferred language.
- The phone-keypad/letters toggle on the search box.
- Searching on the session board (07) and in booking.
- Web layouts (W screens).

## Steps

### 1. Design housekeeping
- Screens are already in place. Update `design/merchant-mobile/01 Screens/index.html` (add 11b, 11c, 19d, and the screen count) and the DESIGN.md screens table, then copy both to `design/merchant-web/` as the web README says.
- Copy the new PNGs to `02 PNG/`.
- **Done when:** the index opens every Patients screen.

### 2. Backend
- Write the migration (`supabase migration new patient_last_visit`) with the `possible_duplicates` change.
- Add the seed block and the test.
- Run `supabase db push`, re-run the seed, and run `scripts/db-test.sh`.
- Regenerate `packages/db-types`.
- **Done when:** the tests pass and the demo hospital has the Patil family.

### 3. Data hooks and formatting
- `src/hooks/use-patients.ts`:
  - `usePatientCount`, `usePatientsAZ`, `usePatientSearch(query)` (calls `find_patients`, then the last-visit query), `usePatient(id)`, `usePatientVisits(id)` and `usePatientsOnPhone(phone, excludeId)`;
  - `useSavePatient`, a mutation over `patient_create` / `patient_update` that returns the three result shapes, invalidates `["patients", hospitalId]` and handles `p_confirm_new`.
- `src/components/patient/patient-format.ts` with unit-free helpers. Parse the search input in `parsePatientQuery(text) → { kind: 'phone' | 'id' | 'partial' | 'invalid', value }`.
- **Done when:** typecheck passes.

### 4. Patients tab (11, 11b, 11c)
- `patients/_layout.tsx` (Stack) and `patients/index.tsx`.
- Remove `(tabs)/patients.tsx`. The tab icon and title don't change.
- Tab header with the count aside; the search Input (focus border is the component's); then the states:
  - A–Z (skeleton rows while loading; error Card with Retry; empty "No patients yet" plus the + hint);
  - results;
  - no match (both variants);
  - incomplete caption.
- Fab (UserPlus) opens 19b with no phone.
- **Done when:** it matches 11, 11b and 11c in the simulator.

### 5. Patient (19)
- Inner header "Patient". The patient card is a `PressableScale` whose chevron opens 19c. It shows:
  - the PersonIcon (large);
  - name, "54 M · ID K7M2-X9QA" and the Blood badge (neutral, Droplet; hidden if empty or not_known);
  - the phone row with Copy (expo-clipboard, toast "Copied") and Call (`Linking.openURL('tel:…')`) icon buttons. These don't trigger the card press.
  - InfoList rows for address (line, city and PIN), date of birth (or "Age 54"), and emergency contact (hidden when empty).
- **Visits:** loading skeleton; "No visits yet" when empty.
- **Others on this number:** PatientRow list (hidden when empty), then Add Someone on This Number (phone filled in).
- **Dock:** Book (primary).
- Not found or no access: StatusScreen "This patient isn't available" with Back.
- **Done when:** it matches 19.

### 6. New and Edit Patient (19b, 19c, 19d)
- `src/components/patient/patient-form.tsx` is shared by `patients/new.tsx` and `patients/[patient]/edit.tsx`.
- The sections and fields follow the design.
  - 19c has the identity header (tile, name, "ID … · changes are logged").
  - 19b's top beige notice shows only when it was opened from a search with a phone ("No match for {phone} with this name…").
- Then the Save flow above, the duplicate section and the dock.
- **Done when:** it matches 19b, 19c and 19d, and every save result path works.

### 7. Check against the design and stress it
- Screenshot every screen in the simulator and compare it with its PNG. List and fix the differences.
- Run `break-ui` on 11, 19 and 19b: long names, Hindi and Marathi, 4-digit counts, a patient with no optional fields.
- Add the Patients pieces to `dev/gallery` (PatientRow).

## Verification

- `npm run lint`, `npm run typecheck` and `npm run i18n:check` pass. `scripts/db-test.sh` passes, including the new test.
- Simulator, signed in as `staff@demo.arogyasetu.test` (Today, Bookings, Patients):
  1. Patients shows "N registered" and 20 names A–Z.
  2. Type `9822044109`: 11b with the 5 people on that number, each with a last visit or "No visits yet". Clear it with ⓧ and the A–Z list returns.
  3. Type `9800000099`: 11c. New Patient opens 19b with the phone filled in.
  4. Type a seeded Patient ID in lower case without the dash: that one patient.
  5. Type `ZZZZZZZZ`: the "No patient with ID" notice.
  6. Open Ramesh Patil: card, details, Others (Sunita, Aarav, Kamla, Riya) and Book → coming soon. Copy shows "Copied".
  7. Tap the card: 19c. Change the city and save: back on 19 with the new city.
  8. From 11b, tap Add Someone on This Number. Enter Riya Patil, F, age 4, address, and guardian Sunita / Mother, then Save. The duplicate section shows Riya Patel; Save as New Patient creates Riya Patil and opens her 19.
  9. Repeat 8 with the exact name "Riya Patil": opens the existing record with "Already registered".
  10. Age 30: Guardian collapses to the note. Age 10 with no guardian: a field error under Guardian.
  11. Switch to Hindi and to Marathi: every string is translated and nothing clips.
- Signed in as `meera@` (doctor): the Patients tab works the same.
- **End to end:** register a patient from a search, find them again by phone and by Patient ID, edit them, and see the change on 19 and in 11's A–Z list.

## AGENTS.md updates

- **Flow decisions, patients:**
  - Patients tab: first 20 A–Z, search by phone (10 digits) or Patient ID (8 characters), no typed-name search.
  - 19's card opens Edit Patient.
  - "Last visit" is the latest completed visit.
  - Allergies are left out until a later release.
  - Book waits for booking.
- **Components:** add PatientRow.

## Design document updates

- **Status:** plan 15 done. Patients screens built.
- **Data reads table:** patient reads (A–Z, phone, visits, others on number) and the last-visit definition.
- **`possible_duplicates` change** in the backend section.
- **`Last checked against`** date.

## Result

Built on `plan-15-patients` (13 Nov 2026) in eight commits: designs, plan, backend, data hooks and strings, Patients tab, Patient, New/Edit with the duplicate check, gallery and docs.

- Backend: `possible_duplicates` counts only completed visits up to today; 2 new tests (`04_patients.sql` 61 passed); seed adds the Patil family and Riya Patel on 9822044109 with past visits.
- App: routes `/patients`, `/patients/new`, `/patients/[patient]`, `/patients/[patient]/edit`; `PatientRow`, `PatientIcon` `lg`, DateTimePicker `field`; `patients.*` strings in en/hi/mr.
- Checked in the simulator against 11, 11b, 11c, 19, 19b and 19c; 11b in Hindi, 19 in Marathi.
- Matches the design: the age field reads "54 years" at rest (digits while typing); the date-of-birth placeholder uses Input's colour.
- break-ui (`/dev/gallery?section=People%20and%20tiles&data=worst`): names wrap to 2 lines in rows, the 19d match and visit rows (similar names differ at the end); age 0 reads "<1"; English "Other" replaces "O"; the app header, Segmented and the row Book button cap at 1.3× text size. Still cut at the largest accessibility size: long captions, the search value and section titles (shared Input and section styles; later).
- Phone fields show plain digits as typed; more than 10 shows the error at once instead of cutting digits; a pasted +91 or 0 on a 10-digit number is dropped (the formatted value used to cut the last digit while typing).
- `/patients?q=` starts with a search (used for simulator checks; also usable by booking).

## Remaining

Saving, the duplicate check (19d) and the lower half of 19 need tapping and typing: the checklist is in `TODO.md` under Plan 15. Status stays approved until you report back.
