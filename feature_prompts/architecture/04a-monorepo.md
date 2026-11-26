# 04a · Monorepo: one repo for the apps and the backend (clinicconsole-monorepo)

Status: done
Scope: architecture (repo; affects merchant app and backend)

## Goal

The repo holds the merchant app, the Supabase backend (plan 04), and later the patient app, side by side. Claude Code sees the database and the app in one session, a change that touches both is one commit, and both apps share generated database types. The merchant app runs exactly as before after the move.

## Decisions

- **Monorepo, not a separate backend repo** (user, 2026-10-31): most work is done with Claude Code, which works best when schema and screens are in one place with one AGENTS.md and one set of plans.
- **Same GitHub repo, renamed to `clinicconsole-monorepo` and private** (user, 2026-10-31). It is restructured in place with `git mv`, so file history is kept. GitHub redirects the old URL, but the local remote is updated to the new one. This session has no GitHub access, so the rename and visibility change are done by the user in GitHub → Settings; everything else is done here.
- **npm workspaces** (the project already uses npm; `package-lock.json`). No Bun/pnpm/Turborepo. Expo detects the workspace and configures Metro itself (SDK 52+), and from SDK 55 deduplicates native modules in monorepos automatically (Expo monorepo guide, checked 2026-10-31).
- **Layout:**

```
<repo root>/
  package.json            "name": "clinicconsole-monorepo", private; "workspaces": ["apps/*", "packages/*"]; scripts that forward to the app
  package-lock.json       one lockfile for the whole repo
  .npmrc                  legacy-peer-deps=true (moved from the app)
  AGENTS.md  CLAUDE.md  README.md  LICENSE  .gitignore
  .claude/  .agents/  .vscode/          agent settings and skills stay at the root
  feature_prompts/                      plans, at the root: by type of work, then app
    TEMPLATE.md  NewFeaturePromptApproach.md
    product/merchant/                   03 app flow and screens (+ flow map)
    frontend/merchant/                  01 gluestack + UniWind, 02 design system
    backend/                            04 data schema and security (shared by all apps)
    architecture/                       04a monorepo
                                        (product/patient/, frontend/patient/ later)
  design/                               design references, at the root, split by app
    merchant/                           (patient/, shared/ later)
  apps/
    merchant/             the current Expo app, unchanged inside
      app.json  package.json ("name": "@clinicconsole/merchant")
      metro.config.js  tsconfig.json  eslint.config.js  global.css  expo-env.d.ts
      src/  assets/  example/ (still git-ignored)
  packages/               shared code; empty now (plan 04 adds @clinicconsole/db-types)
  supabase/               added by plan 04 (migrations, tests, seed, functions)
```

- **Plans are split by type of work, then app; designs by app; all at the root** (user, 2026-10-31). Types: `product/` (flows, screens, behaviour), `frontend/` (app code), `backend/` (database, rules, functions; shared by all apps, so no app subfolder), `architecture/` (repo, infra, cross-cutting). `product/` and `frontend/` have an app subfolder (`merchant/`, later `patient/`). Designs: `design/merchant/` (later `design/patient/`, `design/shared/`). Nothing plan- or design-related lives inside `apps/`. Plan numbers stay unique across all folders (next is 05). A plan that touches several parts goes where its main work is and lists the rest on a `Scope:` line under `Status:`. One AGENTS.md at the root.
- **`supabase/` lives at the root**, not inside an app, because both apps use it.
- **Commands run from `apps/merchant`** for Expo (`npx expo start`, `npx expo install`, gluestack CLI with `--path src/components/ui`), or from the root through workspace scripts (`npm run start`, `npm run lint`, `npm run typecheck`).
- **App config files that use relative paths** (`metro.config.js` → `./global.css`, `./src/uniwind-types.d.ts`; `tsconfig.json` paths; `app.json` assets) move with the app, so they stay correct without edits.
- **`.gitignore`** at the root keeps all current entries; `/ios`, `/android`, `.expo/` become `apps/*/ios`, `apps/*/android`, `**/.expo/`.
- **EAS** (when builds start) runs from `apps/merchant`; `eas.json` will live there. Nothing to configure now.

