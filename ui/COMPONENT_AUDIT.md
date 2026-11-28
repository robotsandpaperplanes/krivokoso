# UI Kit consolidation audit

Scope: the implemented analog kit in `kit.html`, `lesson.html`, `src/kit-*.js`, `src/kit.css`, `src/kit-explainer.css`, `src/lesson-room.*`, and their workshop/room controllers. The original `index.html`, `app.js`, `styles.css`, `audio.js` and `music.js` were inspected as a distinct application generation. Export ZIPs, generated output, historical screenshots and conceptual artwork are reference material, not additional implementations. Concurrent learning-block/playground work is outside this consolidation inventory.

The documentation architecture follows [Material UI's component documentation](https://mui.com/material-ui/react-button/): categorized navigation, one component page, interactive examples, variants, states, behavior and API reference. No Material UI code, dependency or visual styling is used.

## Inventory and overlap decisions

| Unique component | Existing source | Variations grouped on its page | Consolidation decision |
| --- | --- | --- | --- |
| Button | `kit-elements.js` | Ivory, dark, amber, persistent toggle; eight visual states | Keep one `nota-button`; state samples instantiate it |
| Toggle | `kit-elements.js` | Slide/rocker; on/off | One `checked` contract, shape configuration |
| Segments | `kit-elements.js` | Two/three/four options | One element, JSON options; counts are not separate components |
| Knob | `kit-elements.js` | Continuous/25 detents; percentage/note formatting | One element and shared range base |
| Fader | `kit-elements.js` | Integer/fractional steps | Shares range base, normalization and keyboard interaction with Knob |
| Piano | `kit-elements.js` | Labels on/off, sounding notes | One C4–C6 element; shared instrument lifecycle |
| Fretboard | `kit-elements.js` | Labels on/off, sounding notes | One standard-tuning element; shared instrument lifecycle |
| Lesson display | `kit-display.js` | Teaching/practice; idle/live readouts | Keep distinct from Explainer: different content and interaction contract |
| Explainer | `kit-explainer.js` | Focused/catalog; eight topics, three steps each | One monitor, topic data/timeline configuration |
| Rhythm pad | `kit-learning.js` | Tempo; free play/count-in/round/results | One widget; existing scoring unchanged |
| Chord builder | `kit-learning.js` | C major/minor; selected notes and feedback | One widget; built-in quality selector |
| Interval meter | `kit-learning.js` | 0–12 semitones, sequential/together audition | One widget; perfect-fifth challenge unchanged |
| Lesson room | `lesson-room.js`, `lesson.html` | Explanation/practice/result, piano/guitar | Dedicated page embeds canonical `/lesson`; no copied composition |

There are 13 existing custom elements across five inventory-derived categories. Lamps, note chips, sockets, seven-segment digits, transport actions and scroll rails are internal parts, documented with their owning component. Language/notation controls, target sizing, scale, hit-area visualization and sound switches are workshop utilities; their canonical workshop remains accessible from the library. They are not independent production custom elements. The legacy app has separate visual styles and state; merging it would change approved behavior and is outside scope.

## Implementation changes

- `src/kit.js` is the public registration entry. Existing module imports remain compatible; the workshop uses this entry. It imports no page controller or audio host.
- `src/kit-tokens.css` is the canonical token file, imported by `kit.css`. Original colors, typefaces, grain and dimensions retain their values. Existing shared panel/spacing/focus/display values now have names. Component-specific material gradients remain in their established stylesheet.
- `src/kit-primitives.js` centralizes escaping and native action-button markup. Rhythm, chord, interval and live-display actions use the helper while retaining selectors, labels, disabled behavior and events. Custom buttons, ranges and instruments keep the existing base classes and APIs.
- `library.html`, `src/library-app.js`, `src/library-catalog.js`, `src/library.css` own documentation only. Catalog metadata generates navigation, variants and property/event tables. Every UI preview mounts the real registered element; the room uses its real page in an iframe.
- `/library#<component-id>` provides a dedicated page per element. `#<component-id>/<section>` deep-links to preview, variants, states, properties, behavior or usage. Sidebar groups collapse and scroll independently; search filters by name/tag. Narrow screens use a Components disclosure.
- Property controls use mutable APIs. Structural variant/icon changes replace the specimen after cleanup rather than claiming unsupported runtime structural setters. Navigation/reset/blur/hiding stop held notes, explanation/rhythm timers and host playback.
- Build output adds `library.html` and `nota-library.html`; shared tokens and primitives are included in existing standalone bundles. The bundled library's room preview requires adjacent `nota-lesson.html`.

Original page sources remain in place. A pre-change runtime copy was retained during verification; no legacy source, reference material or curriculum was removed. The original export hashes remain historical provenance, not a checksum of the consolidated working tree.

## Remaining inconsistencies and missing states

| Item | Current behavior / boundary |
| --- | --- |
| Structural updates | Segment options, knob geometry, button icon and some variants need configuration before connection. The playground explicitly recreates those specimens. |
| Styling scope | Light DOM/global CSS is retained. `kit.css` includes workshop/global rules; it is not a shadow-isolated or independently packaged stylesheet. |
| Practice display | `mode="practice"` accepts host state but hides teaching navigation only under room CSS. Standalone documentation deliberately shows the base component and documents this dependency. |
| Lesson room | Requires canonical child IDs and structure; no empty-element lesson generator, generic disabled or base feedback API. |
| Content configuration | Chord root, interval root/challenge and teaching sentences are prototype configurations, not arbitrary authored lesson APIs. |
| Loading/error/empty | No approved generic loading or error design exists. Existing empty/idle states are shown where implemented; no new visual states were invented. Audio failures are reported by the documentation host. |
| Hover/focus comparisons | Button gallery uses the existing `data-preview-state` presentation hook. Other controls show real focus, press, drag and sounding states through interaction. |
| Localization | Reference prose and documentation chrome are English. Preview controls retain English/Russian/Spanish and independent note notation; preferences are shared with kit/room. New documentation prose is not translated. |
| Physical devices | Keyboard, responsive layout and browser synthesis can be checked locally; physical multi-touch and audible quality/latency need device validation. |
| Original prototype | Legacy styles/audio/progress remain separate. Concept-only dashboard assets are not promoted into implemented components. |

See [UNRESOLVED_ISSUES.md](UNRESOLVED_ISSUES.md) for broader pre-existing limitations. Verification results are recorded in [VALIDATION.md](VALIDATION.md).
