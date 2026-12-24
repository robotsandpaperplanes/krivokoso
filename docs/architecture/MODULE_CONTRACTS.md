# Nota module contracts

The web application composes `@nota/core`, `@nota/platform`, and `@nota/ui-kit`. Consumers use package exports. The private integration directory isolates deferred account services.

| Owner | Entry point | Contract |
| --- | --- | --- |
| Music Engine | `@nota/core/music`, `packages/core/src/curriculum-music.js` | MIDI domain, pitch-class sets, spelling, interval and chord definitions. Note selections use validated MIDI integers. Pitch-class and ordered-sequence evaluation share these rules. |
| Rhythm model and assessment | `@nota/core/rhythm`, `@nota/core/rhythm-assessment` | Meter, groupings, tempo references, integer-grid patterns, notation and immutable run projection. Assessment matches signed input timestamps to expected onsets and preserves misses and extra taps. |
| Content Engine | `@nota/core/content` | `validateRelease` checks ordered membership, revisions, references, overlays, assets and publication policy. `loadRelease` returns an owned catalog or throws all diagnostics. `loadLesson` validates a single schema-v1 definition. `lessonVersionKey` identifies a lesson revision independently of locale. |
| Lesson Engine | `@nota/core/lesson` | `LessonEngine` takes validated content and a run ID or saved session. Actions advance the cursor and capture notes, choices, hints, attempts and completion. State and serialization are independent of any renderer. |
| Learning Engine | `@nota/core/learning` | `LearningPolicy.lessonStatus` interprets a lesson revision and course evidence. The open Pilot policy reflects available, in-progress, or completed status. The contract can support eligibility projections when prerequisites, mastery, cooldown, review, recommendations and cross-track rules are approved. |
| Learner platform | `@nota/platform/learner` | `IdentityService.current` selects a scope. `LearnerRepository` reads versioned evidence, updates preferences, commits a run snapshot and optional completion, and disposes resources. Revisions detect stale writes. The in-memory and IndexedDB implementations share semantics. |
| Account platform | `@nota/platform/accounts` | Optional Supabase identity, a project/user-scoped IndexedDB outbox, and versioned operation pull and append. The web build explicitly enables and configures the adapter. Storybook uses view-only fixtures. |
| Audio platform | `@nota/platform/audio` | `AudioService` accepts settings, interface cues, voice events and structured playback. A user gesture prepares the browser engine. `startRhythm` takes a projected run and returns audio-clock snapshots, tap timestamp correlation and scoped cancellation. Hosts cancel playback when leaving a block or page and dispose the service when the runtime ends. |
| Presentation | `@nota/ui-kit/{primitives,instruments,theory,learning,patterns,sound,locale}` | Typed canonical controls and views, shared by Storybook and the learner app. A host supplies progress, routes, localization, lesson state and playback. The controls emit actions and note/voice data. |
| Composition | `apps/web/src` | Scope initialization, course catalog, browser routing, focus, preferences, save orchestration and composition of the generic lesson renderer with canonical views. |

Core depends on the authored data contract and pure code. Platform depends on core and owns environment-specific I/O. UI Kit may use core for models and Storybook fixture interactions. The Storybook audio host uses the platform transport. The application sound scope is supplied by the app so control cues and lesson playback share the same service. The [retirement inventory](MIGRATION_PLAN.md) records replacements and exclusions.

The web adapter owns browser history and Web Audio. Desktop composition can provide its own audio transport, identity, persistence and host navigation against these contracts. The lesson and progress engines need no DOM or hosted services.

## Package entry points (F10)

Use declared exports even when a relative path resolves to the same module. This includes the Storybook host and CSS. Components, stories and fixtures inside one workspace may use its own source. [Boundary checks](../../scripts/check-boundaries.mjs) restrict private access across workspaces to the following cases.

- Package and curriculum unit tests under `test/*.test.mjs` exercise internal behavior and archived formats.
- The unpublished student and expansion fixtures and the inactive expansion recovery module use the listed historical JS contracts for validation, session state, exercises and spelling. They remain outside the application graph.
- The offline lesson validator and release and fixture checks use the listed JS schema and materialization files so plain Node 22.12 commands work without TypeScript loading.
- The web document links the UI Kit's plain-text font licenses for distribution.
