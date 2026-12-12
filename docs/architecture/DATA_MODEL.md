# Nota V2 data model

| Record | Identity and version |
| --- | --- |
| Course | Published catalog ID, `major-minor-triads-pilot` for the first course. |
| Lesson | Published lesson ID plus `contentVersion`. Session and completion lookup uses this pair. |
| Block | Authored ID within a lesson revision. The session persists the stable block ID and its numeric cursor. |
| Exercise | Authored ID within a lesson revision. A block references it explicitly. |
| Run | Host-generated UUID, created on a fresh lesson and retained on restore. |
| Attempt | Stable tuple of run ID, block ID and per-block submission number. Each submission stores its answer, correctness and hint count. |
| Schema and session | `schemaVersion` identifies the authored schema. `stateVersion` identifies the serialized lesson or learner document contract. `contentVersion` identifies the exact authored revision. |

V2 writes to IndexedDB database `nota-v2`, store `learners`, keyed by identity kind and scope. The guest key is `['guest', 'local-guest']`. Account-kind scopes have their own keys. No account is created in this slice. The existing learner/profile storage, Pilot research records and hosted Supabase continue to use their existing paths.

The learner record contains preferences, session cursors with attempt references, immutable attempt records, completion records, and per-lesson write revisions. A single transaction commits the cursor, new attempts, a completion when requested, and the next write revision. A stale writer receives a conflict. Next/Previous and answer actions save local state. Finish credits the course after the completion transaction succeeds. A write queue in the application orders successive changes, including while a learner moves between pages. Preferences are patched separately in the same store.

The engine restores a session against matching lesson, schema and content revision IDs and verifies its block references and attempt history. The app can start a fresh run when the saved session is incompatible. Historical attempt records stay in the repository. Language, notation and instrument changes preserve the current run. All storage is origin-local. Preview results are specific to their deployment origin.
