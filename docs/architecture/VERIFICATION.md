# Nota V2 Pilot verification

The migration started on `60364e7`, the merge of PR #14. Both Vercel projects reported successful checks on that baseline. This report covers local builds with Node 24.22.3 and Chromium 156 on Linux. See the pull request for deployment status and preview access.

## Results

| Check | Result |
| --- | --- |
| `npm run check:content`, `npm run check`, `npm run check:v2`, `npm run check:storybook` | Passed. The extracted catalog also matched the original export by deep equality and SHA-256. |
| `npm test` | 74 of 74 passed, including legacy course, research and standalone contracts. |
| `npm run test:v2` | 34 of 34 passed across core and platform. Includes all ten sessions restored step by step, incompatible revisions, retained history, invalid releases, audio timing and cleanup. |
| `npm run build:vercel` | Passed both `npm run build` and `npm run build:v2`. Vite reported nonfatal dependency directive warnings and a 547 kB minified V2 entry chunk, 176 kB gzipped. |
| `npm run test:v2:browser -- --screenshots-dir docs/architecture/screenshots` | All nine scenarios passed against the static builds, including two full-course journeys and the temporary two-lesson edition. |
| `npm run build:storybook`, `npm run test:storybook`, `npm run test:storybook -- --all` | Static build passed. 15 browser scenarios passed, six sampled axe scans reported no violations, and all 80 indexed stories rendered and passed their play checks. |
| `node deploy/storybook/build.mjs` | The local publish guard stopped as expected with the flag unset. The protection check and environment filtering remain intact. |

The browser followed the same generic lesson flow in English at 1440 × 900 and Russian at 390 × 844 with emulated touch. Each run visited all 94 blocks across 12 types, submitted all 35 exercises and requested both clips in all nine comparisons. It skipped optional replays and reached 10 of 10 lessons complete. Checks included a switch through Spanish with a selected answer, independent paused runs, hint and retry history, browser Back and Forward, reload, and a new repeat run retaining the original credit. The authored lesson text stayed in English.

| Group in verification order | Evidence |
| --- | --- |
| 02, 03 | Exact MIDI and interval interaction, a partially heard comparison and independent resume. |
| 05, 08, 07 | Listening, independent retrieval and transfer to G before the baseline lesson. |
| 01, 04, 06 | Starting tasks, pitch-class chord construction, alternate instrument and minor quality. |
| 09, 10 | Diagnosis, independent practice and transfer to F. |

The [test-only JSON selection](../../scripts/fixtures/pilot-addition.json) added lesson 02 to an edition containing lesson 04. The unchanged application built with the expanded JSON, rejected wrong-octave and reversed answers, then credited one of two lessons. In a disposable copy, duplicate JSON keys, editing a published lesson without changing its revision and an unrecorded new revision all failed publication checks. Recording a distinct digest preserved all previous entries and passed revalidation.

The legacy smoke pass opened 19 routes and standalone entry points. A separate disposable browser profile seeded completed legacy sessions through the existing store, then saved feedback and the questionnaire, read the downloaded research JSON and confirmed reset. V2 IndexedDB was unchanged. V2 learning also left seeded legacy storage untouched. The Playground separately previewed and completed all ten extracted lessons.

The Storybook ignore command ran against isolated Git commits. Changes to Pilot JSON, release metadata, the checker, core, platform and UI Kit each requested a build. An architecture-only change skipped it.

## Browser captures

| Stage | Capture |
| --- | --- |
| Courses and course path | [Courses](screenshots/01-courses.jpg) · [Course](screenshots/02-course.jpg) |
| Authored lesson and musical example | [Introduction](screenshots/03-lesson-intro.jpg) · [Sequence](screenshots/04-sequence.jpg) |
| Guided answer and retry | [Incorrect triad](screenshots/05-incorrect-triad.jpg) · [Configured hint](screenshots/06-configured-hint.jpg) · [Correct triad](screenshots/07-correct-triad.jpg) |
| Knowledge check and completion | [Knowledge check](screenshots/08-knowledge-check.jpg) · [Completion](screenshots/09-completion.jpg) |
| Course result reload | [Restored progress](screenshots/10-restored-course-progress.jpg) |
| Instrument and language preferences | [Mobile piano](screenshots/11-mobile-instrument.jpg) · [Guitar viewport](screenshots/12-guitar-viewport.jpg) · [Russian UI](screenshots/13-russian-localization.jpg) |
| Two saved lessons | [Desktop](screenshots/14-independent-sessions-desktop.jpg) · [Russian mobile](screenshots/14-independent-sessions-mobile-ru.jpg) |
| Listening comparison | [Desktop](screenshots/15-comparison-desktop.jpg) · [Russian mobile](screenshots/15-comparison-mobile-ru.jpg) |
| Interval dial | [Desktop](screenshots/16-interval-desktop.jpg) · [Russian mobile](screenshots/16-interval-mobile-ru.jpg) |
| Full completion after reload | [Desktop](screenshots/17-complete-pilot-desktop.jpg) · [Russian mobile](screenshots/17-complete-pilot-mobile-ru.jpg) |

Checks cover direct routes, pointer and keyboard events, pitch-class and exact MIDI selection, authored feedback, lesson resume and completion, immutable attempt records, course progress, localized UI and English authored fallback, theme and preference reload, storage isolation, audio activation, volume, mute and cancellation. The browser verifies viewport alignment and local scrolling on a simulated phone. Axe checks cover the V2 course and guided exercise views. Storybook covers canonical control and sound parity fixtures, including pointer and keyboard event behavior.

Automation measures events and Web Audio behavior. Perceived sound intensity and timbre, touch sensitivity and hardware latency require manual review on physical devices against the Workshop Comparison stories.
