# Clinic Console monorepo

Hospital management for many hospitals: the Expo merchant (hospital-side) app in `apps/merchant`, the Supabase backend in `supabase/`, and later a patient app.
Each hospital is its own workspace. A hospital signs up, then invites its doctors, nurses and reception staff, each with a role. Staff only ever see their own hospital’s patients, and the database enforces that.
Booking a doctor is the main feature. Patients book a particular doctor for a session on a chosen day and get a token number, instead of an exact time slot. Reception checks them in, and the doctor taps “call next” to see patients in token order. Every phone updates live. Exact time slots come later.
It works in English, Hindi and Marathi, with more Indian languages planned.

## Where the rules live

These files are the project's memory: together they hold every decision that is still true. Read the one for the area you touch before starting; read only the sections you need.

- This file: workflow, commands, project-wide rules, reporting. Always loaded.
- `apps/merchant/AGENTS.md`: the Expo app (Expo, design system, languages, building from designs, tool details). Required before any app or UI change, including work in `design/`.
- `supabase/AGENTS.md`: backend rules (writes, deletes, concurrency, security, roles).
- `docs/product-flows.md`: product flow decisions by topic (roles and sign-in, patients, booking, queue and Today, schedules).
- `docs/architecture.md`: the design document, kept current. Plans in `feature_prompts/` are history.
- `docs/agent-skills.md`: which agent skill owns each workflow step, and which skills are not used here.

## Repo layout

```
apps/merchant/        Expo app (app.json, package.json, metro/tsconfig/eslint config, global.css, src/, assets/)
packages/             shared code, TypeScript source, referenced as "@clinicconsole/<name>": "*"
supabase/             backend: config, migrations, tests, seed, functions (plan 04)
feature_prompts/      plans: product/<app>/, frontend/<app>/, backend/, architecture/; numbers unique repo-wide
design/<app>-<platform>/  approved design sets, e.g. design/merchant-mobile/; change the design there first, then code
docs/                 architecture.md (the design document), diagrams/, feature-ideas.md (add every new idea here)
```

Monorepo rules: npm workspaces, one root `package-lock.json`, no app dependencies in the root `package.json`. One React, React Native and Expo version repo-wide (`npm why react-native`). Install app packages from `apps/merchant` with `npx expo install`. Never hand-configure Metro for the monorepo. Env vars live in `apps/merchant/.env` (`EXPO_PUBLIC_*` only for public values). EAS runs from `apps/merchant`. Shared UI packages need `@source` in `global.css`.

## Who owns what

Each job has one owner. Use it instead of adding a second tool for the same job. `package.json` is the source of truth for versions.

- **App and screens:** React Native with Expo (SDK 58). **Navigation:** Expo Router. **App state:** Zustand. **Forms:** react-hook-form and zod. **Languages:** react-i18next.
- **UI:** gluestack UI components styled with UniWind (Tailwind CSS v4), Lucide icons, light theme only. **Server data:** TanStack Query. **Lists, animation, gestures:** FlashList v2, Reanimated, Gesture Handler. Details for each: `apps/merchant/AGENTS.md`.
- **Database, sign-in, data rules, live updates and server functions:** Supabase.
- **Builds and store releases:** EAS Build and EAS Submit, run with `npx eas-cli@latest` from `apps/merchant`. Docs: https://docs.expo.dev/eas/index.md

## Commands

