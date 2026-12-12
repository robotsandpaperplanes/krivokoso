# Architecture

## Nota V2 application foundation

The React and Vite application at `/v2/` publishes all ten lessons in the [approved Pilot release](../curriculum/content/release.json) alongside the existing application. It composes the canonical Storybook UI Kit with framework-independent music, content, lesson and learning rules in `packages/core`. The browser platform in `packages/platform` supplies one audio service, IndexedDB learner persistence, and a guest identity. The app owns routing, page lifecycle, focus and preferences. Production learner data and Pilot research continue through their existing integration paths.

See the [module contracts](architecture/MODULE_CONTRACTS.md), [data model](architecture/DATA_MODEL.md), [content schema](architecture/CONTENT_SCHEMA.md), [decision register](architecture/DECISIONS.md), and [compatibility inventory](architecture/MIGRATION_PLAN.md).

## Existing application

The root package exposes a single run and validation workflow. `ui/` owns the static runtime, and `curriculum/` owns curriculum evidence and future authored lesson records. The legacy, workshop, library, lesson-room, Playground and Student Preview pages share a local origin. `/kit`, `/library`, `/lesson`, `/playground` and `/student` reuse the modern UI Kit and preferences. `/` runs the earlier prototype with separate audio and lesson data. Its progress and preferences use the scoped learner storage described below. The runtime has no dependency on the curriculum Markdown.

## Responsibilities

| Area | Current code | Boundary for later integration |
| --- | --- | --- |
| UI components | `kit-elements.js`, `kit-learning.js`, `kit-display.js`, `kit-explainer.js`, `lesson-room.js` and their styles | Render controls, manage interaction and focus, and emit existing events. Keep progression and persistence outside reusable controls. `kit-learning.js` contains interactive widgets. |
| Lesson content | `kit-explainer-data.js`, `lesson.html`, `lesson-app.js`, and legacy `music.js`/`app.js` | Keep approved lesson records in `curriculum/content/`. Authored prompts, examples, objectives and answer data describe the lesson. The modular framework below supplies a versioned contract for independent definitions; adoption of production curriculum remains open. |
| Learning rules and state | `kit-model.js` contains chord and rhythm helpers alongside control and pitch math. `lesson-app.js` and `app.js` evaluate attempts and manage page state. | Put answer evaluation, mastery, prerequisites and practice eligibility in testable rules that take explicit input and state. Keep storage and DOM updates in adapters or page controllers. |
| Audio | `kit-audio.js` for the current kit and room, `audio.js` for the legacy page | Own Web Audio activation, synthesis, timing, volume and cleanup. Receive note or beat requests from page controllers and report playback state. |
| Page composition | `kit-app.js`, `lesson-app.js`, legacy `app.js` | Compose content, UI events, learning rules and audio. Keep language and note naming independent through `kit-i18n.js` for the modern pages. |

All module names above refer to [`ui/src/`](../ui/src/). These boundaries describe ownership for future changes. Current crossings include inline practice copy and the target chord in `lesson-app.js`, lesson data and scoring in `music.js`, and pitch helpers shared by components and audio. Preserve the existing modules while requirements are being settled. Extract only what a verified lesson slice needs.

## Integration constraints

- Preserve custom-element events, the IDs and CSS cascade used by the room, and the root-relative page and asset paths. The component library uses light DOM and global styles. See the [component API](../ui/COMPONENT_LIBRARY.md).
- The build flattens module files in an explicit order for the standalone pages. If modules move or are added, verify both normal pages and standalone bundles. Static hosting needs route rewrites for `/kit` and `/lesson` if those URLs are required. See the [build and route notes](../ui/README.md).
- The reference room keeps attempts and completion in page memory. The guest `nota-progress-v1` and `nota-kit-preferences-v1` keys retain the legacy app progress and shared preferences. Hosted accounts use isolated storage for the same records. See the [account architecture](ACCOUNT_PERSISTENCE.md).

## Consolidated UI reference

`/library` adds categorized, searchable documentation for the 13 existing custom elements without replacing `/kit` or `/lesson`. The public `ui/src/kit.js` entry registers elements, `kit-primitives.js` shares action markup, and `kit-tokens.css` holds existing shared values. Documentation metadata/controller/styles are isolated from production controls. The room preview embeds `/lesson` so canonical composition and evaluation remain in their existing host. Standalone build order includes the primitives before their consumers and inlines token imports. See the [audit](../ui/COMPONENT_AUDIT.md) for decisions and known API limitations.

## Modular lesson framework

