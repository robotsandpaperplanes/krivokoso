# Nota data model

| Record | Identity and version |
| --- | --- |
| Course | Published catalog ID, `major-minor-triads-pilot` for the first course. |
| Lesson | Published lesson ID plus `contentVersion`. Session and completion lookup uses this pair. |
| Block | Authored ID within a lesson revision. The session persists the stable block ID and its numeric cursor. |
| Exercise | Authored ID within a lesson revision. A block references it explicitly. |
| Run | Host-generated UUID, created on a fresh lesson and retained on restore. |
| Attempt | Stable tuple of run ID, block ID and per-block submission number. Account submissions add a UUID to distinguish concurrent device branches. Each submission stores its answer, correctness and hint count. |
| Schema and session | `schemaVersion` identifies the authored schema. `stateVersion` identifies the serialized lesson or learner document contract. `contentVersion` identifies the exact authored revision. |

The application writes to IndexedDB database `nota-v2`, store `learners`, keyed by identity kind and scope. The guest key is `['guest', 'local-guest']`. Account-kind scopes have their own keys. The optional account adapter has its own project and user scoped cache and outbox. Browser storage is scoped to the origin, independent of the page path.

The learner record contains preferences, session cursors with attempt references, immutable attempt records, completion records, and per-lesson write revisions. A single transaction commits the cursor, new attempts, a completion when requested, and the next write revision. A stale writer receives a conflict. Next/Previous and answer actions save local state. Finish credits the course after the completion transaction succeeds. A write queue in the application orders successive changes, including while a learner moves between pages. Preferences are patched separately in the same store. The optional Playground label flag defaults to visible when absent.

The engine restores a session against matching lesson, schema and content revision IDs and verifies its block references and attempt history. The app supplies the published lessons when opening the repository. Each matching cursor must restore through the lesson engine, including required predecessors through the furthest recorded interaction, attempt or completed block. The repository checks safe nonnegative write revisions, attempt identities, run membership and UTC completion timestamps. For a repeat, the first run's submissions support its credit even after the cursor changes. An unavailable historical definition permits structural checks only.

A damaged lesson key appears in the read-only `invalidLessonKeys` projection. Its route explains the problem and blocks replacement. Other lessons and preferences can still save while retaining the original damaged entries. An unsupported document envelope blocks both reads and writes. No automatic reset occurs.

The writer publishes each lesson's latest snapshot and save state to the shell. Navigation preserves pending or failed changes in memory. A page exit with unsaved changes requests a browser warning. A recoverable failure allows explicit retry of that latest snapshot. Closed storage or a stale revision requires reopening the saved state. Confirming a reload discards uncommitted changes. A repeat retains its original credit while its own Finish waits for commit. Historical attempt records stay in the repository. Language, notation and instrument changes preserve the current run. All storage is origin-local. Preview results are specific to their deployment origin.

## Multiple lessons and repeats

The release version and locale identify course presentation. The session, write revision and credit key remains `JSON.stringify([lessonId, contentVersion])`. A new lesson revision starts with an empty cursor and independent credit. Earlier cursors, submissions and completion records remain available under their original keys. The reader also checks saved schema, cursor, earlier required steps, comparison evidence, hints and answers before restoring a run.

The course lists every published lesson. Resume opens the first unfinished saved lesson in course order. Each direct link restores its own position. Repeat creates a fresh UUID and saves the initial cursor immediately, clearing the writer's pending completion for the previous run. A single first completion counts toward the course throughout the repeat. Attempts from earlier runs remain immutable in the document. No IndexedDB upgrade or import from legacy storage is necessary.

The original study key remains separate. [Research recovery](../RESEARCH.md) is read-only. [Account continuity](../ACCOUNT_PERSISTENCE.md) covers legacy mappings and the optional account protocol.
