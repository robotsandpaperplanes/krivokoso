# Migration validation — 2026-11-27

Checks were run against the exported copy, not by modifying the original project.

Environment: macOS, Node v24.22.0, npm 11.19.1. No package installation was performed.

| Check | Result |
| --- | --- |
| `npm run check` | Passed, all JavaScript modules in src/scripts |
| `npm test` | Passed, 17 tests, zero failures |
| `npm run build` | Passed, normal static files and three standalone HTML bundles generated |
| Standalone bundle syntax | Passed `node --check` on inline module content from nota.html, nota-kit.html, nota-lesson.html |
| Source integrity | All 33 original source/configuration/documentation files match original SHA-256 hashes (original README relocated) |
| Source import resolution | Relative ES-module imports in src resolve |
| Local entry-point resources | HTML stylesheet/script/favicon references resolve |
| Normal dist fidelity | Exported HTML, favicon and src match their generated dist copies byte-for-byte |
| Local launch smoke check | Unchanged server started successfully on temporary port 5189 and was stopped after testing |
| HTTP resources | `/`, `/kit`, `/lesson`, kit-elements.js, lesson-room.js, lesson-room.css and favicon.svg returned 200 |
| ZIP integrity | Final packaging checks CRCs and compares every archived entry with the package payload |

The 17 existing tests cover rhythm timing/rests, BPM spacing, major/minor third movement, scale intervals, localization placeholders and preference handling, pitch/notation independence, detents, dragging, fader math, piano layout, fret octave pitches, hit-target floors, chord checking, rhythm scoring and interval display data.

No new browser screenshot or device/audio test was performed for this packaging task. Runtime bytes are unchanged; included screenshots and previous browser validation notes are historical evidence, not new verification. Existing room QA previously exercised explanation step switching, practice reveal, retry/success, retained notes on return, repeat, instrument changes, language/notation changes and desktop/narrow layouts. Physical multi-touch, latency, offline font fidelity and deployment rewrites are not newly verified here.

## UI Kit consolidation verification — 2026-11-28

Scope: the 13 existing analog UI custom elements and the new `/library` documentation shell. Concurrent learning-block/playground work is retained but is not part of this UI inventory.

- Root `npm run check`: passed for all source and script modules.
- Root `npm test`: 26 tests passed in the current workspace. Two consolidation checks cover catalog completeness/unique routes/contracts and escaped shared native action markup. Existing model, localization and explanation tests remain passing.
- Root `npm run build`: passed; library source page and bundle generated alongside the preserved application/workshop/room outputs.
- All generated `nota*.html` scripts were extracted with an HTML parser and passed `node --check`, including the library bundle. Canonical token imports are inlined into the standalone styles; shared primitives precede consumers. Browser policy does not permit direct `file:` navigation, so standalone output received structural/syntax verification rather than a live file-page test.
- Browser: all 13 existing component pages rendered with six documentation sections, real previews, API/event tables and no console errors. Catalog membership is also checked against custom-element registrations.
- Browser interactions: button toggle activation and event details; continuous/25-position knob variant changes and keyboard endpoint; interval/chord checks with correct answers; piano keyboard note-on/note-off and disabled state; rhythm start/stop; explainer topic/step changes and retained step under Spanish localization; copyable source and copy action; section deep links retain the selected component.
- Browser room preview: actual `/lesson` loaded in the iframe; three explanation steps, practice unlock, incorrect-answer feedback and correct C-major completion passed. The canonical page/controller, rather than copied room markup, supplied the behavior.
- Responsive checks: 390px mobile navigation opens, search filters to Piano, choosing it closes the navigation, and body/main widths remain 390px. A 1280px desktop viewport was also checked; temporary viewport overrides were reset.
- Preserved `/kit` smoke check: the workshop rendered, tone remained 60%, all 25 piano keys were present and no console errors were reported after shared-style/primitive changes. The user's original Russian/solfège preferences were restored after preview tests.

Visual material values and interaction APIs were retained. Physical multi-touch, audible synthesis quality, hardware latency and a comprehensive accessibility audit remain unverified. Structural attribute update limitations, room-only practice styling and missing approved loading/error states are tracked in [COMPONENT_AUDIT.md](COMPONENT_AUDIT.md).

## Proportional Explainer and layer correction — 2026-11-28

The reusable pitch diagram uses cumulative absolute MIDI offsets and equal semitone units. The follow-up layout request puts markers and discrete connectors on y=100, step indicators at y=195, and midpoint interval labels/brackets at y=222/235. No additional segment rail remains. Existing note materials and count/bracket styles are retained; interval calculation logic is unchanged by the layer correction.