The user request “Lesson Framework & Reusable Learning Blocks” (2026-11-28) authorizes the framework and reference compositions, while preserving existing curriculum approval status. `/playground` and `/library#block-introduction` are new framework entry points; existing lesson pages keep their controllers.

| Layer | Modules | Responsibility |
| --- | --- | --- |
| UI Components | Existing `kit-elements.js`, public `kit.js` and styles | Visual controls, focus, accessible input and events; no new answer policy |
| Learning Blocks | `learning-block-registry.js`, `learning-blocks.js` | Educational purpose, typed configuration mapping, reusable presentation and interaction adapters |
| Exercise Engine | `exercise-engine.js` | Pure answer collection/submission, validation, retry limits and attempt state; no DOM/audio |
| Lesson Renderer | `lesson-renderer.js`, `lesson-session.js` | Ordered assembly, Previous/Next, per-block state, explicit local completion, audio host lifecycle and progress reports |
| Lesson Content | `lesson-content.js`, imported JSON, `docs/lesson-examples/` | Prototype adapters, five editable templates and independent authored definitions; no rendering code |
| Learning Engine boundary | `LearningEnginePort` in `learning-contracts.d.ts` | Receive versioned progress/attempt/assessment snapshots; external owner of availability, prerequisites, persistence, mastery and cooldowns |
| Authoring validation | `lesson-schema.js`, `learning-contracts.d.ts` | Schema v1, semantic diagnostics and reference checks before mounting |
| Documentation host | `lesson-workshop.js`, `library-app.js`, `playground.html` | Same actual implementations for all 14 documentation previews and JSON testing |

Data flows from a validated definition through the registry into blocks. Instrument events collect MIDI; the independent exercise engine evaluates submissions. The session stores answers by block ID and sends progress to the injected port. The renderer owns `KitAudio`, schedules playback only after interaction, and cancels voices/timers on navigation, restart, disposal, blur, hiding and page exit. Components do not call the Learning Engine. Authored content never runs as HTML/code.

No production Learning Engine policy has been implemented: the framework validates prerequisite references against a supplied catalog, assessment reports configured local results but does not grant mastery, and there is no new storage or legacy migration. Student Preview supplies a temporary availability adapter described below. A future course host must resolve production availability before passing a definition to the renderer. Snapshots include lesson ID and content version so that host can interpret revisions explicitly.

### Architectural conflicts and missing dependencies

- The existing room coordinator requires exact markup/IDs and C-major host logic; it cannot serve as the generic renderer without changing existing behavior. It remains a reference. The generic renderer composes lower-level kit elements in a separate route.
- Chord builder, interval meter and rhythm pad embed fixed educational rules. New configurable practice uses piano/fretboard/segments; interval exploration uses the generic knob. Generic rhythm assessment awaits an authored timing contract and rule extraction.
- There is no approved course catalog, track/chapter taxonomy, mastery model, cooldown policy or shared persistence contract. Prototype adapters use null placement/duration. No course-wide progression can be inferred from these examples.
- English authoring and existing control localization coexist. Full content translation and external audio/notation media contracts are not supplied.
- Production static hosting must map `/playground` to `playground.html`, alongside the existing route rewrites. Standalone bundles use explicit module order; build syntax validation and browser checks are required when changing that order.

See [schema](LESSON_SCHEMA.md), [blocks](LEARNING_BLOCKS.md), [exercise types](EXERCISE_TYPES.md), [templates](LESSON_TEMPLATES.md), and [content authoring](CONTENT_AUTHORING.md).

## Student Preview vertical slice

The user's “Curriculum Integration & Vertical Slice” request (2026-11-28) authorizes a learner preview with temporary session progress and basic prerequisite validation. The follow-up “Делаем новый каталог” (“Create a new catalog”) authorizes the new independent catalog for this slice. Recovered source lessons retain prototype status; production placement and progression remain open in [the decision register](../curriculum/DECISIONS.md#curriculum-integration-vertical-slice--2026-11-28).

- `student-content.js` holds independent schema-v1 definitions and source category groups. New lessons using supported blocks need only catalog data changes, including group membership and prerequisites.
- `student-session.js` validates the catalog/graph and owns tab-local lesson sessions and completion credit. Its temporary prerequisite fixture is outside reusable blocks, answer rules and the renderer. Completion credit remains available during repeats; reload creates a fresh preview.
- `student-preview.js` composes lesson selection and locked reasons, injects progress reporting, and disposes outgoing playback. Sessions retain position, collected answers, hints and attempts while switching.
- `LessonRenderer` supports learner presentation using the same block registry, controls, exercise engine and audio lifecycle as documentation previews. Its default documentation mode remains available in Playground/library.

