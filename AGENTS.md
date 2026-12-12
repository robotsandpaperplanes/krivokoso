# Repository guidance

- Start with [README.md](README.md) and [architecture](docs/ARCHITECTURE.md). Load only the documents and source needed for the current task. Treat the ZIPs, screenshots, generated `ui/dist/` and historical notes as reference material.
- For UI work, use the running pages and source as the implementation reference. Consult the [component API](ui/COMPONENT_LIBRARY.md), [integration notes](ui/INTERFACE-KIT.md) and [design system](ui/DESIGN_SYSTEM.md). Preserve the existing routes, interactions and styling unless the task changes them.
- For curriculum work, start with the [curriculum index](curriculum/README.md) and [decision register](curriculum/DECISIONS.md). Write curriculum documentation and authored content in English. Preserve the app’s existing localization. Keep prototype content, proposals and approved curriculum distinguishable and record the source of any new decision.
- Use the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for sequencing and open dependencies. Record durable findings in the relevant document and link to them from summaries. Keep visual controls, content, learning rules and playback responsibilities separate when extending the app.
- Use the root npm commands for syntax checks, tests and builds. Smoke-test affected pages locally after runtime changes. Edit source files and regenerate build output as needed.

## CSS isolation

- The UI Kit owns reusable component styling and visual states. Application and lesson styles must not override them, including native elements inside light-DOM components.
- Avoid broad descendant selectors targeting native HTML elements. Use explicit classes or narrowly scoped selectors for page-specific controls.
- Fix CSS collisions in the host styles that cause them; do not use `!important` or increase component selector specificity to compensate.

## Nota V2 UI and Storybook

- Use [Storybook](docs/design-system/CONTRIBUTING.md) and @nota/ui-kit as the canonical development and review surface for V2 UI. Treat the shipped prototype as the functional, tactile, audio and visual reference during migration.
- Check the [inventory](docs/design-system/COMPONENT_AUDIT.md) before introducing a component. Extend or consolidate an established component where it fits. Document a technical reason and parity evidence for changing its implementation.
- Give reusable components typed contracts, semantic tokens, scoped styles, and interactive Storybook examples before application integration. Keep external headless primitives behind the Nota component boundary.
- Keep synthesis outside rendering. Apply [interaction and sound](docs/design-system/INTERACTION_SOUND.md) decisions through the canonical sound port. Musical rules, progression, authentication, and persistence stay with their existing owners.
- Run the Storybook type check, static build and browser verification for V2 UI changes. For changes shared with the prototype, also run the root app checks and smoke-test its normal routes.

## Nota V2 application

- Use `apps/web` for learner composition, `packages/core` for pure domain rules, and `packages/platform` for audio, identity and persistence adapters. See the [module contracts](docs/architecture/MODULE_CONTRACTS.md) and [migration inventory](docs/architecture/MIGRATION_PLAN.md) before changing a shared boundary.
- Build the combined production output with `npm run build:vercel`. Use `npm run check:v2`, `npm run test:v2` and `npm run test:v2:browser` for the V2 entry. Verify the Storybook and legacy lanes when editing their shared modules.

## Coordinator and delegation

The primary Codex agent is the project coordinator and integration owner. It scopes work, resolves dependencies using the implementation plan, assigns file ownership, reviews specialist results and owns final integration and verification. Delegate only when specialization or independent parallel work provides a clear benefit; handle small tasks directly. Specialists report to the primary agent and do not delegate further.

Before delegation, provide the objective, acceptance criteria, exact writable files, relevant documentation and any concurrent work. Assign one writer per file, including tests and documentation. A role's ownership is a default boundary, not permission to expand the user's task. Report cross-domain needs to the coordinator before editing outside the assignment; the coordinator can assign a scoped cross-domain change within existing user authorization. Return changed paths, decisions and sources, checks/results, and remaining risks or dependencies.

| Agent | Responsibility and primary ownership | Configuration |
| --- | --- | --- |
| `ui-kit-controller` | Reusable controls, styles, accessibility, localization and component documentation | [.codex/agents/ui-kit-controller.toml](.codex/agents/ui-kit-controller.toml) |
| `curriculum-designer` | English curriculum documents and authored content in `curriculum/`; provenance and approval status; authoring snapshots in `docs/lesson-examples/` | [.codex/agents/curriculum-designer.toml](.codex/agents/curriculum-designer.toml) |
| `lesson-framework-developer` | Schema, registry, learning blocks, renderer/session, Playground and framework documentation | [.codex/agents/lesson-framework-developer.toml](.codex/agents/lesson-framework-developer.toml) |
| `music-engine-developer` | `ui/src/kit-audio.js` and `audio.js`: activation, synthesis, scheduling and cleanup | [.codex/agents/music-engine-developer.toml](.codex/agents/music-engine-developer.toml) |
| `learning-engine-developer` | `ui/src/exercise-engine.js` and exercise contract documentation; future approved progression/persistence rules | [.codex/agents/learning-engine-developer.toml](.codex/agents/learning-engine-developer.toml) |
| `qa-reviewer` | Independent review, `ui/test/` and validation records; product files remain read-only | [.codex/agents/qa-reviewer.toml](.codex/agents/qa-reviewer.toml) |

Exact scopes, required reading and checks are in each role file. The coordinator owns root guidance/configuration, `README.md`, architecture/implementation plan, build/server/check scripts, HTML entry points except `ui/playground.html`, and mixed integration modules: `app.js`, `music.js`, `kit-app.js`, `lesson-app.js`, `kit-model.js`, `kit-learning.js`, `kit-explainer-data.js`, `lesson-content.js`, `library-app.js` and `learning-contracts.d.ts` in `ui/src/`. Assign changes to these files explicitly after consulting affected specialists. Lesson-local completion belongs to the framework; answer evaluation/retries belong to the exercise engine; course availability/mastery/persistence belong to future Learning Engine policy. Playback belongs to audio modules; hosts own calling and cancelling it.

## Context and verification

- Start with the root README and architecture, then load only task-relevant sections of the assigned role's references and the source/tests being changed. Reuse context already supplied by the coordinator. Do not scan the repository or read every role's documentation by default.
- Project documentation records decisions and contracts; current source and running pages establish implemented behavior. Report discrepancies instead of silently treating proposals as requirements. Reuse existing implementations before adding abstractions.
- Do not open migration ZIPs, archives, historical handoffs or screenshots unless the task explicitly needs them. Do not use generated `ui/dist/` as editable source. Historical curriculum material is consulted only for a specific provenance or decision question.
- For runtime changes, use `npm run check`, `npm test`, `npm run build` from the root and smoke-test affected routes and standalone bundles. Specialists run assigned checks; the coordinator verifies the integrated result. Verify meaningful behavior and report device/audio checks that could not be performed.
- For documentation/configuration-only changes, validate syntax, references, ownership and scope; no application rebuild or browser test is required. Setup format, inventory and validation evidence are in [.codex/README.md](.codex/README.md).
