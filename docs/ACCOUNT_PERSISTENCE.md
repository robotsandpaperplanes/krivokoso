# Nota accounts and learner persistence

The hosted homepage offers email/password sign-in for manually provisioned learners. Guests can open every existing course, lesson, and Playground. The earlier learner stores remain readable in their original format. A learner with guest progress gets an explicit copy-or-skip choice after first sign-in on that browser. Copying is additive and leaves the original browser records available in guest mode.

## Architecture

| Responsibility | Implementation |
| --- | --- |
| Session and credentials | Supabase Auth and its official browser SDK. The SDK refreshes and restores sessions. Nota reloads lesson hosts on identity changes and returns to guest mode on expiry. Browsers with Web Locks serialize account actions across tabs. Sign-out and password change check that the stored session still belongs to the account that initiated the action. |
| Preferences | `learner-storage.js` normalizes language, instrument, notation, note labels, mute, volume, tone, interface feedback, and the legacy metronome tempo. The homepage selects language. New accounts default to English. Existing Spanish selections are retained. |
| Existing course data | Legacy completion, activity, note count, rhythm result, and lesson step retain the legacy lesson IDs. Experimental courses use their existing globally namespaced lesson IDs, practice seeds, content versions, and `LessonSession` exports. |
| Browser storage | Guests use the existing origin-local keys. Each authenticated account has a separate cache and retry journal, scoped by Supabase project origin and account ID. Scope changes never mix these records with guest data. |
| Cloud storage | `public.nota_learner_state` stores one versioned JSONB document per `auth.users.id`, with a revision for atomic updates. Account email stays in Supabase Auth. |
| Sync | `account-runtime.js` restores the cache, brings in remote changes while the page is open, submits pending entries, and retries on errors or reconnection. `learner-merge.js` applies pending changes using the same rules locally and after a revision conflict. |

Course completion is calculated from lesson completion. The Pilot keeps its local research data, first submissions, feedback and export format. Student Preview retains its tab-local prerequisite fixture. The reference chord room and authoring Playground retain their lesson-local behavior. There is no production mastery, cooldown, or course availability model in the current code. Experimental prerequisite guidance and validation remain in their current hosts.

### Conflict rules

- The server checks the expected revision on each save. If another device has saved first, the client pulls the newer document, reapplies its pending changes, and retries. The local journal is cleared after the server acknowledges the result. Foreground polling and focus or online events retrieve other devices' changes.
- Preferences are versioned per field. The latest explicit edit wins using a sortable timestamp and unique ID. Changes to different fields combine. A device advances its clock past observed changes before writing further edits.
- Legacy completion and activity dates are unioned. The legacy notes-played statistic keeps the largest observed count, which avoids counting a replay twice. The lesson cursor advances from the last observed cursor, and the latest explicit rhythm result is retained.
- Experimental lesson completion is sticky. A newer content revision or practice set can establish the active resume snapshot. Updates and restarts within the same set must start from the saved cursor. A concurrent branch still contributes its attempts, completed blocks, and recorded assessment outcome.
- New submissions have stable IDs even when two devices submit the same attempt ordinal. Existing snapshots without IDs use deterministic fingerprints. Per-run history preserves first submissions and retries, and accepting a remote resume leaves the active exercise open until the learner next opens it.
- Guest import combines supported progress and preserves established account resume positions and preferences. Imported practice sets follow the same ordering as other sets. A pending copy is remembered in the local journal and marked as imported after cloud acknowledgement. If browser storage is full and the page closes before cloud acknowledgement, the original guest copy is still available for import. Import choices are scoped to each account and browser.
- Opening a lesson from a direct link records the visit. Reloading a lesson with an existing saved position preserves the account's latest resume data.

### Security and browser behavior

The migration grants authenticated users read access to their own row through a row-level policy. The write RPC derives the owner from `auth.uid()`, validates the payload and atomically checks the revision. Browser roles lack table write privileges. The signup flag and abuse controls belong to Supabase Auth. The app uses no account redirect or recovery flow. The SDK disables auth callback detection in URLs.

The browser receives only the project origin and the publishable key. Legacy public anon keys work with local stacks. The build rejects service-role or secret keys. Passwords are submitted directly to Supabase Auth. Nota logs neither credentials nor learner records. Signed-out accounts' caches and unsent entries stay isolated so the same learner can sign back in and finish syncing. On a shared machine, use a separate browser profile or clear site data after the last account has synced. Clearing site data also deletes the local guest and Pilot copies.

## Local development and database migrations

1. Run `npm ci`. To test the guest-only build, leave the two variables in [the example](../.env.example) unset and run `npm run dev`.
2. Install the Supabase CLI and run `supabase start` from the repository root with Docker available. The tracked local Auth config disables public and email signup. On an existing local stack, run `supabase migration up --local` to apply pending migrations.
3. Set `NOTA_SUPABASE_URL` to the local API origin shown by `supabase status`. Set `NOTA_SUPABASE_PUBLISHABLE_KEY` to its publishable key or legacy public anon key. Start the server with those environment variables. To use a copied `.env` file, run `node --env-file=.env ui/scripts/serve.mjs`.
4. Create two disposable confirmed users in local Studio to exercise sign-in, progress merging and access isolation. Run `npm run check`, `npm test`, and `npm run build` from the repository root.

