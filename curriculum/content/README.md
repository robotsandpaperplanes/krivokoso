# Lesson content inventory

## Approved Pilot

[pilot.json](pilot.json) is the single authored catalog for `major-minor-triads-pilot`. The legacy Pilot, Storybook fixtures and Nota V2 share these records. The [release manifest](release.json) identifies the lessons and revisions published in V2. See the [authoring guide](../../docs/CONTENT_AUTHORING.md) for validation and publication.

The initial extraction preserves the complete `pilotCatalog` export from `ui/src/pilot-content.js` at commit `60364e7`. All ten English lessons retain schema version 1 and content version `1.0.0`. Each lesson cites its sources and the [approval decision](../DECISIONS.md#pilot-course-implementation--2026-11-28). The 12-day schedule suggests a pace. Every lesson is directly available.

## Recovered examples and proposals

The original handoff did not supply an approved course catalog. The runnable prototype content remains in the UI Kit source to preserve its behavior and provenance.

| Material | Source | Status |
| --- | --- | --- |
| Meet the notes, Find your rhythm, A little distance, Better together | [Legacy lesson records](../../ui/src/music.js) and [original page controller](../../ui/src/app.js) | Runnable prototype. The timing lesson is implemented in the controller and has an empty `steps` array in the record. |
| Your first chord | [Lesson page](../../ui/lesson.html), [explainer scenes](../../ui/src/kit-explainer-data.js) and [practice controller](../../ui/src/lesson-app.js) | Runnable three-step C-major explanation and chord practice. Curriculum placement and approval are open. |
| Chord, interval, rhythm and other workshop topics | [Explainer scenes](../../ui/src/kit-explainer-data.js) and [workshop](../../ui/kit.html) | Eight interactive teaching examples shared by the kit and the room renderer. |
| Major-third example and two alternative outlines | [Curriculum handoff](../CURRICULUM.md) | Illustrative example and proposals. The runnable legacy interval lesson also uses C to E. |
| “12 steps to the next octave” | [UI migration notes](../../ui/MIGRATION_NOTES.md) | Proposed lesson plan with an estimated duration of 7–10 minutes. Its placement and duration are open. |

When cataloging recovered content, keep its source, wording and approval status. Confirm objectives, placement and supported interactions before producing runtime records. See the [proposed lesson worksheet](../LESSON_SCHEMA.md) and [decision register](../DECISIONS.md).

## Framework validation adapters

The framework request authorizes validation compositions of Meet the notes, A little distance and the C-major room. Their [provenance and editable JSON snapshots](../../docs/LESSON_TEMPLATES.md) remain prototype/template material. Original records and approved curriculum decisions are preserved; these are not adopted course lessons.
