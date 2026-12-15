# Lesson content inventory

## Approved Pilot

[pilot.json](pilot.json) is the single authored catalog for `major-minor-triads-pilot`. Storybook fixtures and the application share these records. The [release manifest](release.json) identifies the lessons and revisions published in Nota. See the [authoring guide](../../docs/CONTENT_AUTHORING.md) for validation and publication.

The initial extraction preserves the complete `pilotCatalog` export from `ui/src/pilot-content.js` at commit `60364e7`. All ten English lessons retain schema version 1 and content version `1.0.0`. Each lesson cites its sources and the [approval decision](../DECISIONS.md#pilot-course-implementation--2026-11-28). The 12-day schedule suggests a pace. Every lesson is directly available.

## Unpublished material

| Source | Preserved status and use |
| --- | --- |
| [Four studio lessons](../unpublished/prototype.js) and [course metadata](../unpublished/course-data.js) | Original notes, rhythm, interval and chord examples, including embedded teaching copy and non-English metadata. [Pure practice rules](../../packages/core/src/practice.js) preserve their distinct timing and reachability semantics. |
| [Recovered student catalog](../unpublished/student.json) | Three structured lessons and their temporary [prerequisite fixture](../unpublished/student-session.js). |
| [Seven experimental courses](../unpublished/expansion-content.js) | 35 lessons with seeded materialization and separate [experimental progress](../../packages/platform/src/integrations/expansion-progress.js). |
| [Examples and templates](../unpublished/lesson-content.js) | Five authoring templates and three prototype adaptations, also available as [JSON snapshots](../../docs/lesson-examples/). |
| [Explainer scenes](../../packages/ui-kit/src/elements/kit-explainer-data.js) | Eight localized teaching specimens and timelines, including the C-major room example. |
| [Handoff](../CURRICULUM.md) and [migration notes](../../docs/design-system/references/imported/MIGRATION_NOTES.md) | Alternative outlines, major-third example and “12 steps to the next octave” proposal. |

None of these sources grants course credit or changes Pilot membership. Historical source paths in immutable lesson provenance refer to the original checkout. See [authoring](../../docs/CONTENT_AUTHORING.md) and [decisions](../DECISIONS.md).
