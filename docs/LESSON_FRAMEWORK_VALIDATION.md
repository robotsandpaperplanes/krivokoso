# Historical lesson framework validation

This dated record describes the original hosts at [the archive tag](https://github.com/robotsandpaperplanes/krivokoso/tree/archive/nota-v1-final). Use [current verification](architecture/VERIFICATION.md) and [authoring](CONTENT_AUTHORING.md) for maintained commands.


Validation performed on 2026-11-28 using the root npm commands and a local Playwright Chromium session. Source development server: port 5174 (5173 was already in use). No npm dependency was added to the project.

| Layer | Evidence |
| --- | --- |
| Authoring contracts | Typed schema-v1 declarations and semantic validator; all five templates, three recovered compositions and fourteen block-preview configurations validate |
| Pure exercise rules | Pitch-class sets accept other octaves and reject incorrect thirds; ordered MIDI sequences preserve pitch/order; choices compare values; retry limits prevent extra submissions |
| Session boundary | Required versus optional block completion, attempt history, assessment reporting, copied report data, repeated-instance state and source isolation tested |
| Browser interaction | Ear-training wrong answer → explanatory feedback → hint → correct answer → completion; Previous retains answer/result; report contains both attempts and hint count |
| Documentation application | All fourteen registry entries render real previews; guided practice works; section navigation retains preview state; comparison requires listening requests for both examples |
| Recovered lessons | Meet the notes (C/D/E), A little distance (second/third/fifth), and C-major construction completed in the generic renderer using actual piano controls |
| Flexible templates | Knowledge-review assessment passes; mixed practice-first and theory-focused templates complete; demonstration and audio interactions enable navigation |
| JSON-only authoring | Custom ID and optional hint added through JSON without renderer changes; optional block can be skipped; unsupported schema/type diagnostics preserve last valid preview |
| Responsive layout | Library comparison and Playground exercised at 390×844 with no document-width overflow; screenshots visually inspected |
| Standalone delivery | `nota-playground.html` executes a configured C → E exercise; `nota-library.html` renders and completes the interactive demonstration; build checks syntax of all flattened module scripts |

Root syntax check, full test suite (29 tests at this checkpoint), and build pass. Browser artifacts and reproducible interaction scripts are under `output/playwright/`. The original component catalog's tests remain in the suite. The existing lesson room still completes C-major practice after its three explanation steps; the workshop plays/stops its chord preview, and the existing Button documentation emits activate normally. JSON upload/download and keyboard input are covered by the authoring smoke check. A JSON-configured fretboard exercise succeeds, finite retry exhaustion disables submission, and restarting resets the attempt. The interval demonstration uses a configured MIDI root in source and standalone previews.

Optional Google Fonts requests can fail in the test environment; CSS system fallbacks remain usable. No application page exceptions were observed in the framework checks. Browser playback requests and voice cleanup were exercised; physical touch, audible quality, device latency and a complete accessibility audit were not performed. Assessment is local reporting, not approved mastery/progression. The application does not yet have a production catalog/availability/persistence contract.

## Student Preview vertical slice — 2026-11-28

Independent QA reviewed the three structured records in `ui/src/student-content.js`, the preview catalog/session adapter, the shared renderer's learner presentation and host integration. The catalog reuses existing prototype material with explicit provenance. Source topic groups demonstrate cross-topic prerequisites without adopting a production track taxonomy. A source instruction to listen to C major together initially lacked a playback action; integration resolved it with the existing `audio-example` block.

| Area | Observed result |
| --- | --- |
| Music and content | C/D/E note identities, major second/third/perfect fifth above C4 and C-major C/E/G answers align with explanations. Interval prompts identify exact octave/order; note/chord tasks accept other octaves. Guided hints and incorrect feedback explain the configured task. |
| Complete learner journey | All three lessons completed in `/student` and generated `nota-student.html`, using actual piano controls. Wrong notes, reversed intervals and a minor triad are rejected; clearing/retrying and correct answers succeed. Required steps gate Next; Finish lesson returns focus to selection. |
| Temporary prerequisites | Intervals begin locked until notes finish; C major begins locked until intervals finish. Previous and lesson switching retain collected answers/results; restart resets the chosen attempt while keeping completed-lesson credit and repeat access. Reload clears all preview credit. |
| Shared implementation | Learner presentation hides block type/developer labels and uses Got it/Restart lesson. Playground keeps Mark as read/Restart preview; library block previews use the same renderer. Six new unit tests cover catalog validation, graph cycles/references, complete prerequisite journey, repeat/reload semantics, isolated state and music evaluation. A fourth content-only lesson with reordered existing blocks validates and completes without changing host code. |
| Audio lifecycle | Browser audio-note events confirm user-triggered playback. Pending second notes are cancelled on step navigation, lesson switching and a dispatched blur event. Sound off survives switching and suppresses audio-note playback events. Source inspection confirms visibility/pagehide/destroy cleanup; actual device backgrounding was not separately exercised. |
| Keyboard and layout | Focused piano key responds to Space and submits C correctly. Source and standalone were exercised at 1440×1000 and 390×844 with no document-width overflow; screenshot captures were visually inspected. The skip link is offscreen at `top:-80px` without focus; refreshed captures remove the focus/scroll artifact over the header. |
| Regression checks | Playground ear-training wrong answer → hint → correct → completion passed; developer controls retained. Library guided-practice completed, workshop chord play/stop worked, existing room rendered, and standalone Playground practice/library demonstration passed. No application page exceptions observed. |

Root `npm run check`, `npm test` (35 passing tests after the six preview tests) and `npm run build` pass. The build validates all flattened standalone scripts. The browser blocks direct `file:` navigation, so generated standalone bundles were exercised through a temporary localhost static server rather than asserting filesystem-open behavior. Reproducible scripts and source/standalone desktop/mobile captures are under `output/playwright/student-*`.

No critical issue remains from this review. No UI control, block type, exercise evaluator, dependency or production progression policy was added. Remaining limitations are authored content translation, approved production curriculum/track/prerequisite policy, persistence/version migration, physical multi-touch, audible synthesis quality/device latency and a full accessibility audit. See the [implementation plan](IMPLEMENTATION_PLAN.md) for the next integration decisions.

## Ten-lesson pilot course — 2026-11-28

Independent QA checked the ten authored pilot definitions, versioned local progress, lesson-state restore and both delivery formats. The pilot content uses schema v1, the existing Learning Blocks and Exercise Engine. Its lesson prerequisites are empty; the 12-day schedule is advisory. The first and final lessons use comparable pitch, ordered-interval, chord-set and neutral A/B choice tasks on C and F roots respectively. The first audio pair uses C major then C minor; the final pair reverses major/minor order on F. Pitch-class chord answers accept inversions and octave changes; ordered pairs reject reversed or transposed answers. The delayed-retrieval lesson places recall before its optional recap.

Five focused tests in `ui/test/pilot-course.test.mjs` cover catalog validation, musical answer semantics, first-attempt preservation across retries/restart/reload, hint/retry and session timestamps, course completion, feedback/questionnaire, export/reset and stale-state rejection. Root `npm run check`, `npm test` (43 passing tests) and `npm run build` pass. An initial flattened-bundle name collision was found and repaired before final build verification.

Chrome at `/pilot` displayed the learner overview, objectives, all ten available lesson cards, progress, export/reset and no development controls. In lesson 1, QA completed the introduction and piano demonstration, submitted an incorrect D4 for the C task, then reloaded; the page automatically reopened step 3 of 8 with the selected D4 and retry feedback intact. The generated `nota-pilot.html` loaded through a local static server; its first lesson opened and advanced to the playable piano demonstration. Source review identified an unsaved-form redraw risk; the host now renders feedback and the final questionnaire only on a transition, preserving draft entries while lesson progress reports arrive.

Browser checks observed control activation and saved state, not audible tone distinction. Physical touch, mobile layout, device latency, full accessibility review and a browser journey through every lesson were not completed in this QA pass. The local server needed sandbox escalation because the default sandbox rejected binding to `127.0.0.1`.

## Experimental curriculum expansion

Independent QA validated all 35 lessons across 64 seeds. All 35 completed and restored through the existing session API. The 14 expansion tests cover interval and chord spellings, all 11 qualities, voicings, answer modes, the six fixed listening items, deterministic practice, reload, and retention of a newer practice set when an older tab reports. The Pilot lesson definitions, controller and progress adapter match the approved baseline. The full suite passed all 57 tests. Root syntax checks and the production build passed, including flattened script validation.

Chromium opened all 35 lesson links from the catalog. At 390 CSS pixels, a full lesson in each of the seven courses exercised the shared controls, including proportional demonstrations, pitch selection, exact-spelling choices, root and chord replay, and the fixed listening assessment. A wrong generated answer, revealed hint, and selected keys survived reload. A correct retry completed the exercise, an explicit new set changed the practice, and restarting reused the current seed. The browser confirmed that experimental practice left the saved Pilot record intact. All standalone entry points loaded over local HTTP.

The curriculum uses equal-tempered tuning, close voicings and the shared two-octave piano for exact construction. Progress is local to the browser. The experimental assessment permits retries and provides lesson-local results. Audible quality, device latency, physical touch and a full accessibility audit remain open. Target-device listening and learner testing should precede a curriculum release decision.