Root syntax checks, all 38 tests and the build passed. Browser DOM measurements verified [4,3], [3,4], [3,3], [4,4], [1,7] and a five-note [2,1,4,1] structure: exact segment counts, equal connector lengths and a common marker/connector axis. At 390px, all rendered connector lengths remained equal and the diagram scrolled internally. Playback, disabled state and existing Russian/solfège rendering passed without console errors. `/lesson` and `/kit` inherited [4,3] segment counts without lesson edits. The build validates standalone module syntax; live standalone HTTP smoke testing was attempted but the local test server was unreachable from the browser, so that visual check remains unverified.

The original proportional-visualization task adds optional `interval-structure` JSON configuration, documented in [COMPONENT_LIBRARY.md](COMPONENT_LIBRARY.md). The subsequent layer correction introduces no additional interface or musical-rule changes. Physical audio quality/touch testing is outside these browser checks.

## Pilot button style isolation — 2026-11-28

The pilot's broad button rule had applied blue host styling to the light-DOM Piano keys. `src/pilot.css` now targets only the export/reset buttons and the feedback/final-questionnaire form buttons for normal, hover and focus states. Form field rules are scoped to those forms, and the redundant pilot-wide `[hidden]` override was removed. The canonical Piano code and `kit.css` were not changed.

Root `npm run check`, `npm test` (43 passing tests) and `npm run build` passed; the build regenerated `dist/nota-pilot.html`. Browser smoke testing on `/pilot` showed ivory/black keys in lesson 1 practice and lesson 7's demonstration. Lesson 1 retained selected-note display, incorrect feedback, correct retry feedback, disabled keys after success and choice selection. Export/reset and post-lesson Save/Skip buttons retained their dark host appearance. `/kit`, `/student`, `/playground` and `/library#block-guided-practice` loaded with their existing controls. Every pilot Piano is created by the same Learning Block adapter and shares this stylesheet; there is no lesson-specific key rule. Held-key press styling and physical touch were not separately measured. No additional CSS collision was observed in the inspected controls.

## Course Catalog responsive refinement — 2026-11-29

The catalog retains its two real courses and adds four presentation-only localized mock courses. Data regression tests verify six unique course IDs, distinct illustrations, zero/partial/full mock completion, matching placeholder lesson counts, no real lesson IDs or destinations, and no writes to real learner storage. Existing progress and localization tests remain passing.

- Root `npm run check`, `npm test` (61 passing), and `npm run build` passed.
- Chromium/Playwright checked English and Russian at 1440, 1280, 1024, 768 and 390px. The first three widths render two columns and three rows; the last two render one column and six rows. All six images loaded at each width. Tile widths match their grid tracks, row neighbors have equal heights, and there are no external margins, inter-tile gaps, rounded corners or horizontal page overflow.
- Measured wide-screen tiles are 720×432 at 1440px, 640×384 at 1280px and 512×360 at 1024px. The narrower landscape layout allows additional content height. Russian copy expands the first single-column tile where needed without clipping. The logo header is 52px high; the compact catalog-title strip is approximately 49px high.
- Computed divider borders are single 1px lines: only the left edge of second-column tiles and the top edge of subsequent rows. Single-column tiles have only top dividers after the first tile. Native progress indicators show the fixture counts, including not started and completed states.
- First- and second-column real courses and both lower-row mock courses navigate to their matching details. Shared-element transitions finish without page errors, and catalog scroll position is restored on return. Mock lesson rows have no links to learning or assessment.
- Homepage selector defaults to English in fresh storage, supports arrow-key radio selection, and retains Russian after reload. It disappears when a legacy lesson modal opens and returns after closing. No language selector is present on catalog, details, lesson room, pilot or Student Preview. The saved preference survives these navigations; catalog/details render Russian. UI Kit workshop and library examples remain available.
- Generated `nota.html`, `nota-kit.html`, `nota-lesson.html` and `nota-library.html` loaded over local HTTP without JavaScript errors. The standalone homepage selector switches language; the standalone lesson has no language selector.
- Full-page desktop and mobile screenshots were captured in both languages. Desktop English and mobile Russian were visually inspected for copy/illustration collisions and divider continuity.

The first browser pass found 1024px horizontal overflow caused by the tile aspect ratio transferring its minimum height into a minimum width. Constraining tile width to the grid track resolved it; the complete viewport/locale batch passed after the fix. Verification used Chromium emulation; physical touch/audio quality and other browser engines were not tested for this layout task.
