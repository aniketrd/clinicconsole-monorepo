# Agent skills by workflow step

Which installed skill owns each job in "How we build features" (root `AGENTS.md`). One owner per job; the AGENTS.md files and this file win over any skill's own default (Superpowers says so itself).

## Every step

- `graphify` first for any codebase question (rules in `CLAUDE.md`).
- While writing or changing code: `karpathy-guidelines` and `ponytail` at **full** level (the smallest change that fully solves the task; state assumptions). Record a known limit as a `shortcut: <the limit>, <when to upgrade>` comment.

## By step

| Step | Skill | When |
|---|---|---|
| 0 Design | `emil-design-eng`, `apple-design`, motion skills | Any change in `design/merchant-mobile/` or a new screen; the app rules' "Design skills" line owns the full list. Fix the design first and show it before the plan |
| 1 Understand | `graphify` query / explain / path | Locate the code before reading files |
| | `research` | API or library facts that need current primary docs |
| 2 Ask | `grilling` | Big or fuzzy features; questions still go through the question panel |
| 3 Plan | `supabase`, `supabase-postgres-best-practices` | Any backend change (see `supabase/AGENTS.md`) |
| | `codebase-design` | The plan adds or reshapes a module or its interface |
| | fresh-subagent builder check | Features across several screens or the backend (see step 3 in AGENTS.md) |
| | `archify` | A diagram for `docs/diagrams/`, or a page the user asks for |
| 5 Build | `verification-before-completion` (Superpowers) | Before reporting any check as ✅ |
| | `receiving-code-review` (Superpowers) | Acting on review comments on a PR: check each one before applying it |
| | `run` | Launch the app and screenshot a screen to compare with its design (method: "Building from designs" in `apps/merchant/AGENTS.md`) |
| | `break-ui` | New screens: long names, Hindi and Marathi, large counts |
| | `diagnosing-bugs` | Something is broken, throwing, failing or slow |
| | `tdd` | Only when the user asks for test-first work |
| | `prototype` | Only when the user agrees to try something before the plan is approved |
| 6 Close out | `code-review`, then `ponytail-review` | `code-review`: repo rules and the approved plan; fixed point is the merge-base with `main`, the spec is the plan file in `feature_prompts/`, and there is no issue tracker. `ponytail-review`: logic, safety, unneeded code |
| | `security-review` | Any change touching sign-in, row rules, RPCs, invites or roles |
| | `ponytail-debt` | List `shortcut:` comments the change added, for the Notes section of the report |
| | `writing-for-agents` | Updating `AGENTS.md`, the scoped rule files or this file |
| | `pr`, `archify-pr` | PR body; add `archify-pr` diagrams when the PR changes architecture, schema or flows |
| | `handoff`, `retro` | Optional, at the end of a session |

## Release (once `apps/merchant/eas.json` exists)

| Job | Skill |
|---|---|
| Dev builds for phones | `expo:expo-dev-client` |
| Store builds and submissions | `expo:eas-app-stores` |
| Over-the-air updates | `expo:eas-update` |
| CI pipelines in `.eas/workflows/` | `expo:eas-workflows` |

## After release

- Startup speed, errors and per-screen metrics: `expo:eas-observe`. Update rollout health: `expo:eas-update-insights`. Build logs and crashes: the Expo connector tools.

## Upkeep

- Expo SDK upgrades: `expo:expo-upgrade`, run through the full workflow.
- Health checks, only when the user asks: `ponytail-audit` (bugs, security, bloat), `improve-codebase-architecture`, `improve-animations`.

## Not used in this repo

These duplicate an owner above or replace `feature_prompts/`:

- Superpowers: `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `test-driven-development`, `finishing-a-development-branch` (can merge to `main` locally; PRs only), `using-git-worktrees` (one branch per plan), `systematic-debugging`, `requesting-code-review`. Nothing goes in `docs/superpowers/`.
- Built-in: `simplify` (duplicates `ponytail-review`).
- Expo plugin: `expo:expo-overview` (routes to skills this file excludes; this file is the router), `expo:expo-ui`, `expo:expo-native-ui` and `expo:expo-design-system` (they replace gluestack, UniWind tokens and Lucide icons), and `expo:expo-project-structure` (new apps only).
- Matt Pocock: `to-spec`, `to-tickets`, `wayfinder`, `triage`, `implement`, `implement-spec`, `setup-matt-pocock-skills` (they need an issue tracker), and `grill-with-docs` (writes ADRs outside `docs/architecture.md`).
