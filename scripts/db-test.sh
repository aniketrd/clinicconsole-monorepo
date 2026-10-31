#!/usr/bin/env bash
# Runs supabase/tests against the database in SUPABASE_DB_URL (dev only, never production).
# Each test file runs in a transaction that is rolled back. Race tests need two real
# connections, so they commit fixtures and remove them at the end.
# Usage: scripts/db-test.sh [test file...]
set -uo pipefail
cd "$(dirname "$0")/.."

if [ -z "${SUPABASE_DB_URL:-}" ] && [ -f .env ]; then
  set -a; . ./.env; set +a
fi
if [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "Set SUPABASE_DB_URL (see .env.example)." >&2
  exit 2
fi

export PGOPTIONS="-c client_min_messages=warning"
export PGSSLMODE="${PGSSLMODE:-require}"
psql_run() { psql "$SUPABASE_DB_URL" -qXAt "$@"; }
failed=0

# Stop at the first failed connection: repeated bad logins trip the pooler's circuit breaker.
if ! connect_error=$(psql_run -c "select 1" 2>&1 >/dev/null); then
  echo "Can't connect with SUPABASE_DB_URL:" >&2
  echo "$connect_error" >&2
  exit 2
fi

files=("$@")
if [ ${#files[@]} -eq 0 ]; then files=(supabase/tests/0*.sql); fi

for file in "${files[@]}"; do
  output=$(psql_run -f "$file" 2>&1)
  pass=$(grep -c '^ok ' <<<"$output")
  fail=$(grep -c '^not ok ' <<<"$output")
  errors=$(grep -cE '^psql:.*ERROR' <<<"$output")
  echo "$(basename "$file"): $pass passed, $fail failed, $errors errors"
  if [ "$fail" -gt 0 ] || [ "$errors" -gt 0 ] || [ "$pass" -eq 0 ]; then
    failed=1
    grep -E -A3 '^not ok |^psql:.*ERROR' <<<"$output" | grep -v '^ok ' | head -40
  fi
done

[ "$#" -gt 0 ] && exit "$failed"

# Race tests: $2 runs inside a transaction held open while $3 starts.
as() { echo "select tests.as_key('$1', format(\$q\$$2\$q\$));"; }
sqlval() { psql_run -c "$1" | tail -1; }
check() {
  if [ "$2" = "$3" ]; then echo "ok - $1"; else echo "not ok - $1 (got '$2', want '$3')"; failed=1; fi
}
race() {
  : > "$tmp/a"
  psql_run -c "begin" -c "$1" -c "select pg_sleep(1.2)" -c "commit" > "$tmp/a" 2>/dev/null &
  # The first result means the transaction holds its locks; network delay can't reorder the two.
  for _ in $(seq 1 200); do
    [ -s "$tmp/a" ] && break
    sleep 0.05
  done
  b=$(psql_run -c "$2" 2>/dev/null | tail -1)
  wait
  a=$(head -1 "$tmp/a")
}

tmp=$(mktemp -d)
psql_run -f supabase/tests/races.sql > "$tmp/setup" 2>&1
if grep -q 'ERROR' "$tmp/setup"; then
  grep 'ERROR' "$tmp/setup" | head
  psql_run -f supabase/tests/races_teardown.sql >/dev/null 2>&1
  exit 1
fi

echo "races:"
id() { sqlval "select tests.id('$1')"; }

book="select (public.book_appointment('$(id s_full)', '%s', gen_random_uuid())).token"
race "select tests.as_key('staff', \$q\$$(printf "$book" "$(id p_5)")\$q\$)" \
     "select tests.as_key('admin', \$q\$$(printf "$book" "$(id p_6)")\$q\$)"
check "parallel bookings for the last place: one succeeds" "$a" "1"
check "parallel bookings for the last place: one is full" "$b" "session_full"

req=$(sqlval "select gen_random_uuid()")
hosp="select (public.create_hospital('Race Clinic', 'Pune', '9876543210', false, '$req')).id"
race "select tests.as_key('owner', \$q\$$hosp\$q\$)" "select tests.as_key('owner', \$q\$$hosp\$q\$)"
check "two create_hospital calls with one request id return one hospital" "$a" "$b"
check "and only one row exists" "$(sqlval "select count(*) from public.hospitals where client_request_id = '$req'")" "1"

done_sql="select (public.mark_done('$(id a_done)')).status"
race "select tests.as_key('staff', \$q\$$done_sql\$q\$)" "select tests.as_key('doctor', \$q\$$done_sql\$q\$)"
check "two people press Done: one succeeds" "$a" "completed"
check "two people press Done: the other gets status_changed" "$b" "status_changed"

ci="select (public.check_in('$(id a_checkin)')).status"
race "select tests.as_key('staff', \$q\$$ci\$q\$)" "select tests.as_key('admin', \$q\$$ci\$q\$)"
check "two people press Check in: one succeeds" "$a" "checked_in"
check "two people press Check in: the other gets status_changed" "$b" "status_changed"

race "select tests.as_key('staff', \$q\$select (public.book_appointment('$(id s_one)', '$(id p_7)', gen_random_uuid())).status\$q\$)" \
     "select tests.as_key('staff', \$q\$select (public.patient_archive('$(id p_7)', 'test')).is_archived\$q\$)"
check "archive during a booking: the booking wins" "$b" "patient_has_active_appointment"
race "select tests.as_key('staff', \$q\$select (public.patient_archive('$(id p_8)', 'test')).is_archived\$q\$)" \
     "select tests.as_key('staff', \$q\$select (public.book_appointment('$(id s_one)', '$(id p_8)', gen_random_uuid())).status\$q\$)"
check "booking during an archive: the archive wins" "$b" "patient_archived"
check "never an archived patient with an active booking" "$(sqlval "select count(*) from public.appointments a join public.patients p on p.id = a.patient_id where p.is_archived and a.status in ('booked', 'checked_in', 'in_consultation', 'skipped')")" "0"

race "select tests.as_key('staff', \$q\$select (public.book_appointment('$(id s_kept)', '$(id p_9)', gen_random_uuid())).status\$q\$)" \
     "select tests.as_key('admin', \$q\$select (public.block_save('$(id d2)', '{1,2,3,4,5,6,7}'::smallint[], '15:30'::time, '16:30'::time, null, null, '$(id block)')).id\$q\$)"
check "weekly-block change during a booking: the booked session is kept" "$(sqlval "select status || ' ' || start_time from public.sessions where id = '$(id s_kept)'")" "scheduled 15:00:00"

race "select tests.as_key('staff', \$q\$select (public.reschedule_appointment('$(id a_ab)', '$(id s_two)', gen_random_uuid())).status\$q\$)" \
     "select tests.as_key('admin', \$q\$select (public.reschedule_appointment('$(id a_ba)', '$(id s_one)', gen_random_uuid())).status\$q\$)"
check "reschedule A to B and B to A: first finishes" "$a" "booked"
if [ "$b" = "booked" ] || [ "$b" = "busy" ]; then check "and the second finishes or gets busy, no deadlock" ok ok; else check "and the second finishes or gets busy" "$b" "booked"; fi

race "select tests.as_key('owner', \$q\$select (public.member_set_role('$(id m_admin)', 'staff')).role\$q\$)" \
     "select tests.as_key('admin', \$q\$select (public.member_set_role('$(id m_owner)', 'staff')).role\$q\$)"
check "two owners demote each other: one owner always remains" "$(sqlval "select count(*) from public.hospital_members where hospital_id = '$(id a)' and role = 'owner' and status = 'active'")" "1"
if [ "$b" = "staff" ]; then check "and the second demotion is refused" "$b" "refused"; else echo "ok - and the second demotion is refused ($b)"; fi

psql_run -f supabase/tests/races_teardown.sql > "$tmp/teardown" 2>&1 || { cat "$tmp/teardown"; failed=1; }
rm -rf "$tmp"

if [ "$failed" -eq 0 ]; then echo "All tests passed."; else echo "Some tests failed."; fi
exit "$failed"
