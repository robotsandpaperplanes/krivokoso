# Retirement inventory and rollback

The PR #15 merge on main, `60f1ef61534b6f8c4270804c85b1eca6a5b2a030`, was verified against the remote before implementation. The existing annotated [archive/nota-v1-final](https://github.com/robotsandpaperplanes/krivokoso/tree/archive/nota-v1-final) resolves to that exact commit. Preserve this tag. It contains source and deployment configuration, never a backup of a learner's browser or a hosted database.

## Route transition

The application is built at root. `/courses`, `/courses/major-minor-triads-pilot`, its `/lessons/<lesson-id>` paths, `/about` and `/student/playground[/<instrument>]` have explicit SPA rewrites. Assets use root paths. The separate `/research.html` utility reads only original study data.

[Temporary redirects](../../vercel.json) send `/v2/` to root and keep old course and lesson suffixes. `/pilot` opens the published course. An approved `?lesson=` value is replaced with its lesson path without adding a history entry. Other query parameters and fragments survive. The former C-major room links to lesson 04. Student Preview and unpublished catalog links return to Courses. The old studio, account panel, experimental catalogs, standalone builders and public authoring/library pages are retired. Use the [Storybook editor](../CONTENT_AUTHORING.md) for drafts. Do not redirect public traffic to a protected project.

## Before switching production

Review both Vercel projects and manual [acceptance items](../IMPLEMENTATION_PLAN.md). Keep the same origin. Confirm continuity requirements for any active accounts or unsynchronized local journals with the product owner. [Account access and migration](../ACCOUNT_PERSISTENCE.md) are deferred. No data conversion runs at startup. Progress in the previous prototype and original study stays in its original format. [Research exports](../RESEARCH.md) remain available without re-enabling write or reset operations.

## Rollback

1. Before release record the last working deployment IDs for the app and Storybook. On regression restore the prior app deployment on the same domain with Vercel rollback. Roll back Storybook separately only if affected. Retain its access protection.
2. To inspect or rebuild the exact old source, use a separate directory. Verify the commit before building.

```sh
git fetch origin tag archive/nota-v1-final
git rev-parse 'archive/nota-v1-final^{commit}'
git worktree add --detach ../nota-before-retirement archive/nota-v1-final
cd ../nota-before-retirement
npm ci --include=dev
npm run build:vercel
```

3. The archived deployment uses `ui/dist`, its own rewrites and the original project environment. Review any account configuration before an approved redeployment. Check old `/pilot`, `/v2/`, saved progress and study access on the original origin. Reconcile source with a reviewed revert PR. Never force-push, move the archive tag, clear browser data or reverse database migrations as part of a frontend rollback.

## Removed and relocated files

Paths below are relative to the archived checkout. The archive contains every original. Replacements are relative to repository root. Data cited as historical provenance stays unchanged in published lesson revisions.