## Monorepo rules (best practices checked 2026-10-31)

Sources: Expo "Work with monorepos" and "Set up EAS Build with a monorepo" guides, the byCedric/expo-monorepo-example caveats, and the Uniwind monorepo docs.

Do:
- **One React Native, one React, one Expo version in the whole repo.** They live only in `apps/merchant/package.json` (and later the patient app, at the same versions). Check with `npm why react-native`. If a duplicate appears, fix the package versions; use root `overrides` only as a last resort.
- **Install app dependencies from the app folder** with `npx expo install <pkg>` (SDK-matched versions); it updates the app's `package.json` and the single root lockfile.
- **The root `package.json` holds no app dependencies**, only workspace config and scripts (later, shared dev tools at most).
- **Workspace packages are referenced as `"@clinicconsole/db-types": "*"`** (npm doesn't support `workspace:*`).
- **Shared packages ship TypeScript source** (`"main": "src/index.ts"`); Metro and TypeScript read them directly, with no build step.
- **Uniwind:** when a shared package contains UI with classes, add `@source '../../packages/<name>'` to `apps/merchant/global.css` and restart Metro. `cssEntryFile` stays `./global.css` (it marks the app root).
- **Environment variables** use Expo's built-in `.env` support in the app folder (`apps/merchant/.env`, `EXPO_PUBLIC_*` only for public values). No Babel plugins that inline env vars; Metro caches would go stale.
- **EAS** runs from `apps/merchant`; `eas.json` and any credentials config live there. EAS uploads the whole repo, so keep large files out and add an `.easignore` when builds start. Keystores and certificates never go in the repo.
- **Supabase CLI is installed with Homebrew**, not as an npm package, so it stays out of the workspace.

Don't:
- Hand-configure Metro for the monorepo (`watchFolders`, `nodeModulesPaths`, `extraNodeModules`, `disableHierarchicalLookup`). Expo does it since SDK 52.
- Keep more than one lockfile, or run `npm install` inside a workspace folder.
- Add Turborepo, Nx, pnpm or Bun now. Two apps and a database don't need a build orchestrator; revisit if build times hurt.
- Move agent files into the app. `.claude/`, `.agents/`, AGENTS.md and CLAUDE.md stay at the root, so Claude Code sees one set of rules for the whole repo.

## Out of scope

The Supabase setup itself (plan 04). The patient app. Shared UI packages. Renaming the local folder (`clinicconsole-monorepo` on disk can stay; rename it any time).

## Steps

### 1. Check the starting point

Working tree clean except the plan files; `git status` shows nothing else. Record `npx expo-doctor`, lint and typecheck results from the current app so the move can be compared against them.

### 2. Move the app

`git mv` into `apps/merchant/`: `app.json`, `package.json`, `metro.config.js`, `tsconfig.json`, `eslint.config.js`, `global.css`, `expo-env.d.ts`, `src/`, `assets/`. Move `example/` (ignored) with plain `mv`. Delete the app's `node_modules/` (ask first; it is reinstalled in step 4). `.expo/` is regenerated.

Then reorganise plans and designs with `git mv`: 01, 02 → `feature_prompts/frontend/merchant/`; 03 + its HTML copy + flow map → `feature_prompts/product/merchant/`; 04 + HTML → `feature_prompts/backend/`; this plan + HTML → `feature_prompts/architecture/`; all `design/*.png` → `design/merchant/`. Add a `Scope:` line to each moved plan and update file paths written in AGENTS.md and inside the plans.

### 3. Create the root workspace

Root `package.json`: `"private": true`, `"workspaces": ["apps/*", "packages/*"]`, scripts `start`, `ios`, `android`, `web`, `lint`, `typecheck` forwarding with `npm run <x> -w @clinicconsole/merchant`. Rename the app package to `@clinicconsole/merchant`. Move `.npmrc` to the root. Update `.gitignore` paths. Add an empty `packages/.gitkeep`.

### 4. Install and run

From the root: `npm install` (one lockfile at the root; the old app lockfile is replaced). Then from `apps/merchant`: `npx expo start --clear` once, `npx expo-doctor`, `npx expo install --check`. Fix only what the move caused; stop and explain anything else.

### 5. Point at the renamed repo

After the user has renamed the repo to `clinicconsole-monorepo` and set it to private on GitHub: `git remote set-url origin https://github.com/aniketrd/clinicconsole-monorepo.git`, then `git remote -v` to confirm. Pushing stays with the user until this session has GitHub access.

### 6. Update the docs

AGENTS.md: new "Repo layout" section (the tree above), commands rewritten for the new paths, gluestack CLI path, `supabase/` noted as the backend's home. README: how to install and start from the root. Plans 01–03 are history and stay as they are.

## Verification

1. `npm install` at the root finishes with no peer-dependency errors beyond the ones that existed before.
2. `npm run lint` and `npm run typecheck` pass from the root (same results as step 1).
3. `npx expo-doctor` in `apps/merchant` reports no new problems.
4. `npx expo start --clear` in `apps/merchant` boots; the app opens in the iOS simulator and shows the same first screen as before (screenshot compared).
5. `npm why react-native` shows a single version.
6. `git log --follow apps/merchant/src/app/_layout.tsx` shows the file's earlier history.
7. `git remote -v` shows `aniketrd/clinicconsole-monorepo`; `git ls-remote origin` works from your Mac.

## AGENTS.md updates

- New "Repo layout" section with the tree above. Replaces the assumption that the repo root is the app.
- Commands: Expo and gluestack commands run from `apps/merchant`; root scripts listed.
- "Who owns what": backend lives in `supabase/` at the root; shared code in `packages/`.
- "How we build features" step 3: plans go to `feature_prompts/<type>/[<app>/]NN-name.md` (type = product, frontend, backend, architecture; app subfolder for product and frontend; NN unique across the repo) with a `Scope:` line. "Building from designs": references live in `design/<app>/`.
- New "Monorepo rules" section: the Do / Don't list above, in short form.

## Result

Done 2026-10-31. The repo is a monorepo: the merchant app lives in `apps/merchant` (moved with `git mv`, history kept), the root is an npm workspace (`clinicconsole-monorepo`), `packages/` is ready, and plans and designs are split by type and app at the root. The GitHub repo was renamed to `clinicconsole-monorepo` (private) and the local remote points to it.

- Verified on the Mac: `npm install` (one lockfile, `@clinicconsole/merchant` linked), one `react-native` 0.88.1, lint 0 errors (22 existing gluestack duplicate-import warnings), typecheck passes, and the app opens in the iOS Simulator (iPhone 15 Pro, iOS 17.5) showing the design-system gallery.
- `node_modules` didn't need deleting: the root folder is where npm workspaces keep shared packages.
- Expo patch updates applied in the same change (`expo` 58.0.22, `expo-router` 58.0.29, `@expo/ui` 58.0.26) after expo-doctor flagged them.
- Expo CLI adds `apps/merchant/.gitignore` (ignores `expo-env.d.ts`); kept.
- Lint can't run from Claude's Linux shell on the Mac (the import resolver's native binary is macOS-only); run lint on the Mac.
- Neither Claude's workspace nor the Mac shell it uses can reach the npm registry, so installs run in the user's terminal.
- Xcode is installed as `Xcode_26.3.app`; `xcode-select -s` must point at it for the Simulator to open from Expo.
- Left for later: 25 `npm audit` findings from existing Expo/gluestack dependencies (not caused by the move; don't use `--force`).

