// Fails if a booking status list in apps/merchant/src/lib/booking-rules differs from its
// SQL twins, read from the latest migration that defines each one. Needs no database.
// Usage: node scripts/status-check.mjs (or npm run status:check)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");

const rules = read("apps/merchant/src/lib/booking-rules/booking-rules.ts");
const tsList = (name) => {
  const match = rules.match(new RegExp(`export const ${name}(?::[^=]*)? = \\[([^\\]]*)\\]`));
  if (!match) throw new Error(`${name} not found in booking-rules.ts`);
  return [...match[1].matchAll(/"([a-z_]+)"/g)].map((m) => m[1]);
};

// Each twin: a function (its latest definition) or an index, and the TS list it mirrors.
// Only status lists that include in_consultation are compared, so other lists in the same
// function (e.g. what can be cancelled) don't count.
const TWINS = [
  { list: "HOLDING", fn: "private.require_bookable" },
  { list: "HOLDING", fn: "public.get_doctor_openings" },
  { list: "ACTIVE", fn: "private.is_active_status" },
  { list: "ACTIVE", index: "appointments_one_active_idx" },
];

const dir = "supabase/migrations";
const migrations = readdirSync(join(root, dir)).filter((f) => f.endsWith(".sql")).sort();
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function latest(twin) {
  const start = twin.fn
    ? new RegExp(`create (or replace )?function ${escape(twin.fn)}\\(`)
    : new RegExp(`create unique index ${escape(twin.index)}\\b`);
  let found = null;
  for (const file of migrations) {
    const sql = read(join(dir, file));
    const at = sql.search(start);
    if (at < 0) continue;
    const end = twin.fn ? sql.indexOf("$$;", sql.indexOf("$$", at) + 2) : sql.indexOf(";", at);
    found = { file, body: sql.slice(at, end) };
  }
  return found;
}

let failed = 0;
for (const twin of TWINS) {
  const name = twin.fn ?? twin.index;
  const want = [...tsList(twin.list)].sort().join(",");
  const def = latest(twin);
  if (!def) {
    console.error(`✗ ${name}: not found in ${dir}`);
    failed += 1;
    continue;
  }
  const lists = [...def.body.matchAll(/in \(([^)]*)\)/g)]
    .map((m) => [...m[1].matchAll(/'([a-z_]+)'/g)].map((s) => s[1]))
    .filter((list) => list.includes("in_consultation"));
  if (lists.length === 0) {
    console.error(`✗ ${name} (${def.file}): no status list found`);
    failed += 1;
    continue;
  }
  const wrong = lists.filter((list) => [...list].sort().join(",") !== want);
  for (const list of wrong) {
    console.error(`✗ ${name} (${def.file}) has [${list.join(", ")}], ${twin.list} has [${tsList(twin.list).join(", ")}]`);
  }
  if (wrong.length) failed += 1;
  else console.log(`✓ ${twin.list} = ${name} (${def.file})`);
}
if (failed) process.exit(1);
