# Curriculum candidate verification

The review branch starts at `2e4a79c`, the merge of Rhythm Engine PR #22. It contains five revised Intervals lessons and seven new Rhythm & Time lessons in English and Russian. The approved Pilot catalog, manifest, translations, revision ledger and historical experimental catalog match the base. The guest application still loads the approved Pilot only. The unpublished review catalog runs in protected Storybook with in-memory progress. [Candidate map](CANDIDATE_MAP.md) · [35-lesson audit and backlog](CANDIDATE_AUDIT.md)

## What the independent reviewers checked

- The curriculum designer checked Rhythm's counts, duration joins, rests and tap comparison against the engine. Wording now distinguishes a whole cycle from its groups, gives the measure capacity before short transfer questions, and sets out the count-in explicitly.
- The rhythm and music specialist checked the Intervals audio pairs, all six ordered MIDI answers, written enharmonic choices and final blind fifth. The author clarified octave placement, note-to-distance wording and the feedback on written interval names.
- The QA reviewer checked all 35 experimental lesson IDs, generated exercise coverage, prototype provenance and both candidate translations. That review found exact keyboard answers within MIDI 60–84 and no duplicate localized choice labels. The narrow-layout review found an overflowing Rhythm card and an unfocusable scroll region after a correct piano answer. The card now has a definite width and a stacked narrow layout. A disabled instrument retains keyboard access to its overflow region.

## Technical checks

| Finding | Change and evidence |
| --- | --- |
| F12 | The base comparison checks every previously published digest and requires a higher edition number for changed published content, overlays or manifest flags. Run `npm run check:content -- --against origin/main` with the review base fetched. Shallow production builds retain their independent digest checks. |
| F13 | Theory summaries use written degrees for scales, chord tones and named intervals. The tritone summary uses an augmented fourth from the displayed root. Tests compare all supported patterns against their original MIDI across the Piano and Guitar root ranges. The keyboard labels and approved Pilot wording retain their established behavior. |
| F14 | The equal-fifth comparisons share a single semitone scale. Both groups contribute to the SVG width. The browser check measures both spans and their bounds in English, Russian and Spanish with letter names and solfege. |
| F15 | Learning Block actions share typed message IDs and a formatter for the three UI locales. Finite-attempt recovery text is localized. Authored copy carries its own language tag, and the bilingual review explicitly falls back to English from a different preview language. |
| Multiple courses | The release loader accepts separate approved manifests, rejects duplicate course or lesson IDs across publications and keeps evidence scoped by lesson revision. The test uses an independent synthetic approved fixture. The review opens lessons from either candidate without changing the learner store. |

## Reproduction

Run `npm run check`, `npm test`, `npm run build:vercel` and `npm run test:browser` for the application. Build Storybook and run `npm run test:storybook` and `npm run test:storybook -- --all`. With `storybook-static` served on port 6006, run `node scripts/test-curriculum-review.mjs http://127.0.0.1:6006`. The candidate walkthrough uses the real browser controls to complete each language edition, submit and retry an incorrect answer, play demonstrations, complete a measured rhythm round and check independent course progress. The test also scans narrow layouts with axe.

Publication still requires an explicit product decision. Hardware listening, touch and acoustic latency remain separate from browser verification. [Physical-device acceptance](../docs/design-system/RHYTHM_DEVICE_TESTING.md)
