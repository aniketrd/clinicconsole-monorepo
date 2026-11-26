# Clinic Console

Hospital management for many hospitals. Each hospital is its own workspace; patients book a doctor's session and get a token, and every phone updates live. English, Hindi and Marathi.

## What's in this repo

| Folder | What |
|---|---|
| `apps/merchant` | Expo (SDK 58) app for hospital staff: owners, admins, doctors, reception and nurses |
| `packages/` | Shared code used by the apps |
| `supabase/` | Backend: database, access rules, server functions, live updates (added by plan 04) |
| `feature_prompts/` | Plans, by type of work: `product/`, `frontend/`, `backend/`, `architecture/` |
| `design/` | Design references, by app |

`AGENTS.md` holds every decision that is still true and how features are built.

## Get started

From the repo root:

```bash
npm install          # installs every workspace, one lockfile
npm run start        # starts the merchant app (Expo)
npm run ios          # opens it in the iOS simulator
npm run lint
npm run typecheck
```

Expo, EAS and gluestack commands run from `apps/merchant`:

```bash
cd apps/merchant
npx expo install <package>
npx expo-doctor
```
