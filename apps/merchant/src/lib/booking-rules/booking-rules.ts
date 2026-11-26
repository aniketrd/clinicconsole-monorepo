// Booking status lists the app shares with the database. Change a list here and its SQL
// twins together: `npm run status:check` (scripts/status-check.mjs) fails when they differ.
import type { Database } from "@clinicconsole/db-types";

type Status = Database["public"]["Enums"]["appointment_status"];

// Holds a place in a session: counts toward its token limit and "booked" counts.
// SQL twins: private.require_bookable, public.get_doctor_openings.
export const HOLDING: Status[] = ["booked", "checked_in", "in_consultation", "skipped", "completed"];

// A live booking: at most one per patient per session.
// SQL twins: private.is_active_status and the appointments_one_active_idx index.
export const ACTIVE: Status[] = ["booked", "checked_in", "in_consultation", "skipped"];
