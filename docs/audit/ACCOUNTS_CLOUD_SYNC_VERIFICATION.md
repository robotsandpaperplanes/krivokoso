# Account and cloud synchronization verification

The feature started at `1bed25d6297cfdcaeddb9467918bb556a50d58fa`, the merge of Student Workspace PR #19. The test application and every test data operation ran against disposable loopback services. Production activation and deployment changes remain subject to product-owner approval. [Rollout and rollback](../ACCOUNT_PERSISTENCE.md#production-rollout-and-rollback)

## Test environments

- **Real provider integration.** Chromium exercised the account-enabled Vite app against Supabase Auth v2.200.0, PostgREST v16.8 and PostgreSQL 17 in isolated containers. The two repository migrations ran under PostgreSQL. The local gateway forwarded the Auth and Data API paths. The full Supabase CLI image could not unpack within the Cloud disk quota, so the test used these separate services with disposable keys and users.
- **Guest regression.** The feature-flag-disabled production build used the repository's Chromium desktop and mobile suites. The build contained no Supabase SDK chunk or account API endpoint.
- **Tests with fixtures.** Core and platform Node tests exercise lesson identity, pure replay, completion rejection and legacy continuity without a provider. Storybook uses fixture actions to test the canonical account panel in English, Russian and Spanish.

## Results

| Check | Evidence |
| --- | --- |
| Guest continuity and Pilot | The disabled-build browser suite passed all ten lessons in English desktop and Russian mobile emulation. It also checked guest restore, legacy and study isolation, concurrent local tabs, retry after storage failures, and durable Finish. |
| Auth and local import | Real browser checks covered rejected passwords, session restoration after reload, explicit copy, an interrupted import with a committed response dropped, exact replay and the untouched original guest copy. |
| Two devices and offline work | Two independent browser contexts combined preference edits, restored one lesson cursor, submitted divergent first attempts with distinct IDs, synchronized an offline submission after reconnect, preserved its retry and retained first course credit after a repeat. |
| Access policies | Real Auth and PostgREST rejected anonymous reads and appends, direct authenticated writes, changed replays and public signup. Different authenticated users saw no rows owned by the other. Exact concurrent replay returned the same sequence and stored one row. The final migration applied atomically to a clean disposable database. |
| Unit checks and builds | `npm run check`, 154 Node tests, the disabled app build, the enabled app build and Storybook build passed. An asset scan found the account transport only in the enabled app and no test service credential in those builds. |
| Focused Storybook suite | The 16 focused browser checks passed. The UI Kit reviewer also checked the new account story interactions and accessibility reports at 390 px, including native keyboard submission in Spanish. |