For an isolated hosted test project, link the CLI to the intended project with `supabase link --project-ref <test-project-ref>`. Inspect pending changes with `supabase db push --dry-run` and apply with `supabase db push` after confirming the target is the test project. The hosted Auth settings below are configured separately in the dashboard. Production migration requires product-owner approval. [Supabase CLI migration reference](https://supabase.com/docs/reference/cli/supabase-db-push)

## Hosted Supabase and Vercel setup

1. Create a Supabase project for internal testing. In **Authentication → Sign In / Providers**, enable email/password and email confirmation. Turn off **Allow new users to sign up** and **Allow anonymous sign-ins** in Auth settings. Leave social providers off and keep the provider's rate limits. Enable **Secure password change** in the email provider settings. [Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration)
2. Under **Authentication → URL Configuration**, set the site URL to the intended HTTPS deployment and allow only exact Nota deployment URLs needed for administration. Add the exact test preview URL when needed. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
3. Apply the tracked SQL migration to the isolated project and verify its RLS policy. Copy the project URL and publishable client key from the project's Connect or API Keys screen. [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)
4. In the existing Vercel project, add `NOTA_SUPABASE_URL` and `NOTA_SUPABASE_PUBLISHABLE_KEY` to the **Preview** environment for the feature branch or intended test deployments. The existing build is `npm run build` and the output remains `ui/dist`. Redeploy the preview to rebuild its public configuration. Provisioning learners after this step takes effect without a redeploy. [Vercel environment variables](https://vercel.com/docs/environment-variables)
5. On the configured preview, sign in with a disposable confirmed account, check that an unprovisioned email cannot sign up, and verify two browser profiles can sync their own records. Keep Production variables unset until production rollout is approved.

## Manual account provisioning

- **Create and confirm.** In the intended Supabase project's **Authentication → Users**, choose **Add user → Create user**. Confirm the learner's email with them, enter a unique generated temporary password, and select **Auto Confirm User**. Verify the user is listed as confirmed. Share the temporary password through a password manager's one-time sharing flow and ask the learner to change it in Account settings after signing in. [Supabase Admin create user](https://supabase.com/docs/reference/javascript/auth-admin-createuser)
- **Reset.** Verify the learner's identity. If the Dashboard exposes a password-edit action, set a fresh temporary password and deliver it through the same secure channel. Otherwise, a project owner can use the official SDK from a trusted admin environment and call `supabase.auth.admin.updateUserById(userId, { password: newTemporaryPassword })`. Keep the admin key and temporary password in that environment. [Supabase Admin update user](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid)
- **Disable or delete.** Ban the user temporarily from the Users dashboard if the action is available, or update the user with the SDK's `ban_duration` attribute. For permanent removal, delete the user from the dashboard. A hard deletion cascades to the learner's cloud row. [Supabase account deletion](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users)
- **Revoke sessions.** Use the dashboard's session revocation action where available. With a current access token for the affected user, a trusted administrator can use `supabase.auth.admin.signOut(userAccessToken, 'global')` to revoke their refresh sessions. A ban does not itself revoke sessions, and issued access JWTs can remain valid until expiry. [Supabase session behavior](https://supabase.com/docs/guides/auth/sessions)

## Limits and open decisions

- Standalone bundles use local storage and do not load Supabase. An already-open hosted page can retry a backend interruption. Reopening the entire site offline requires a network connection or a browser-cached copy of the site.
- Cloud documents are capped at 2 MiB. If an account nears this limit, decide on attempt-history retention or a separate history table before expanding the rollout. This version retains history and reports a sync failure if the server rejects an oversized save.
- Decide later whether Pilot research data and the transient reference lessons belong in an account workflow. Self-service password recovery and the production rollout need separate decisions.

## Verification

- Root syntax checks, 74 automated tests, and the static and standalone builds passed. The dependency audit reported zero known vulnerabilities.
- Chromium verified guest access without configuration, mobile and keyboard account controls, English and Russian copy, course and lesson navigation, and the Student Playground. Static and standalone pages loaded without JavaScript errors.
- With disposable Supabase Auth, PostgREST and PostgreSQL services, Chromium verified sign-in and invalid credentials, session restoration and expiry, password changes, sign-out, explicit guest import and skip, preferences and resume across two independent browser contexts, concurrent offline edits and retry, and account switching. An overlapping sign-in and stale sign-out in two tabs preserved the newer session.
- Provider and database checks verified signup denial, RLS read isolation, anonymous access denial, direct write denial, validation of invalid inputs, and one winner for competing writes against the same revision. The migration round-tripped 35 experimental lesson states and 256 attempts.
- Deployment to the owner's hosted Supabase test project and verification on the configured Vercel Preview require the project settings listed above.
