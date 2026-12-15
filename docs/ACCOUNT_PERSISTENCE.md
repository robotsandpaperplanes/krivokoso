# Account integration and data continuity

Nota currently opens as the local guest. The application and Storybook load no Supabase client, render no sign-in controls and read no account environment variables. The [canonical learner repository](../packages/platform/src/learner.ts) continues using IndexedDB database `nota-v2`, store `learners`, key `['guest', 'local-guest']` on the same origin. Moving from `/v2/` to `/` does not change this key. See the [data model](architecture/DATA_MODEL.md).

## Before production cutover

Confirm whether the original production deployment has active accounts, pending offline edits or participants depending on the study. The consolidated app leaves all older local and hosted data in place. It cannot provide account access, flush an old pending journal or resume a lesson from another format. If accounts are active, coordinate final synchronization under the archived host before switching, verify server acknowledgements, preserve unresolved local journals and keep a rollback available. Notify learners which records will be visible. Resolve continuing account access and any required import before retiring access to the prior deployment. Do not clear site data, overwrite guest records, or map a guest to a signed-in identity by inference.

| Original storage | Compatibility requirement |
| --- | --- |
| `nota-progress-v1`, `nota-kit-preferences-v1` | Keep guest activity, legacy IDs, counters and preferences. Decide with the owner whether to import and how to reconcile with existing guest changes. Account preferences use `guitar` for `fretboard` and inverse `muted` for `sound`. Preserve unsupported fields such as tone, labels and tempo. |
| `nota-experimental-courses-v1:<lesson-id>`, `nota-expansion-resume-v1` | Preserve seeds, runs, session exports and versioned cursors. Experimental activity cannot imply approved course completion. |
| `nota-pilot-course-v1` | Study data stays on the original device. [Export a read-only copy](RESEARCH.md) using `/research.html` on the same origin. Keep it separate from learning history and account sync. |
| `nota-account-data-v1:<encoded-project-origin>:<user-id>:` | Keep snapshot, pending operations and import choice isolated by project and user. Recover through the same authenticated identity. Never copy a signed-in cache into the guest scope. |
| `nota-supabase-session-v1:<encoded-project-origin>` | Existing provider session slot. Treat it as sensitive. The guest build does not inspect, refresh or revoke stored credentials. |
| `public.nota_learner_state` | Versioned JSONB per Auth user. A future adapter must define explicit mappings for canonical lesson IDs, revisions, immutable attempts, completion records and concurrency. The existing RPC accepts its original schema only. No schema change or automatic migration runs at cutover. |

## Deferred integration

The [platform integration directory](../packages/platform/src/integrations/) retains the following contracts for the account migration. Browser integration requires explicit initialization. These modules stay outside the learner and Storybook graphs.

- `account-config.mjs` validates an HTTPS project origin (or HTTP loopback) and a publishable or legacy anon key. It rejects secret and service-role keys. Use this Node-only guard before supplying any client configuration.
- `account-runtime.js` loads the official SDK on explicit initialization, restores sessions and coordinates sign-in, sign-out, reauthentication, password changes, expiry and guarded cross-tab operations. It pins requests to the initiating session, checks identities before changing credentials, and reloads on identity changes. Auth callback detection in URLs is disabled. A future host must replace the retired account dialog, use the preserved `account-messages.js` catalog and handle the `nota-account` status event.
- `learner-storage.js` supplies the scoped cache, guest import decisions and retry journal. The deferred runtime exposes its activated `learnerStorage` instance for injection into integration adapters. `learner-merge.js` applies pending operations. `expansion-progress.js` supports recovery of earlier experimental lesson sessions. These merge rules apply only to the earlier data formats.

### Conflict rules

- The server checks the expected revision on each save. If another device has saved first, the client pulls the newer document, reapplies its pending changes, and retries. The local journal is cleared after the server acknowledges the result. Foreground polling and focus or online events retrieve other devices' changes.
- Preferences are versioned per field. The latest explicit edit wins using a sortable timestamp and unique ID. Changes to different fields combine. A device advances its clock past observed changes before writing further edits.
- Legacy completion and activity dates are unioned. The legacy notes-played statistic keeps the largest observed count, which avoids counting a replay twice. The lesson cursor advances from the last observed cursor, and the latest explicit rhythm result is retained.
- Experimental lesson completion is sticky. A newer content revision or practice set can establish the active resume snapshot. Updates and restarts within the same set must start from the saved cursor. A concurrent branch still contributes its attempts, completed blocks, and recorded assessment outcome.
- New submissions have stable IDs even when two devices submit the same attempt ordinal. Existing snapshots without IDs use deterministic fingerprints. Per-run history preserves first submissions and retries, and accepting a remote resume leaves the active exercise open until the learner next opens it.
- Guest import combines supported progress and preserves established account resume positions and preferences. Imported practice sets follow the same ordering as other sets. A pending copy is remembered in the local journal and marked as imported after cloud acknowledgement. If browser storage is full and the page closes before cloud acknowledgement, the original guest copy is still available for import. Import choices are scoped to each account and browser.

