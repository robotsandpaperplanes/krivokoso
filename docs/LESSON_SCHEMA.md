# Lesson schema v1

The implemented format is a JSON-compatible `LessonDefinition` in [learning-contracts.d.ts](../packages/core/src/learning-contracts.d.ts). `schemaVersion: 1` selects the structural contract. `contentVersion` identifies an authored revision independently. Unknown schema versions, block types and exercise types are rejected; v1 performs no automatic migration. The runtime remains dependency-free JavaScript. The declarations describe authored data and the reporting port; the runtime validator is authoritative for imported JSON.

| Field | Contract |
| --- | --- |
| `id`, `title`, `description`, `contentVersion` | Nonempty strings; IDs stable across revisions |
| `track`, `chapter` | String or `null`; no approved taxonomy is invented |
| `objectives` | One or more English learning objectives |
| `estimatedDurationMinutes` | Positive number or `null` when not established |
| `prerequisites` | Unique lesson ID references; not an enforced gating policy |
| `provenance` | `{status: 'prototype'|'template'|'approved', sources: string[]}`; status records author assertion, not automatic approval |
| `blocks` | Nonempty ordered collection; unique IDs, repeatable types, arbitrary order |
| `exercises` | Object of exercise definitions keyed by matching exercise ID |
| `completion.requiredBlockIds` | Nonempty unique existing block IDs; every nonoptional block must be included |
| `assessment` | Optional `{blockIds: string[], passPercent: number}`; IDs must reference exercise blocks; explicit threshold 0–100 |

Lesson, block, exercise and choice IDs must be trimmed and free of control characters. Only exercise blocks may set `config.exerciseId`. The [publication contract](architecture/CONTENT_SCHEMA.md) adds course-level constraints.

Each block has `id`, `type`, `title`, optional `optional`, `completion` and typed `config`. A type has one supported completion mode in v1: `acknowledge`, `interaction` or `correct`. Optional blocks can be omitted from required IDs. A required block can occur after practice or between exercise blocks. Repeated exercise references share configuration but keep independent answers by block ID.

An `interactive-demonstration` with `component: "explainer"` uses `config.intervalStructure` to show adjacent pitches at proportional semitone distances. Supply `intervals` as positive integer semitone gaps, optionally `root` as a MIDI pitch (default 60), and optionally `labels` with one spelling of up to eight characters per pitch. All pitches must fall in MIDI 0–127. The existing Explainer plays the diagram and completes the block when the learner requests playback.

A demonstration with `component: "rhythm"` supplies `meter`, integer `bpm` from 40 to 200, and `mode` of `metronome`, `sequencer` or `practice`. Optional `accents` contains one value from 0 to 3 per grid step. Optional `bridges` contains one boolean per adjacent pair. Optional `guide` sets the starting metronome guide or pulse light. The block uses the host’s existing Rhythm audio port. A Play request completes the interaction. The tap comparison remains practice evidence and has no effect on grading.

A `choice` exercise can carry optional `audio` with the same `notes`, `pattern` and `durationMs` as an audio example. It adds a replayable stimulus alongside the answer choices. Supply `referenceAudio` in the same format for a separate Listen to root action. Playback leaves the learner's selection, attempts and completion state intact.

The validator returns all detected diagnostics as path-based strings. Exercise references, duplicate IDs, required IDs, assessment IDs, reachable pitches and type-specific fields are checked. Supply `validateLesson(record, {knownLessonIds})` to check prerequisite references against a host catalog; without a catalog, only format, uniqueness and self-references can be checked. The isolated Playground validates single lessons. A production catalog loader must pass its own complete ID list. Unknown extra fields are ignored; they confer no new behavior.

Assessment is a local, latest-success summary across the configured exercise block IDs. It starts at zero, updates on each attempt, and is separate from lesson completion. Assessment pass does not grant mastery or unlock a lesson. Attempt history includes answers, correctness and hints used. No time score, hint penalty or first-attempt grading is implied.

The public Lesson Engine serializes the session with `engine.serialize()`. Restore with `new LessonEngine(definition, { saved })`. Restoration checks schema, lesson revision, current block, completed steps and attempt identities against the configured answers. See the [data model](architecture/DATA_MODEL.md).

The experimental expansion materializes authored exercise sets into ordinary schema-v1 blocks and exercises before calling `validateLesson` or constructing a renderer. A course host persists the seed alongside the session state and recreates the same lesson before restoring it. When an authored revision changes the question pool or generation rules, bump the affected lesson's content version to prevent a saved attempt from referring to a different question.

See [an editable JSON example](lesson-examples/template-mixed.json), [blocks](LEARNING_BLOCKS.md), and [authoring](CONTENT_AUTHORING.md).
