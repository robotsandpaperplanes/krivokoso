# Release decisions and remaining work

The [Student Workspace](student-workspace/README.md) builds on the consolidated application. See [verification](architecture/VERIFICATION.md) and the [retirement inventory](architecture/MIGRATION_PLAN.md).

## Before approving production

1. Review the application and protected Storybook branch builds. Confirm that unauthorized requests to Storybook and its static assets require authentication.
2. Use the [Workshop protocol](design-system/INTERACTION_SOUND.md) for product-owner listening and physical touch review. Check phone and tablet drag, multi-touch, release and perceived latency.
3. Confirm the [account continuity plan](ACCOUNT_PERSISTENCE.md), including active sign-ins and pending offline edits. Confirm that read-only [research recovery](RESEARCH.md) is sufficient for any participants. Keep the production origin unchanged.
4. Approve and merge through normal review only when the outstanding product and data decisions are resolved. Check root, deep links, resume, repeat, research access and protected Storybook after release. Use the documented rollback if needed.

## Deferred scope

Account enablement and imports need identity mapping and conflict decisions. Experimental course publication, additional translations, hard prerequisites, mastery, spaced review, a rhythm sequencer and desktop packaging require separate approval. The archived studio metronome and fixed challenges remain references. Existing practice and timing rules are available without extending Pilot policy.
