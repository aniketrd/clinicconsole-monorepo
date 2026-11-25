// Fails if a refresh after a save would miss the data it is meant to reload: each refresh
// key must match the cached keys below under TanStack's prefix rule. Needs no database.
// Usage: node --experimental-strip-types scripts/keys-check.mjs (or npm run keys:check)
import { partialMatchKey } from "@tanstack/query-core";

import * as keys from "../apps/merchant/src/lib/data-keys.ts";

const H = "hospital";
const day = "2026-11-24";
const cached = {
  booking: keys.bookingKey("b1"),
  bookings: keys.bookingsKey(H, day),
  todayBoard: keys.todayBoardKey(H, day),
  boardSession: keys.todayBoardSessionKey("s1"),
  doctorSessions: keys.doctorSessionsKey("d1", day, day),
  openings: keys.doctorOpeningsKey(H, day, day),
  patient: keys.patientKey("p1"),
  patientVisits: keys.patientVisitsKey("p1"),
  patientsAz: keys.patientsAzKey(H),
  doctorForMember: keys.doctorForMemberKey("m1"),
  sessionPatients: keys.sessionPatientsKey("s1"),
  staff: keys.staffKey(H),
};

// Each refresh list and the cached keys it must reach.
const CASES = [
  ["afterBookingSaveKeys", keys.afterBookingSaveKeys("p1"),
    ["booking", "bookings", "todayBoard", "doctorSessions", "openings", "patient", "patientVisits", "patientsAz"]],
  ["afterDoctorSaveKeys", keys.afterDoctorSaveKeys("d1"), ["doctorSessions", "doctorForMember", "sessionPatients", "staff"]],
  ["queue action refresh", [keys.todayBoardKey(undefined), keys.bookingKey(undefined), keys.bookingsKey(undefined)],
    ["todayBoard", "booking", "bookings"]],
  ["todayBoardKey(hospital)", [keys.todayBoardKey(H)], ["todayBoard"]],
  ["live: today topic", keys.keysForTopic(`h:${H}:today`), ["todayBoard", "bookings"]],
  ["live: session topic", keys.keysForTopic(`h:${H}:session:s1`), ["todayBoard", "boardSession"]],
];

let failed = 0;
for (const [name, refresh, targets] of CASES) {
  const missed = targets.filter((target) => !refresh.some((key) => partialMatchKey(cached[target], key)));
  for (const target of missed) console.error(`✗ ${name} misses ${target} ${JSON.stringify(cached[target])}`);
  if (missed.length === 0) console.log(`✓ ${name}`);
  failed += missed.length;
}
process.exit(failed ? 1 : 0);