## Security and provisioning

The [migration](../supabase/migrations/20261130000100_learner_state.sql) gives authenticated users read access to their own row through a row-level policy. Browser roles lack table write privileges. The save RPC derives ownership from `auth.uid()`, validates the payload and atomically checks the revision. The cloud document limit is 2 MiB. Agree on a retention or separate history design before exceeding that limit. Preserve history and handle oversized saves explicitly.

For future isolated integration tests, use the [local configuration](../supabase/config.toml) with the Supabase CLI and Docker. Run `supabase start` from the repository root. For an existing isolated stack, review pending migrations before running `supabase migration up --local`. Use the API origin and publishable or legacy anon key from `supabase status` with the [example variable names](../.env.example). These settings alone cannot activate sign-in in this build. Use two disposable confirmed users and verify read isolation, denied anonymous and direct writes, revision conflicts, offline retries and explicit guest import in a separate test harness.

For an authorized hosted integration test project, use email/password with email confirmation and Secure password change. Disable public signup, anonymous sign-in and social providers. Keep rate limits, HTTPS site URL and exact redirect allowlists. Verify RLS before supplying any public configuration to the future preview host. Production database changes and auth rollout require separate approval. See [Auth configuration](https://supabase.com/docs/guides/auth/general-configuration), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [keys](https://supabase.com/docs/guides/api/api-keys), and [CLI migration reference](https://supabase.com/docs/reference/cli/supabase-db-push).

## Manual account provisioning for an authorized integration environment

- **Create and confirm.** In the intended Supabase project's **Authentication → Users**, choose **Add user → Create user**. Confirm the learner's email with them, enter a unique generated temporary password, and select **Auto Confirm User**. Verify the user is listed as confirmed. Share the temporary password through a password manager's one-time sharing flow and ask the learner to change it in Account settings after signing in. [Supabase Admin create user](https://supabase.com/docs/reference/javascript/auth-admin-createuser)
- **Reset.** Verify the learner's identity. If the Dashboard exposes a password-edit action, set a fresh temporary password and deliver it through the same secure channel. Otherwise, a project owner can use the official SDK from a trusted admin environment and call `supabase.auth.admin.updateUserById(userId, { password: newTemporaryPassword })`. Keep the admin key and temporary password in that environment. [Supabase Admin update user](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid)
- **Disable.** Ban the user temporarily from the Users dashboard if the action is available, or update the user with the SDK's `ban_duration` attribute. A hard deletion cascades to the learner's cloud row. Keep existing accounts and records intact during cutover. [Supabase account deletion](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users)
- **Revoke sessions.** Use the dashboard's session revocation action where available. With a current access token for the affected user, a trusted administrator can use `supabase.auth.admin.signOut(userAccessToken, 'global')` to revoke their refresh sessions. A ban does not itself revoke sessions, and issued access JWTs can remain valid until expiry. [Supabase session behavior](https://supabase.com/docs/guides/auth/sessions)

## Verification

Run `node --test packages/platform/test/account-persistence.test.mjs` for configuration safety, guest/account isolation, journal durability, conflict handling and dormant initialization. These checks use synthetic browser storage. No hosted database is required.

The following evidence comes from the original integration at `archive/nota-v1-final`. Repeat it before reactivating accounts.

- With disposable Supabase Auth, PostgREST and PostgreSQL services, Chromium verified sign-in and invalid credentials, session restoration and expiry, password changes, sign-out, explicit guest import and skip, preferences and resume across two independent browser contexts, concurrent offline edits and retry, and account switching. An overlapping sign-in and stale sign-out in two tabs preserved the newer session.
- Provider and database checks verified signup denial, RLS read isolation, anonymous access denial, direct write denial, validation of invalid inputs, and one winner for competing writes against the same revision. The migration round-tripped 35 experimental lesson states and 256 attempts.
