# Incremental implementation plan

The migration foundation uses the existing lesson room as the reference for modern lesson integration, with the workshop for component verification and the original app for legacy behavior. The steps below are recommendations. The [curriculum decision register](../curriculum/DECISIONS.md) captures approval status, and the [content inventory](../curriculum/content/README.md) captures recovered examples.

## V2 Pilot status

The full approved course now uses the [versioned release](architecture/CONTENT_SCHEMA.md) and generic renderer. See the [migration plan](architecture/MIGRATION_PLAN.md) for the remaining compatibility work and [verification](architecture/VERIFICATION.md) for current evidence. Earlier prototype gaps below record planning context.

## Gaps and decisions

| Area | Evidence and open decision |
| --- | --- |
| Course and exercises | The two outlines are alternatives. Approve the track structure, lesson placement and objectives. Confirm whether more authored lessons, exercises or media exist and which runnable prototype content can be adopted. A shared lesson record format, authoring validation and renderer mapping are still needed. |
| First lesson and duration | The modern room opens with C major, the legacy course starts with note names, and the UI handoff proposes an octave lesson before chords. The octave proposal estimates 7–10 minutes, while the curriculum handoff suggests 3–5 minutes. Choose the first lesson and confirm what bite-sized means for it. |
| Progression and practice | Dashboard concepts show sequential locks. The curriculum direction allows concurrent tracks and possible cross-track prerequisites while preserving access to previously learned practice. Agree on hard or advisory gates, time-based cooldowns versus mastery checks, prior-knowledge bypasses and which material stays repeatable. Room practice unlock is a local explanation-to-practice transition. |
| Learning logic and storage | Generic validation, a prerequisite model, mastery criteria, a unified course navigator and shared progress persistence are missing. Decide what progress must survive reload, whether to reuse legacy progress, and whether local storage is enough. |
| Language and notation | Curriculum authoring is in English. The current kit and room offer English, Russian and Spanish with independent letter/solfège preferences. Define translation and fallback expectations for new lesson records. |
| Runtime and devices | Node.js 20.11+ is the effective minimum despite the original `>=20` declaration. The UI needs modern browser support for custom elements, ES modules, Pointer Events and Web Audio. Exact offline fonts, physical touch, audible playback quality and device latency require separate validation. Any new audio media or dependency should follow the approved lesson’s needs. |

## Delivery order

1. **Baseline and inventory.** Root syntax checks, all 17 tests, the build and a Chrome smoke test passed. All 84 UI export hashes match. The component inventory and runnable lesson examples are linked from the [curriculum index](../curriculum/README.md). Confirm whether additional authored material exists.
2. **Select one existing lesson for integration.** Decide which authored or prototype lesson can be used and approve its objectives, answer rules, feedback and placement. Verify that the selected interactions are supported by the kit. Agree on a minimal record shape and language fallback before wiring the record into the room.
3. **Connect one lesson through the existing room.** Move only the selected lesson data and required rules behind the documented boundaries, reusing the existing controls and `KitAudio`. Verify explanation, a failed attempt, feedback, successful completion and repeat practice on the existing routes and in the standalone build.
4. **Add course progression once its rules are approved.** Specify the prerequisite graph, mastery and persistence behavior, including migration from the legacy progress key if needed. Verify two concurrent tracks, a prerequisite restriction and continued practice access. Build course navigation against these rules.
5. **Expand the approved catalog and validate target devices.** Add lessons in small batches, verify keyboard and touch paths and sound activation, and confirm route rewrites if deploying the static build.

The first product decision is which existing lesson to adopt for the integration, including whether the C-major room is a course lesson or remains a reference for interaction.

## UI Kit consolidation delivery

The UI documentation task adds `/library` with one page per existing element, grouped variants/states, mutable property controls, event inspection and source examples. Shared tokens, native action markup and a registration entry are consolidated without curriculum changes in this task. Original routes remain available. The [component audit](../ui/COMPONENT_AUDIT.md) records inventory, decisions and remaining boundaries; [validation](../ui/VALIDATION.md) records checks. Future general-purpose configuration or style isolation should follow these documented constraints rather than extending documentation-only implementations.

