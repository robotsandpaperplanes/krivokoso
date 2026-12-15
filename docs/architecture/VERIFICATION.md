# Consolidation verification

Compared the tagged PR #15 merge `60f1ef61534b6f8c4270804c85b1eca6a5b2a030` and this branch using Node 24.22.3, Chromium 156 on Linux, npm clean installs and local production builds. Deployment check results are tracked on the pull request. No merge, provider configuration or database change is part of this verification.

## Before and after

| Measure | Tagged baseline | Consolidated |
| --- | ---: | ---: |
| Application output, bytes | 7,969,130 | 1,115,731 |
| Application output, files | 109 | 15 |
| Previous learner-only subtree vs whole new app, bytes | 1,093,154 | 1,115,731 |
| Learner-only JS and CSS vs whole new app JS and CSS, bytes | 635,168 | 638,029 |
| Storybook output, bytes | 9,735,322 | 9,770,153 |
| Indexed stories | 80 | 86 |
| Unique direct external dependencies | 16 | 15 |
| External lockfile entries | 289 | 289 |

Totals sum uncompressed file lengths for the entire Vercel output (`ui/dist` then `apps/web/dist`) and `storybook-static`. The old deployment included duplicate standalone bundles. Removing them reduces deployed bytes by 86%. Compared with `ui/dist/v2` alone the new application adds 22,577 bytes, including the Playground, recovery utility and distributed font notices. These are disk sizes, not page transfer estimates. Vite reports a 549 kB minified learner JS chunk (177 kB gzip) and nonfatal chunk-size and dependency directive warnings. Direct counts deduplicate dependencies, dev and peer dependencies across workspaces, excluding local packages. PostCSS remains transitive. The Supabase SDK belongs to platform and is absent from the learner and Storybook entries.

## Results

- `npm run check` passed both TypeScript projects, release validation and dependency checks. `npm test` passed 125 tests, including the original account security, queue and conflict scenarios, recovery exports, all lesson revisions, input math, reachability and timing, independent audio graph fixtures and negative dependency tests. No hosted database tests ran.
- `npm run validate:lesson -- docs/lesson-examples/*.json` validated all eight snapshots. [Storybook authoring](../design-system/screenshots/lesson-playground.png) supports paste, file import, example selection, errors, preview, progress, restart and download. Only valid lessons replace the preview.
- `npm run build:vercel` and `npm run build:storybook` passed. The local Storybook staging script refused to publish with the protection flag absent. The separate project and protection guard remain in place. Hosting configuration alone cannot prove access protection.
- `npm run test:browser -- --previous-dist ../nota-before-retirement/ui/dist/v2 --screenshots-dir docs/architecture/screenshots` passed 11 scenarios. Build the [archive worktree](MIGRATION_PLAN.md#rollback) first for the cross-version check. The test intercepts the old page and assets for one disposable browser context on the same origin, saves a lesson with the archived bundle, then serves the new build. The bookmark resumed the saved step with an identical IndexedDB record. Other checks load the redirect and rewrite rules from vercel.json. The research download left both study storage and guest progress unchanged.
- Desktop English and emulated mobile Russian runs completed 10/10 lessons independently. Each traversed 94 blocks, submitted 35 exercises and exercised both clips in all nine comparisons. Tests include Spanish UI with English fallback, exact order and octave, pitch-class equivalence, first submissions, hints, retry, separate resumptions, history navigation and first credit after repeat. The isolated two-lesson edition rejected reversed notes and wrong octave. The [instrument Playground](screenshots/18-playground.png) passed desktop and mobile checks including free exploration, pattern highlights, audition, labels, reset and cleanup.
- `npm run test:storybook -- --screenshots` passed all 15 scenarios. Six representative axe scans reported no violations. `npm run test:storybook -- --all` passed 86 stories, play checks and coverage of all 12 element tags. Two nested instruments retained independent Russian solfege and Spanish letter names. See [Storybook evidence](../design-system/VERIFICATION.md).

## Visual and interaction comparison

The tagged browser suite passed before extraction. Of 21 paired application captures, 18 were byte-identical. Differences were limited to the catalog with restored navigation, the mobile piano interaction frame and the Russian preferences view. Six of nine paired Storybook captures matched byte for byte. The manager views and annotated Workshop Comparison differed. Isolating the scoped stylesheet on the same 23 archival control specimens produced identical screenshots at 1280 and 390 px dark, 1600 and 640 px light. That comparison excluded forced feedback states. The final theme fixes feedback aliases and honors reduced motion on the switch. A shared theme entry preserves the scroll-label contrast in production.

The [independent reference](../design-system/INTERACTION_SOUND.md) covers drag sensitivity, Shift adjustment, fader endpoints, geometry, motion, gain, detents, voice release and scheduling. The canonical synthesis file is unchanged. Chromium and fake graph requests cannot establish subjective audio parity, physical multi-touch, device latency or cross-browser acceptance. Product-owner review is required before merge.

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
