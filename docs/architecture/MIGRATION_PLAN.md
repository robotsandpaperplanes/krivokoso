# Nota V2 migration plan

The foundation is based on `1e22085`, which includes the Storybook implementation and its independent Vercel lane. The original proposal's apps, domain and platform boundaries now exist in the repository. Earlier notes about a future lesson framework and course-policy boundary describe the legacy stage. The first V2 rollout validates those boundaries with one approved Pilot lesson.

## Compatibility inventory

| Dependency | Current purpose | Removal path |
| --- | --- | --- |
| `ui/src/kit-elements.js`, `kit-primitives.js`, and `kit-model.js` | Established Web Components, their DOM contracts, tactile trajectories and geometry. Both Storybook and V2 run them through typed adapters. | Move intact control/runtime modules into UI Kit when legacy and Storybook browser parity coverage is in place. Keep music calculations in core. |
| `ui/src/kit-i18n.js` | Existing labels, notation and locale event bridge for light DOM controls. V2 aliases the storage import to its in-memory adapter; Storybook uses its own in-memory preferences. | Move locale/notation inputs into the custom-element adapter and retire the ambient event/storage compatibility path. |
| `ui/src/kit-explainer.js` and `kit-explainer-data.js` | Existing explanation timeline and behavior, retained for the generic block capabilities and Storybook. | Move the scene renderer and its configuration with the canonical Theory implementation once consumed in a later lesson. |
| `ui/src/course-view.js` and canonical CoursePatterns | Shared course tiles, details, and lesson paths. The embedded option adapts landmarks for a host shell. | Extract reusable view markup, token styles, and localized status strings into the patterns package when more workspace pages move. |
| `ui/src/{kit,kit-tokens,kit-explainer,instrument-viewport,course,course-fonts,workspace-identities,workspace-instruments}.css` and existing fonts and illustration | Scoped through the existing PostCSS compatibility layer. Preserves materials, geometry and visual states. | Move compatible component styles and licensed assets into the UI Kit in dedicated parity-checked changes. |
| `ui/src/pilot-content.js` | Single authored source consumed by the legacy runtime, V2, and Storybook fixtures. | Move the approved definitions into `curriculum/content/` with schema tooling and unchanged identifiers and data when the next content slice is ready. |
| `ui/src/{kit-audio,kit-interval-layout,curriculum-music,exercise-engine,learning-block-registry,learning-contracts,lesson-schema,lesson-session}` compatibility exports | Keep legacy URLs and existing callers working after extraction. Legacy build includes the runtime modules and flattens them for standalone bundles. | Retire the shims when legacy hosts move to the shared composition or are retired. |
| Storybook fixture imports from `ui/src/{lesson-content,music,pilot-content}.js` | Existing educational examples and production comparison behavior. Preview storage is isolated by its Vite plugin. | Move fixtures to the content and component owners as those hosts migrate. |

## Next stage

Validate another approved lesson family with different interaction requirements, then grow the published catalog in small groups. Add approved translations and any eligibility policy through their current owners. A subsequent account slice can adapt the existing Supabase configuration after the identity and sync semantics are decided. Desktop packaging, broad curriculum migration, legacy retirement and the full Student Workspace remain deferred.

The browser suite verifies rendered interactions and Web Audio activity. A listening pass against the Workshop Comparison and physical touch review remain necessary for device-specific timbre, feedback intensity, sensitivity and latency.
