# Backend (supabase/)

Rules for the database, row rules, server functions and live updates. Root `AGENTS.md` has the workflow, commands and project-wide rules; `docs/product-flows.md` has the flow decisions (read the section for the feature).

## Backend

- **Writes:** all go through Postgres functions (RPC); the app only reads tables. Every `public` RPC starts with `private.require_role` (plus a rate-limit check for writes); the exceptions are `my_memberships()` (only the caller's own memberships), `my_rejoin_invites()` (the caller's own invites, only where they hold a deactivated membership, since emails aren't confirmed) and `invite_check` (signed out; answers only when email, Hospital ID and code all match, with a per-invite wrong-code lock). New tables need explicit grants and row rules. Migrations are versioned, in `supabase/migrations`. Row rules run as the caller, so their `private` helpers are the only ones `authenticated` may execute.
- **No hard deletes:** every delete is a status change (deactivate, cancel, archive, close) with who and when; foreign keys are `on delete restrict`. Permanent erasure is a platform-admin job outside the app.
- **Concurrency:** lock before checking (hospital → session → patient → appointment), change a single appointment's status only `where status = <expected>` (bulk moves re-read their rows under the session lock), treat unique constraints as the final guard. Retryable writes carry a `client_request_id`.
- **Security:** never use `user_metadata` for authorization. `security definer` helpers live in `private` with `search_path = ''`. Text columns have length limits; inputs are validated in the database; errors return codes, never data; no patient data in logs or live updates. Never paste passwords, service keys or connection strings into chat.
- **Roles and data:** `display` reads only `display_board` and the today channel. Suspended hospitals are read-only; closed ones are hidden. The queue is derived from appointments: priority by time marked, then `queue_key`; a token is late once a higher token was called. The database stores codes and typed text; the app translates codes.
