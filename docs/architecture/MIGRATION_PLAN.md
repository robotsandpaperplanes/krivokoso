# Nota V2 migration plan

The foundation is based on `1e22085`, which includes the Storybook implementation and its independent Vercel lane. The original proposal's apps, domain and platform boundaries now exist in the repository. Earlier notes about a future lesson framework and course-policy boundary describe the legacy stage. PR #14 established one V2 journey. The migration from `60364e7` now publishes all ten approved lessons. The [verification report](VERIFICATION.md) covers ordered MIDI, comparison and interval controls, independent retrieval, repair and transfer across roots.

## Compatibility inventory

| Dependency | Current purpose | Removal path |
| --- | --- | --- |
| `ui/src/kit-elements.js`, `kit-primitives.js`, and `kit-model.js` | Established Web Components, their DOM contracts, tactile trajectories and geometry. Both Storybook and V2 run them through typed adapters. | Move intact control/runtime modules into UI Kit when legacy and Storybook browser parity coverage is in place. Keep music calculations in core. |
| `ui/src/kit-i18n.js` | Existing labels, notation and locale event bridge for light DOM controls. V2 aliases the storage import to its in-memory adapter; Storybook uses its own in-memory preferences. | Move locale/notation inputs into the custom-element adapter and retire the ambient event/storage compatibility path. |
| `ui/src/kit-explainer.js` and `kit-explainer-data.js` | Existing explanation timeline and behavior, retained for the generic block capabilities and Storybook. | Move the scene renderer and its configuration with the canonical Theory implementation once consumed in a later lesson. |
| `ui/src/course-view.js` and canonical CoursePatterns | Shared course tiles, details, and lesson paths. The embedded option adapts landmarks for a host shell. | Extract reusable view markup, token styles, and localized status strings into the patterns package when more workspace pages move. |
| `ui/src/{kit,kit-tokens,kit-explainer,instrument-viewport,course,course-fonts,workspace-identities,workspace-instruments}.css` and existing fonts and illustration | Scoped through the existing PostCSS compatibility layer. Preserves materials, geometry and visual states. | Move compatible component styles and licensed assets into the UI Kit in dedicated parity-checked changes. |
| `ui/src/pilot-content.js` | Compatibility exports over canonical JSON and locale metadata. The legacy build generates browser JS and standalone data from the same input. V2 reads the release directly. | Retain while legacy and Storybook still import the adapter. |
| `ui/src/{kit-audio,kit-interval-layout,curriculum-music,exercise-engine,learning-block-registry,learning-contracts,lesson-schema,lesson-session}` compatibility exports | Keep legacy URLs and existing callers working after extraction. Legacy build includes the runtime modules and flattens them for standalone bundles. | Retire the shims when legacy hosts move to the shared composition or are retired. |
| Storybook fixture imports from `ui/src/{lesson-content,music,pilot-content}.js` | Existing educational examples and production comparison behavior. Preview storage is isolated by its Vite plugin. | Move fixtures to the content and component owners as those hosts migrate. |

## Next stage

Next, review the complete Pilot against Workshop Comparison on physical touch and audio devices, then move the remaining course presentation and ambient locale bridge behind explicit UI Kit contracts with browser parity checks. Add lesson translations or new course families only after approval. A subsequent account slice can adapt the existing Supabase configuration after the identity and sync semantics are decided. Desktop packaging, broad curriculum migration, legacy retirement and the full Student Workspace remain deferred.

The browser suite verifies rendered interactions and Web Audio activity. A listening pass against the Workshop Comparison and physical touch review remain necessary for device-specific timbre, feedback intensity, sensitivity and latency.