Run Expo, EAS and gluestack commands from `apps/merchant`; `npm install` and the root scripts (`npm run start | ios | android | web | lint | typecheck | i18n:check | keys:check`) from the repo root. The root `.npmrc` sets `legacy-peer-deps=true` (gluestack init); keep it unless a gluestack upgrade proves it unnecessary.

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server (add --tunnel only when the phone is off the Mac's network)
npx expo lint && npx tsc --noEmit                    # lint, then typecheck
npx expo-doctor; npx expo install --fix              # diagnose, then fix incompatible package versions
npx eas-cli@latest <cmd>    # EAS builds, submits, and updates (use instead of bare `eas`)
npx gluestack-ui@latest add <component> --path src/components/ui  # add a gluestack component; never copy one in by hand. Always pass --path: the CLI default is outside src/
# From the repo root. Dev project only; never run db reset against production:
supabase migration new <name> && supabase db push        # or: supabase db reset --linked
supabase db query --linked -f supabase/seed.sql           # re-run a changed seed (guarded blocks); db push --include-seed only updates its hash
scripts/db-test.sh; node scripts/realtime-check.mjs       # tests; needs the root .env and the seeded demo hospital
supabase gen types typescript --linked > packages/db-types/src/database.types.ts
```

## Rules

- Secret keys (Supabase service role key, other tokens) never reach the app bundle. Use them only in Supabase server functions, API routes, and local scripts such as seeding. Never put them behind `EXPO_PUBLIC_`, which is bundled into the app. Never commit or read any `.env*` file, examples included; all are git-ignored and denied to Claude. The root `.env` holds `SUPABASE_DB_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; `apps/merchant/.env` holds `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Ask before adding a dependency or service, changing the schema once content exists, or deleting data. Prefer Expo modules over third-party libraries.
- **Git:** changes reach `main` only through a pull request the user reviews and merges. Work on a branch (e.g. `plan-09-staff-invites`), commit there, ask before pushing it, then open the PR. Never commit to or push `main` directly.
- **Design check:** always compare work with the design document before and while building, small fixes included. Never move away from the core architecture unless it is a blocker: convenience, speed or preference don't count, so find the way that fits the design. If it is a true blocker, stop and warn the user in the question panel: what blocks, what would differ, why it matters. Build the departure only after they approve it, then record it and why in the design document.
- Whenever you need input from the user, ask through your tool's built-in question panel so they pick from options instead of typing. Give two to four clear options with the recommended one first. Fall back to plain text only if no such panel exists.

## How we build features

**Always run every step below, in order, for each new feature or change across several files, including setting up a library or service.** Only small fixes and questions skip this, or the user explicitly saying to skip it. A direct request like "set up X" still starts at step 1. Don't try out the work, even in a scratch copy, before the plan is approved, unless the user agrees to it.

1. **Understand.** Read the code involved, the scoped rules and flow decisions for the area (see Where the rules live), and the matching sections of the design document. Open an earlier plan only if this feature builds directly on it (pick by file name). Read the current docs pages for the APIs you'll use, and load a matching skill if one exists (e.g. the Expo skills, plus `graphify` and `research` per `docs/agent-skills.md`). Don't write version-specific APIs from memory.
2. **Ask.** If a real decision is unclear (scope, visible behavior, data shape), ask in the question panel, batching questions into one round and following up only if the answers raise new ones. Pick defaults for the rest and list them. If a recorded decision looks wrong, raise it instead of changing it.
3. **Plan.** Copy `feature_prompts/TEMPLATE.md` to `feature_prompts/<type>/[<app>/]NN-feature-name.md` (type: product, frontend, backend, architecture; app subfolder for product and frontend; next number repo-wide) and fill it in, including the `Scope:` line. The plan must be self-contained, so a fresh session can build it from the AGENTS.md files plus the plan alone. For a feature across several screens or the backend, have a fresh subagent read only the AGENTS.md files and the plan and list what it would still need to ask; fill those gaps before asking for approval.
4. **IMPORTANT: stop and wait.** Write no app code until the user approves the plan. Ask for approval in the question panel (approve, or request changes). If they request changes, update the plan and ask again. On approval, set `Status: approved`.
5. **Build** step by step, checking each one, with `karpathy-guidelines` and `ponytail` (full) active. If a step turns out wrong, stop and explain instead of redesigning.
6. **Close out.** Run `code-review`, then `ponytail-review`, before the report.
   - Run the plan's Verification, give the report described under Reporting, add a short `## Result` to the plan and set `Status: done`. Checks only the user can run go in root `TODO.md` until done, then come out.
   - Update the design document for every feature: diagrams, tables, status and `Last checked against`, removing what is no longer true.
   - Update the rule files (see Where the rules live): put each lasting decision in the file and section it belongs to; flow decisions go in `docs/product-flows.md`. Replace or remove rules that are no longer true instead of appending. Keep this file under 100 lines; scoped files stay short too.

## Reporting

End every piece of work that changes code (features and fixes, not answers to questions) with this report. Use these headings in this order, and leave out any section that would be empty.

- **Done:** one line on the outcome, then the files changed and what changed in each.
- **Verified:** each check with ✅ or ❌ and its evidence (command output, screenshot). List what wasn't checked as ❌ with the reason. Never mark something ✅ without running it.
- **You need to:** numbered actions only the user can take, such as keys, dashboard settings, manual steps in Supabase, or assets to provide.
- **Test it yourself:** numbered steps to reproduce the result from a fresh start, ending with `Expected:` and what the user should see.
- **Notes:** defaults picked, trade-offs, and anything left for later.

## Checks

- Lint and type check pass before any task is called done. Screens that load data handle loading, error, and empty states.
