# Accounts and data continuity

Nota opens as a guest by default. Local learning and preferences work without a provider. The optional build setting adds account controls inside Preferences. The learner explicitly chooses whether to copy canonical guest progress and supported preferences on this browser. Sign-out restores the separate guest view.

| Existing data | Continuity |
| --- | --- |
| IndexedDB `nota-v2/learners`, key `['guest', 'local-guest']` | Opened on the same origin. Explicit account import copies supported records and keeps the original. |
| `nota-progress-v1`, `nota-kit-preferences-v1`, experimental course and expansion records | Retained on the original origin. These formats require a separately agreed migration. |
| Earlier Pilot study `nota-pilot-course-v1` | Keep on the original device and recover through the read-only export. [Research recovery](RESEARCH.md) |
| v1 account session and project/user journals, `public.nota_learner_state` | The deferred legacy adapter owns these incompatible records. Keep them intact and resolve pending archives under the original identity. |
| Account v1 operation log and local outbox | The new canonical adapter writes its own versioned account data. [Protocol and merge rules](architecture/ACCOUNT_SYNC_PROTOCOL.md) |

Before enabling accounts on a production origin, confirm whether learners already rely on any legacy account or study. If they do, coordinate final synchronization under the relevant original deployment, confirm acknowledgements, preserve unresolved local journals and document what learners will see. An unset feature flag keeps production guest-only.

## Set up an isolated Supabase environment

1. Use a disposable separate Supabase project, or start a local one with Docker and the reviewed `supabase/config.toml`. From the repository root, run `npx supabase@3.8.0 start > /dev/null` to keep local keys out of terminal logs. The local CLI applies both versioned migrations for a fresh database. Use `npx supabase@3.8.0 migration up --local` for pending migrations on an existing disposable local stack.
2. For a hosted test project, check its Dashboard project ID before linking or applying migrations. Set up any required CLI credentials in a trusted operator environment. Run `npx supabase@3.8.0 link --project-ref <disposable-project-ref>`, then `npx supabase@3.8.0 db push --dry-run`. Review the listed migrations and run `npx supabase@3.8.0 db push` against the confirmed test project. The canonical migration creates a new log with its own grants and RLS.
3. Under **Authentication**, enable the Email provider and disable public signup, anonymous sign-in and unused providers. Enable email confirmation and Secure password change. Set a minimum password length of at least 12. Configure the exact HTTPS Site URL for the test deployment and keep redirect allowlists limited to approved origins. Nota uses password sign-in in place and has URL session detection disabled.
4. Collect the project's API origin and publishable key from **Connect** or **Settings → API Keys**. A legacy public anon key also works on local stacks. Keep the service or secret key in the trusted operator environment. The build rejects privileged keys.
5. Provision two disposable users and verify read isolation, anonymous access denial, direct write denial, duplicate replay, concurrent updates, and offline import recovery before using the preview for real learners.

[Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration) · [Password sign-in](https://supabase.com/docs/guides/auth/passwords) · [Sessions](https://supabase.com/docs/guides/auth/sessions) · [API keys](https://supabase.com/docs/guides/api/api-keys) · [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Migrations](https://supabase.com/docs/reference/cli/supabase-db-push)

## Provision a learner manually

1. In the intended Supabase project's **Authentication → Users**, choose **Add user → Create user**. Verify the learner's email with them, create a unique temporary password and select **Auto Confirm User**. Send the password through a password manager's one-time sharing flow. Ask the learner to change it in Nota Preferences after signing in.
2. To reset a password, verify the learner's identity, then use the Dashboard or the official admin client in a trusted environment. To suspend access while retaining evidence, ban the user temporarily. Deleting a user cascades to their learner rows, so use suspension for a reversible action.
3. If revocation is required, use the Dashboard or the provider's admin sign-out with a current access token for that user. A previously issued access token may remain valid until its expiry. The browser uses its own stored session with the provider's normal refresh behavior.

[Create user](https://supabase.com/docs/reference/javascript/auth-admin-createuser) · [Update user](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) · [Sessions and revocation](https://supabase.com/docs/guides/auth/sessions)

## Configure Nota and Vercel

1. For local development, create a gitignored root `.env.local` using [the example](../.env.example). Set `NOTA_ACCOUNTS_ENABLED=true`, `NOTA_SUPABASE_URL` to the isolated HTTPS or loopback API origin, and `NOTA_SUPABASE_PUBLISHABLE_KEY` to its public client key. Run `npm run dev`. Restart Vite after changing the variables.
2. In Vercel, use the existing Nota app project and its root build command `npm run build:vercel` and output `apps/web/dist`. Add the three variables under **Settings → Environment Variables** for the intended Preview branch only, with the isolated hosted Supabase project values. Save and redeploy the feature branch. Leave the protected Storybook project on its existing configuration.
3. On the Preview URL, use the manually provisioned users. Check both device contexts, a second user in the same browser, and guest data before and after sign-out. Verify the app contacts only the configured project for account operations. Compare the disabled build against the current production guest experience.
4. The loopback Playwright harness takes `NOTA_TEST_APP_URL`, `NOTA_TEST_SUPABASE_URL`, `NOTA_TEST_SUPABASE_PUBLIC_KEY` and `NOTA_TEST_SUPABASE_SERVICE_KEY`. Supply these to the test process only through a private local environment and run `node scripts/test-accounts.mjs`. The harness creates and deletes its own disposable users. Keep its service key out of Vercel, source control and Storybook.

[Vercel environment variables](https://vercel.com/docs/environment-variables) · [Account verification](audit/ACCOUNTS_CLOUD_SYNC_VERIFICATION.md)

## Production rollout and rollback

- [ ] Product owner approves the feature PR, test evidence, eligible learners, and handling of existing account or research data.
- [ ] Product owner separately approves the production migration, authentication configuration and Vercel changes. Capture the working guest deployment and secure database backup before the authorized change.
- [ ] Review the production migration dry run and apply only approved migrations. Confirm RLS and provider settings before enabling a public client.
- [ ] Provision the approved accounts. Apply the three Production variables only with approval, redeploy, then check guest learning, session restore, import, independent device sync and sign-out.
- [ ] To roll back, promote the last known guest deployment or redeploy with `NOTA_ACCOUNTS_ENABLED=false`. Leave the versioned database tables and browser stores intact. The approved account build can reopen scoped pending changes later.
- [ ] Record affected deployments, operation failures, and any pending local saves before a second enablement.

[Architecture rollback plan](architecture/MIGRATION_PLAN.md)