## Lesson framework implementation — 2026-11-28

The current user request authorizes a modular framework and validation against recovered lessons without adopting a production curriculum. The earlier recommendation to choose one approved production lesson is not a prerequisite for these explicitly labeled prototype adapters.

1. Implemented schema v1, typed authoring contracts, semantic validation, registry metadata and pure exercise rules. Unit checks cover broken references, invalid configuration, pitch-class/sequence/choice answers and retries.
2. Implemented reusable block presenters, generic renderer/session and Learning Engine reporting port. No progression, mastery, cooldown or persistence policy added.
3. Added all 14 block documentation pages in `/library`, five editable templates, three recovered validation compositions and `/playground` with JSON import/export and diagnostics.
4. Documented boundaries, authoring and missing dependencies. See [architecture](ARCHITECTURE.md#modular-lesson-framework) and [template provenance](LESSON_TEMPLATES.md). Runtime smoke verification and standalone bundle checks are recorded in [framework validation](LESSON_FRAMEWORK_VALIDATION.md).

Remaining product dependencies are approved curriculum placement/content, production catalog loading and availability ownership, translation policy, rhythm assessment contracts, shared progress persistence and device/audio validation. None is inferred from successful local lesson completion.

## Curriculum integration vertical slice — 2026-11-28

Source: the user's “Curriculum Integration & Vertical Slice” request and explicit follow-up “Делаем новый каталог” (“Create a new catalog”). This authorizes a new independent catalog for the slice, adapting recovered source lessons while preserving prototype provenance in the [decision register](../curriculum/DECISIONS.md#curriculum-integration-vertical-slice--2026-11-28). Existing source categories serve as preview topic groups; production track names and placement remain open.

| Selected lesson | Objective | Existing blocks and exercises |
| --- | --- | --- |
| Meet the notes | Find and play C, D and E | Explanation, guided practice, lesson completion; pitch-class note selection |
| A little distance | Play a major second, major third and perfect fifth above C4 | Definition, audio example, independent practice, lesson completion; ordered MIDI note selection |
| Your first chord | Build C major from C, E and G | Introduction, interactive piano demonstration, practice instructions, guided practice, summary, simultaneous audio example, lesson completion; pitch-class note selection |

Delivered layers: independent structured catalog; generic renderer learner presentation; Student Preview at `/student` linked from workshop/library/Playground; in-memory progress across selection; temporary completion prerequisites notes → intervals → chord; static and standalone delivery. Shared blocks accept all exercise behavior through data; no new block, component, answer rule or audio service was required. The independent exercise engine remains UI-free.

The preview catalog validates references and prerequisite cycles before mounting. It checks availability outside the renderer. Restarting repeats lesson work while retaining completion credit for access during the current tab session. Reload resets preview progress; no production course policy, persistence, mastery or cooldown has been inferred.

Current implementation blockers are addressed by existing capabilities; new catalog creation is explicitly authorized. Production lesson adoption and course policy remain open. Deferred improvements: approve lesson placement/objectives and the prerequisite policy; specify production catalog/persistence/version migration and translation policy; author timing contracts before generic rhythm assessment; verify audible quality, physical touch and latency on target devices. Framework audio completion currently acknowledges a playback request rather than a listening duration, as documented in the block contract. Verification is maintained in the [existing validation record](LESSON_FRAMEWORK_VALIDATION.md).

Recommended next step: review and approve these source lesson records, track placement and prerequisite relationships before expanding content or implementing a production Learning Engine.

Changed files for this slice:

- Catalog and learner host: `ui/src/student-content.js`, `ui/src/student-session.js`, `ui/src/student-preview.js`, `ui/student.html`.
- Shared presentation: `ui/src/lesson-renderer.js`, `ui/src/learning-blocks.js`, `ui/src/lesson-workshop.css`.
- Entry links and delivery: `ui/kit.html`, `ui/library.html`, `ui/playground.html`, `ui/scripts/serve.mjs`, `ui/scripts/build.mjs`; regenerated `ui/dist/`.
- Tests and evidence: `ui/test/student-preview.test.mjs`, `docs/LESSON_FRAMEWORK_VALIDATION.md`, and `output/playwright/student-*` browser evidence.
- Documentation: `README.md`, `ui/README.md`, `docs/ARCHITECTURE.md`, this plan, `docs/CONTENT_AUTHORING.md`, `curriculum/DECISIONS.md`.

Contributions: curriculum-designer selected and structured the sourced records and reviewed musical/educational alignment; lesson-framework-developer added the preview adapter and shared learner presentation; music-engine-developer verified existing audio semantics and cleanup; qa-reviewer independently tested the journey, graph, controls and delivery. The coordinator integrated entry points, routes, bundles and documentation, reviewed the result and ran integrated checks. No reusable UI capability was missing, so a separate UI Kit implementation or Learning Engine policy task was unnecessary.

## Explainer proportional intervals and layer alignment

The user requests of 2026-11-28 establish proportional MIDI-based spacing and the subsequent three-layer arrangement: notes with discrete connectors, step indicators, then brackets/interval labels. Shared rendering applies to existing Explainer instances without lesson modifications. See [component API](../ui/COMPONENT_LIBRARY.md) for the additive interval-structure configuration and [verification](../ui/VALIDATION.md#proportional-explainer-and-layer-correction--2026-11-28) for results and limits.

## Longitudinal pilot course proposal — 2026-11-28

The user's pilot-course brief requests educational design and feasibility review before implementation. The [ten-lesson intervals and triads proposal](../curriculum/PILOT_COURSE_PROPOSAL.md) contains the outlines, reinforcement map, 12-day advisory schedule, block and exercise mapping, evaluation plan and launch dependencies. Its status is **proposed, pending product owner review**; the existing three Student Preview lessons remain prototype material.

Before a runnable multi-session pilot, approve the lesson content and comparable diagnostic/final items, decide how returning testers resume and how first attempts are captured, and validate synthesized audio and touch on target devices. The current Student Preview clears progress on reload, while the framework assessment summarizes latest success after retries. No course policy, analytics infrastructure, UI Kit or framework change is authorized by this design document.

## Pilot course implementation — 2026-11-28

Source: the user's “Pilot Course Implementation” request explicitly authorizes implementing the reviewed ten-lesson proposal as a functional, multi-session pilot. The request specifies localStorage persistence, resume, first-attempt preservation, hint/retry/session records, anonymous JSON export, manual confirmed reset, optional post-lesson and final feedback, and no mandatory cooldown or additional progression restrictions. This approval is scoped to the pilot; it does not approve a general production track, mastery or migration policy.

The pilot catalog is authored as schema-v1 lesson data, with the three recovered prototypes reviewed and adapted for the proposed sequence. The independent host at `/pilot` uses the existing blocks, exercise engine, lesson renderer and UI Kit; new pages per lesson are unnecessary. The pilot progress adapter persists lesson-local state and appends research outcomes without writing to the legacy or Student Preview keys. The 12-day schedule remains advice.

Verification requires root syntax checks, tests and build, then affected route and standalone smoke tests: first wrong/correct attempts and retries, hint persistence, reload at a middle step, browser restart, completion and optional feedback, course questionnaire, export content, confirmed reset, keyboard/narrow layout and audio cleanup. Audible quality, physical touch and latency still require testing on target devices before external deployment.


## Internal learner accounts

The account persistence brief authorizes manually provisioned email/password accounts, optional guest progress import, and cross-device storage for the existing legacy and experimental learner data. Keep the Pilot research protocol, Student Preview prerequisites, and curriculum approval status separate. [Account architecture, setup and validation](ACCOUNT_PERSISTENCE.md) tracks the integration and the remaining project-owner configuration.
