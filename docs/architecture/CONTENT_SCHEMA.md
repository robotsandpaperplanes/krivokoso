# Nota V2 content schema

V2 uses the existing [schema v1](../LESSON_SCHEMA.md) and [exercise semantics](../EXERCISE_TYPES.md). There is one runtime validator and the approved [Pilot source](../../ui/src/pilot-content.js) is consumed directly. The first course publishes the existing `pilot-04-major-triad` definition and catalog identifiers. Authored copy, MIDI examples, answer data, hints and solvability rules remain in that source.

`loadLesson` validates schema version, provenance, stable identifiers, references, supported block configuration and exercise semantics before composition. The renderer uses the block type and configuration. It supports copy and instruction blocks, demonstrations, audio examples, comparisons, practice, knowledge checks, hints, feedback, summary and completion. Authored strings are tagged with their source language. Interface strings use stable message IDs and inherited Nota translations.

The initial source is English. UI localization uses English by default and supports Russian and Spanish. Learner-approved curriculum translations can be selected by content locale when provided. The catalog explicitly permits the optional fretboard in the first lesson's pitch-class exercises because their prompts and grading are instrument independent. The authored piano demonstration stays a piano, and exact ordered-MIDI exercises retain their authored playable range.

The browser suite builds a test-only catalog with the existing `pilot-02-pitch-distance` lesson. It exercises the same renderer with different content and ordered-MIDI evaluation. The production catalog exposes only the first slice.
