// Fails if any code the database can return has no translation, or if the
// language files don't match each other. Reads no secrets and needs no database.
// Usage: node scripts/i18n-check.mjs (or npm run i18n:check)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");

const LANGUAGES = ["en", "hi", "mr"];
const PREFIXES = new Set(["required", "too_long", "too_short", "invalid_value", "unknown_field"]);
const FIELD_PREFIXES = new Set(["required", "too_long", "too_short"]);
// Raised by the app, not the database.
const APP_ERRORS = ["network", "unknown"];

const locales = Object.fromEntries(
  LANGUAGES.map((language) => [language, JSON.parse(read(`apps/merchant/src/locales/${language}.json`))]),
);

function flatten(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" ? flatten(child, `${prefix}${key}.`) : [[`${prefix}${key}`, child]],
  );
}

const types = read("packages/db-types/src/database.types.ts");
const enumsBlock = types.slice(types.indexOf("export const Constants"));
const enums = [...enumsBlock.matchAll(/(\w+): \[([^\]]*)\]/g)].map(([, name, body]) => [
  name,
  [...body.matchAll(/"(\w+)"/g)].map(([, value]) => value),
]);

const sql = readdirSync(join(root, "supabase/migrations"))
  .sort()
  .map((file) => read(`supabase/migrations/${file}`))
  .join("\n");

const errors = new Set(APP_ERRORS);
const fields = new Set();
for (const [, code] of sql.matchAll(/private\.fail\('([a-z_:]+)'/g)) {
  const [prefix, field] = code.split(":");
  errors.add(prefix);
  if (field) fields.add(field);
}
for (const [, code] of sql.matchAll(/'error', '([a-z_]+)'/g)) errors.add(code);
for (const [, field] of sql.matchAll(/clean_text\([^;]*?, '([a-z_]+)', \d+/g)) fields.add(field);

const specialties = [
  ...sql.slice(sql.indexOf("insert into public.specialties")).split(";")[0].matchAll(/\('(\w+)', \d+\)/g),
].map(([, code]) => code);

const required = [
  ...enums.flatMap(([name, values]) => values.map((value) => `enums.${name}.${value}`)),
  ...specialties.map((code) => `specialties.${code}`),
  ...[...errors].map((code) => `errors.${code}`),
  ...[...fields].map((field) => `fields.${field}`),
];

const failures = [];
const flat = Object.fromEntries(LANGUAGES.map((language) => [language, Object.fromEntries(flatten(locales[language]))]));

for (const key of required) {
  for (const language of LANGUAGES) {
    if (!flat[language][key]) failures.push(`${language}: missing ${key}`);
  }
}

const placeholders = (text) => [...text.matchAll(/{{(\w+)}}/g)].map(([, name]) => name).sort().join();
for (const key of Object.keys(flat.en)) {
  for (const language of LANGUAGES.slice(1)) {
    const text = flat[language][key];
    if (text === undefined) failures.push(`${language}: missing ${key}`);
    else if (placeholders(text) !== placeholders(flat.en[key])) failures.push(`${language}: placeholders differ in ${key}`);
  }
}
for (const language of LANGUAGES.slice(1)) {
  for (const key of Object.keys(flat[language])) {
    if (flat.en[key] === undefined) failures.push(`${language}: extra key ${key}`);
  }
}
for (const code of PREFIXES) {
  if (!errors.has(code)) failures.push(`check script: ${code} is no longer raised`);
}
for (const code of FIELD_PREFIXES) {
  if (!flat.en[`errors.${code}`]?.includes("{{field}}")) failures.push(`en: errors.${code} needs {{field}}`);
}
if (enums.length === 0 || specialties.length === 0 || errors.size < 10) {
  failures.push("check script: found too few codes, so a pattern has stopped matching");
}

for (const failure of [...new Set(failures)]) console.error(failure);
console.log(
  `${required.length} required keys, ${Object.keys(flat.en).length} English keys, ${failures.length ? "failed" : "all languages complete"}.`,
);
process.exit(failures.length ? 1 : 0);