There are no new block types, component APIs, exercise rules or audio services. No storage, mastery, cooldown or legacy migration is added. Source topic groups demonstrate cross-topic prerequisites without approving a production track taxonomy. Production catalog approval, translations, target-device validation and rhythm assessment remain separate dependencies.

## Ten-lesson pilot course

The user's “Pilot Course Implementation” request on 2026-11-28 authorizes a separate learner-facing `/pilot` entry. `pilot-content.js` adapts [the ten schema-v1 records](../curriculum/content/pilot.json) for the original runtime. `pilot-app.js` composes the course overview, existing lesson renderer, optional feedback, final questionnaire and data controls. `pilot-progress.js` owns pilot-only localStorage and versioned exported data. The new host neither changes Student Preview's temporary prerequisite fixture nor migrates legacy progress.

`LessonSession.exportState()` and `LessonSession.restore()` serialize and validate lesson-local state, including position, block completion, answers, attempts and hints. The renderer reports navigation and interaction changes to its host. The pilot adapter records first submissions separately from later attempts, hint usage, completion and learning session timestamps. Course completion reflects all ten locally completed lessons; it is not a mastery threshold. All lessons remain selectable and the 12-day schedule is advisory. Browser storage is device and origin specific; an export is the portable research record, not an import or account sync.

The static `/pilot.html` page and self-contained `nota-pilot.html` bundle use the same registry, blocks, Exercise Engine, renderer and UI Kit. See the [implementation plan](IMPLEMENTATION_PLAN.md#pilot-course-implementation--2026-11-28) and [validation record](LESSON_FRAMEWORK_VALIDATION.md) for verification.

## Student Workspace

`/courses`, `/courses/:id`, `/student/playground` and `/student/playground/:id` share `courses.html`. The route host coordinates browser history, focus, per-entry scroll restoration, and native view transitions for tile expansion and collapse. `workspace-identities.css` assigns each tile and expanded surface the same material by item ID. The dev server and Vercel rewrites map the four routes to the shared HTML.

The Courses catalog composes the triad pilot and the four legacy lessons. It reads local Pilot progress and scoped legacy progress through the existing adapters. Pilot lessons open at `/pilot?lesson=<id>` and legacy lessons at `/?lesson=<id>`. Each lesson host continues to own learner state, availability and practice. The homepage sets the shared UI Kit language preference used across the Student Workspace.

The student Playground hosts the UI Kit Piano and Fretboard inside the Unified Instrument Viewport. Workspace controls use the canonical Kit components for note labels, root selection, and scale, triad and interval exploration. The instrument host maps selected notes to highlights and passes playback to Kit Audio. For Rhythm, the workspace reserves the same instrument area with a localized preview message. A future free-practice Rhythm implementation can use the existing beat and drum sounds. It needs cancellable scheduling with configurable meter, subdivisions and accents, and a pattern model for editing rhythms. The internal JSON editor continues to use `/playground`.

## Experimental curriculum

`/experimental-courses` is the experimental catalog linked from Student Preview. Course and lesson fragments from the earlier preview URL resolve to the same IDs at the new path. `expansion-content.js` authors the course map and schema-v1 lesson data. Course and lesson prerequisites describe recommended study order. The catalog passes ordinary and materialized lesson definitions to the shared renderer. `curriculum-music.js` owns the spelled-pitch and voicing rules, and `curriculum-exercises.js` turns constrained authoring sets into concrete practice steps before a session starts.

`expansion-progress.js` saves each lesson's seed, cursor, exercise state and completion credit together under `nota-experimental-courses-v1:`. A lesson restart reuses the seed. Choosing another set advances it and retains completion credit. A content revision that changes generated IDs or answers must bump the affected lesson's content version so an older cursor cannot be applied to a different question. The first practice set is reproducible across browsers. Storage is browser- and origin-local. The preview is also available as `nota-courses.html` alongside the other standalone entries.


## Accounts and learner storage

Hosted entry points restore Supabase Auth before mounting learner controllers. The existing lesson hosts read and write through a synchronous storage adapter. Guests keep the original browser keys. Authenticated learners use a project-and-user-scoped snapshot and an outbox of pending changes. The Pilot and Student Preview retain their own storage and session boundaries.

The sync coordinator applies the existing lesson records to a versioned PostgreSQL document using revision-checked writes. It combines independent attempts and completion while preserving each active lesson session's resume and grading semantics. See [account setup, merge rules and verification](ACCOUNT_PERSISTENCE.md).
