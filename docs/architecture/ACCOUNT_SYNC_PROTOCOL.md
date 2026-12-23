# Canonical account synchronization protocol

The account adapter uses the existing lesson engine and a separate version-1 operation log. The guest repository remains in IndexedDB `nota-v2/learners` at `['guest', 'local-guest']`. The account cache and outbox use `nota-account-sync-v1/accounts` keyed by normalized Supabase project origin and Auth user ID. Provider storage has a separate `nota-supabase-session-v2` project namespace. The original account journal, provider storage, study export and v1 cloud table stay in place.

## Operation contract

`public.nota_learning_operations` stores the authenticated owner, server sequence, client UUID and JSON payload. All payloads have `version: 1`. The client sends the same UUID and payload through each retry.

| Kind | Fields | Merge |
| --- | --- | --- |
| `lesson` | Schema-v1 lesson session, optional explicit UTC `completedAt`, optional `imported: true` | The latest accepted normal snapshot supplies the next resume cursor for that lesson ID and content revision. An import fills a missing cursor. Immutable attempts from all valid branches remain in history. |
| `preferences` | Patch for theme, language, notation, instrument, labels, sound, volume or interface feedback, optional `imported: true` | Each explicit field follows server operation order. Different fields combine. An import fills fields without an account value. |
| `history` | Up to 100 guest attempt records per operation from the importer | Union by submission ID. Reuse of an ID with different evidence rejects the operation. |
| `credit` | Existing guest completion after its original run was replaced by a repeat | Requires the explicit original credit and retained attempts supporting that exact lesson revision and run under the current engine. |

An original attempt ID is `[runId, blockId, ordinal]`. A new account submission extends that tuple with an allocated UUID. A shared prefix retains its original IDs. Two devices submitting from the same cursor can record different answers at the same ordinal. Each resulting snapshot must restore independently under the canonical engine. The on-screen learner can continue editing their chosen branch. A later lesson visit uses the merged resume cursor.

The first verified completion in server order earns durable course credit. Repeats and concurrent branches retain their submissions and completion operations. New credit requires an explicit completion timestamp and a complete, engine-validated snapshot. The supported guest repository can carry older credit after a repeat by retaining its explicit credit record and graded evidence. A correct attempt by itself grants no credit. The current course catalog can display credit only for the matching authored revision. The cloud log retains historical snapshots and attempts for earlier revisions.

The recipient always validates data again. The database checks ownership, a bounded versioned envelope and immutable operation identity. The browser validates current lesson snapshots against the published definition and grading engine. Historical attempts retain their validated submission identity and structure. An imported credit with a replaced guest cursor also needs graded evidence from its original guest run. A stored malformed operation advances the local pull cursor with a visible error so later valid work can still converge. It remains in the cloud log for diagnosis. Learning evidence belongs to the account holder and is suitable for personal progress.

## Delivery and recovery

1. A local IndexedDB transaction records a validated operation in the account outbox before the application reports progress saved. The local view projects unconfirmed changes over the confirmed state. The original guest repository is read only during explicit import.
2. The client pulls its ordered rows after the local sequence in pages, sends the oldest pending operation and pulls again. The RPC derives the owner from the token. It serializes sequence allocation and commit for each learner and returns the original sequence for exact replay. A rejected request leaves the pending entry local.
3. Pull and acknowledgement are one local transaction. Upon restart a lost response either appears on the next pull or is safely replayed under the same UUID. An interrupted import retains its accepted local decision and the same outbox entries.
4. The client retries on a bounded exponential delay, on reconnect and visibility, and from Preferences. BroadcastChannel signals local account updates across tabs. Session changes remove the outgoing workspace and abort its network work. Returning to the original account restores its pending journal.
5. The local confirmed projection is rebuilt from the stored log when the authored revision set changes. Close open tabs from an older deployment during rollout to avoid two releases repeatedly requesting different projections. Keep the local guest store and account journal when rolling back.

Sequence ordering reflects cloud acceptance. An offline device can replace the resume cursor or a preference field when it later syncs. Previously accepted first credit and immutable submissions survive either order. The server caps each operation at 2 MiB. The operation history grows with use and is paginated. Long-history replay and the browser account projection should be measured before broader rollout. [F18 benchmark](../audit/ACCOUNT_HISTORY_BENCHMARK.md) · [Independent security review](../audit/ACCOUNTS_CLOUD_SYNC_REVIEW.md)
