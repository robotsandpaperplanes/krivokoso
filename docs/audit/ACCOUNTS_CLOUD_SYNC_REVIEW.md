# Independent account security and data continuity review

Reviewed the optional account implementation against the Student Workspace baseline at `1bed25d6297cfdcaeddb9467918bb556a50d58fa` and findings F18 and F19. The verification records below identify simulated or source-level checks separately from disposable provider checks. [Audit findings](FINDINGS.md)

## Security review

| Area | Finding |
| --- | --- |
| Build and activation | The build requires the explicit `NOTA_ACCOUNTS_ENABLED` flag. The published client configuration is limited to a project origin and publishable or legacy anon key. The account SDK is dynamically imported, and Storybook renders the account UI with fixture callbacks. |
| Identity isolation | Account IndexedDB and sync channels are scoped by project and Auth user. Each data request captures the live Auth token for that same user, and the workspace removes the old scope when the provider identity changes. Pending operations remain scoped to their original account. |
| Database access | The new append RPC derives ownership from `auth.uid()`, uses an empty search path and serializes sequence allocation per learner. SQL grants read access with an own-row policy, reserves writes for the RPC and rejects anonymous Auth users. Duplicate operation IDs must replay the same payload. |
| Password changes | The draft sent a current password to `updateUser` alone. Supabase configures current-password verification separately from Secure password change, which can require a recent session. The implementation now verifies the current password through the SDK password sign-in flow, checks that the fresh session belongs to the same user and updates the password through the provider. |
| Session lifetime | The client uses its own provider storage namespace and a tab-coordinated session lock. Closing or changing scopes disposes the account resources. The SDK's `dispose()` stops refresh and closes its background auth subscription. |

[Build configuration](../../apps/web/vite.config.ts) · [Auth implementation](../../packages/platform/src/accounts.ts) · [SQL migration](../../supabase/migrations/20261223000100_account_learning_operations.sql) · [Supabase password documentation](https://supabase.com/docs/guides/auth/passwords#verifying-the-current-password) · [GoTrue password settings and enforcement](https://github.com/supabase/auth/blob/v2.200.0/internal/api/user.go#L153-L185)

## Data continuity review

| Area | Finding |
| --- | --- |
| Guest storage | The guest key, scope and storage schema are preserved. Account activation opens separate local storage. Canonical guest data enters an account only through the explicit import action. The v1 cloud table, archive journals and Pilot research storage are outside the canonical operation path. |
| Submission identities | Legacy tuples remain readable. An account submission adds a UUID to its run, block and ordinal tuple. Two devices submitting from the same cursor retain both branches' immutable answers. A restored branch retains its original IDs. |
| Merge and credit | Server sequence orders ordinary resume and explicit preference updates. Preferences merge per field, import fills missing account values, and previous first credit is sticky. A current authored revision must validate its completion. Import of pre-account first credit after a guest repeat uses the original explicit credit record and matching retained graded attempts. |
| Durable replay | A browser write commits its outbox operation before showing a local save. Pulling the committed ID retires it. Exact retry is safe after a lost response. Already-stored malformed cloud operations advance the replay cursor, leave a visible error and allow later valid operations to proceed. |
| Catalog updates | The local confirmed projection is rebuilt from the operation log when the published revision set changes. Pending operations and the import decision stay in the account cache. Mixed releases in simultaneously open tabs share the projection row and may trigger repeated rebuilds. Treat this as a rollout and long-history verification case. |

[Operation contract](../../packages/platform/src/account/contract.ts) · [Outbox and replay](../../packages/platform/src/account/repository.ts) · [Guest repository](../../packages/platform/src/learner.ts) · [F18 timings and machine limits](ACCOUNT_HISTORY_BENCHMARK.md)

## Independent checks

- The targeted Node run passed 27 tests across core submission identities, guest learner continuity and legacy account safety. The legacy fixture suite is simulated and remains separate from the canonical account transport. [Core submission tests](../../packages/core/test/account-submissions.test.mjs) · [Guest persistence tests](../../packages/platform/test/learner.test.mjs) · [Legacy safety tests](../../packages/platform/test/account-persistence.test.mjs)
- A separate in-process canonical reducer check verified divergent valid branches, last accepted cursor selection, refusal of incomplete and misgraded completion evidence, retained immutable attempts, and per-field preference merging. It did not use Auth or database access.
- The guest benchmark ran six real Chromium IndexedDB trials against the merged release. It confirmed intact first credit and attempt history while measuring the cost of serial writes and a queued burst. [Benchmark report](ACCOUNT_HISTORY_BENCHMARK.md)