| Archived path | Classification | Replacement or disposition |
| --- | --- | --- |
| `apps/web/src/legacy-preferences.ts`, `packages/ui-kit/src/theme/preview-preferences.ts` | Obsolete bridges | packages/ui-kit/src/locale.tsx and explicit host props |
| `packages/ui-kit/src/compat/LegacyElement.tsx` | Refactored | packages/ui-kit/src/elements/ControlElement.tsx |
| `packages/ui-kit/src/theme/legacy-css.ts`, `packages/ui-kit/src/theme/legacy.css` | Obsolete build transform | Static component rules in packages/ui-kit/src/theme/index.css |
| `scripts/test-v2.mjs` | Test coverage | scripts/test-browser.mjs with cutover and recovery tests |
| `ui/index.html`, `ui/courses.html`, `ui/about.html` | Retired host | apps/web, including the original About text |
| `ui/pilot.html`, `ui/lesson.html` | Retired host | Published Pilot, course and lesson links, research.html for existing records |
| `ui/kit.html`, `ui/library.html`, `ui/playground.html` | Retired host | Storybook component stories, Lesson Playground and scripts/validate-lesson.mjs |
| `ui/student.html`, `ui/experimental-courses.html` | Retired host | Unpublished data and authoring fixtures only |
| `ui/.gitignore`, `ui/package.json`, `ui/scripts/build.mjs`, `ui/scripts/check.mjs`, `ui/scripts/serve.mjs` | Obsolete toolchain | Root npm scripts, Vite workspace and vercel.json |
| `ui/scripts/account-config.mjs` | Deferred integration | packages/platform/src/integrations/account-config.mjs |
| `ui/favicon.svg` | Preserved asset | apps/web/public/favicon.svg |
| `ui/src/account-runtime.js`, `ui/src/learner-merge.js`, `ui/src/learner-storage.js` | Deferred integration | packages/platform/src/integrations, original security and merge contracts |
| `ui/src/account-startup.js`, `ui/src/account-ui.js`, `ui/src/account.css` | Retired startup and presentation | Dormant account-messages.js and account-runtime.js in platform integrations |
| `ui/src/app.js`, `ui/src/music.js` | Recovered content and rules | curriculum/unpublished/prototype.js, core practice.js, historical studio-icons.json |
| `ui/src/audio.js` | Retired synthesis | Original four-lesson parameters in scripts/parity/prototype.json. Workshop synthesis owns learner audio |
| `ui/src/course-app.js`, `ui/src/course-view.js` | Refactored | apps/web/src/routes.ts and UI Kit patterns/CoursePatterns.tsx. Historical room-and-navigation.json retains copy |
| `ui/src/course-data.js` | Preserved data | curriculum/unpublished/course-data.js, curriculum/content/locales.json and app catalog |
| `ui/src/workspace-instruments.js`, `ui/src/workspace-instruments.css` | Refactored | apps/web/src/playground.tsx, playground.module.css and packages/core/src/patterns.js |
| `ui/src/course-dm-sans.woff2`, `ui/src/course-fonts-LICENSE.txt`, `ui/src/fonts/lora-OFL.txt`, `ui/src/fonts/lora-variable.ttf`, `ui/src/fonts/noto-music-OFL.txt`, `ui/src/fonts/noto-music-regular.ttf` | Preserved assets | packages/ui-kit/src/theme/fonts |
| `ui/src/course-fraunces.woff2` | Unused asset | Historical binary in tag. Attribution retained |
| `ui/src/course-intervals.webp`, `ui/src/course-triads.webp` | Preserved assets | curriculum/content/assets |
| `ui/src/kit.css`, `ui/src/kit-tokens.css`, `ui/src/kit-explainer.css`, `ui/src/instrument-viewport.css`, `ui/src/course.css`, `ui/src/course-fonts.css`, `ui/src/workspace-identities.css` | Consolidated | packages/ui-kit/src/theme, including token aliases, component materials and shared dimensions |
| `ui/src/curriculum-music.js`, `ui/src/exercise-engine.js`, `ui/src/learning-block-registry.js`, `ui/src/learning-contracts.d.ts`, `ui/src/lesson-schema.js`, `ui/src/lesson-session.js`, `ui/src/kit-interval-layout.js` | Already migrated | Removed forwarding exports. Same filenames under packages/core/src |
| `ui/src/kit-audio.js` | Already migrated | packages/platform/src/kit-audio.js behind AudioService |
| `ui/src/curriculum-exercises.js` | Extracted | packages/core/src/curriculum-exercises.js |
| `ui/src/expansion-content.js`, `ui/src/student-content.js`, `ui/src/student-session.js`, `ui/src/lesson-content.js` | Unpublished data and fixtures | curriculum/unpublished, including student.json and seeded authoring definitions |
| `ui/src/expansion-progress.js` | Deferred integration | packages/platform/src/integrations/expansion-progress.js |
| `ui/src/kit-elements.js`, `ui/src/kit-i18n.js`, `ui/src/kit-model.js`, `ui/src/kit-primitives.js`, `ui/src/kit-explainer.js`, `ui/src/kit-explainer-data.js` | Extracted | packages/ui-kit/src/elements with note, fret and rhythm math in packages/core/src/music.js |
| `ui/src/kit-learning.js`, `ui/src/kit-display.js` | Components and test evidence | RhythmPad plus fixed Workshop Evidence specimens in UI Kit elements |
| `ui/src/kit.js`, `ui/src/kit-app.js`, `ui/src/library-app.js`, `ui/src/library-catalog.js`, `ui/src/lesson-workshop.js` | Retired host | Storybook index, component examples, draft tooling and independent Workshop measurements |
| `ui/src/learning-blocks.js`, `ui/src/lesson-renderer.js`, `ui/src/lesson-app.js`, `ui/src/lesson-room.js` | Consolidated | React LearningBlock, LessonPage, core session and original room reference data |
| `ui/src/pilot-content.js` | Already migrated | curriculum/content/pilot.json and named fixture views in pilot.js |
| `ui/src/pilot-app.js`, `ui/src/pilot-progress.js` | Study recovery | Read-only platform research.js, docs/RESEARCH.md and injected-memory pilot-course-fixture.js for historical export tests |
| `ui/src/expansion-app.js`, `ui/src/student-preview.js` | Retired host | Unpublished data, session fixtures and CLI materialization |
| `ui/src/expansion.css`, `ui/src/lesson-room.css`, `ui/src/lesson-workshop.css`, `ui/src/lesson.css`, `ui/src/library.css`, `ui/src/pilot.css`, `ui/src/styles.css` | Obsolete page styles | Archived only. React shell and component styles own presentation |
| `ui/test/account-persistence.test.mjs`, `ui/test/pilot-course.test.mjs` | Test coverage | packages/platform/test, including read-only recovery and isolation |
| `ui/test/course-data.test.mjs`, `ui/test/curriculum-expansion.test.mjs`, `ui/test/student-preview.test.mjs`, `ui/test/lesson-framework.test.mjs` | Test coverage | curriculum/test, with additional authoring checks |
| `ui/test/kit-explainer.test.mjs`, `ui/test/kit-i18n.test.mjs`, `ui/test/kit-model.test.mjs` | Test coverage | packages/ui-kit/test |
| `ui/test/kit-interval-layout.test.mjs` | Test coverage | packages/core/test |
| `ui/test/library.test.mjs` | Test coverage | UI Kit primitives test plus rendered element inventory in scripts/test-storybook.mjs |
| `ui/CHECKSUMS.sha256`, `ui/SOURCE_MANIFEST.json`, `ui/MIGRATION_NOTES.md`, `ui/docs/original/README.original.md` | Historical evidence | docs/design-system/references/imported |
| `ui/COMPONENT_AUDIT.md`, `ui/COMPONENT_LIBRARY.md`, `ui/DEPENDENCIES.md`, `ui/DESIGN_SYSTEM.md`, `ui/INTERFACE-KIT.md`, `ui/README.md`, `ui/UNRESOLVED_ISSUES.md`, `ui/VALIDATION.md` | Superseded guidance | README, docs/architecture and docs/design-system |

All 29 reference images moved from `ui/references/` to [docs/design-system/references](../design-system/references/) with unchanged relative paths and bytes.
