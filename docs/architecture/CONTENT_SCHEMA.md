# Nota V2 content schema

The [approved course](../../curriculum/content/pilot.json) contains the original ten schema-v1 lessons, 94 blocks and 35 exercises. It is the only authored copy. The English catalog, its advisory days and all ten lesson revisions match the JavaScript export at `60364e7`. The [authoring workflow](../CONTENT_AUTHORING.md#publishing-a-v2-content-release) covers changes and checks.

## Release inputs

| File under `curriculum/content/` | Contract |
| --- | --- |
| [release.json](../../curriculum/content/release.json) | Release schema and reader version 1. `releaseVersion` identifies this edition. `courseId`, `catalogVersion`, `source`, `overlays`, source locale, illustration asset and approval sources identify the inputs. Each ordered lesson reference pins an ID and exact `contentVersion`. |
| [pilot.json](../../curriculum/content/pilot.json) | Course catalog version 1. Stable route ID, title, description, learning objectives, ordered lessons and advisory days. Each lesson appears exactly once in the schedule and manifest in the same order. Days have no effect on access. |
| [locales.json](../../curriculum/content/locales.json) | Existing course introductions in English, Russian and Spanish and the Russian course and lesson titles and course description. Bound to course ID and release version. A missing translated title falls back to English. The overlay allowlist excludes exercise data and grading. |
| [revisions.json](../../curriculum/content/revisions.json) | Append-only publication ledger keyed by `lessonId@contentVersion`. SHA-256 covers UTF-8 bytes of `JSON.stringify(lesson)`, preserving property order and ignoring JSON formatting. The build rejects missing or changed records. |

Classification and publication are separate. The reader accepts only `approved` and `published` together with approved lesson provenance. Experimental, reference, test-fixture and draft inputs stay outside the learner release. Prototype and template lessons remain valid Playground inputs. Approval comes from the [decision register](../../curriculum/DECISIONS.md), never from changing a flag alone.

## Reader and validation

The [content entry](../../packages/core/src/content.ts) exposes typed contracts and a pure `loadRelease(manifest, course, locales, availableAssets)` operation. It validates the whole release, then returns an owned clone. An unsupported reader, unknown asset, missing reference, prerequisite cycle, stale locale, inconsistent revision or invalid lesson rejects the release before session construction. The host resolves the bundled illustration. Synthesized examples use authored MIDI instead of external audio assets.

[Lesson schema v1](../LESSON_SCHEMA.md) and [exercise semantics](../EXERCISE_TYPES.md) apply unchanged. Each exercise block references a lesson-local exercise by ID. Each block instance owns its response state. Ordered MIDI answers must be playable on the configured instrument. Pitch-class sets accept different octaves and inversions. Choices compare stable values. Both comparison clips must be requested. A scored block needs a correct response, with first submissions retained separately from retries. Optional replay can be skipped. The authored baseline and final tasks do not impose an assessment threshold.

The Pilot release requires unlimited retries. Only the existing C-major lesson permits alternate instruments on its pitch-class exercises, through a manifest flag. Demonstrations keep their authored controls. An exact-sequence exercise cannot opt into instrument substitution. There are no hard prerequisites in this release.

The [publication check](../../scripts/check-content.mjs) also checks duplicate JSON properties before their values can be lost, local provenance paths, asset existence and revision hashes. It reports file and property paths such as `curriculum/content/pilot.json:lessons[0].exercises.interval.answer[1]`. It runs in root checks and legacy, V2 and Storybook production builds. Browser validation has no filesystem or storage dependency.
