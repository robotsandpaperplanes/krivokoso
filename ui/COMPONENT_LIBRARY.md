# Nota component library — implemented API

Open [/library](http://127.0.0.1:5173/library) for the interactive reference. Each of the 13 existing custom elements has a dedicated page; variants share that page. The [consolidation audit](COMPONENT_AUDIT.md) records coverage, overlap decisions and remaining inconsistencies.

This inventory describes existing components only. Source code and the unchanged `INTERFACE-KIT.md` provide implementation detail. No dashboard component or new curriculum has been added to this export.

## Architecture and integration

Native custom elements render into light DOM, without a framework, Shadow DOM, npm packages or generated component dependency. Import `src/kit.js` using a browser ES module to register all 13 existing elements. Direct registration-module imports remain compatible. `NotaControl` is the shared base in `src/kit-elements.js`; subclasses are registered under their element names. `nota-lesson-room` extends HTMLElement separately and does not inherit base feedback/disabled APIs.

Use `<body class="nota-kit">` and `src/kit.css` for the existing environment. The stylesheet contains global/reset/page rules as well as controls. `kit.css` imports the canonical `kit-tokens.css`; `kit-primitives.js` shares native action markup across widgets. Preserve stylesheet order in compositions.

| Module | Registers / supplies |
| --- | --- |
| `kit.js` | Public registration entry, without page controllers or audio wiring |
| `kit-primitives.js` | Shared escaping/native action-button renderer |
| `library-catalog.js`, `library-app.js` | Documentation metadata and host; not imported by production controls |
| `kit-elements.js` | Button, toggle, segments, knob, fader, piano, fretboard; exports `NotaControl` |
| `kit-learning.js` | Rhythm pad, chord builder, interval meter |
| `kit-display.js` | Digital lesson / live display |
| `kit-explainer.js` | Information display; imports its localized data/timelines |
| `lesson-room.js` | Stage coordinator for the exact room markup in `lesson.html` |
| `kit-audio.js` | `KitAudio` synthesis and feedback engine, not a visual element |
| `kit-i18n.js` | Shared localization, notation and preference helpers |
| `kit-app.js` / `lesson-app.js` | Existing page-level audio, controls and exercise wiring |

## Shared API and state

Controls derived from `NotaControl` support `disabled` and `feedback="success|retry"`, `feedback-message`, `setFeedback(state, messageOrFunction)`, and `clearFeedback()`. Feedback creates a symbol plus live status copy and links child controls with `aria-describedby`. It does not change the value or automatically play sound. `label` is an attribute translated through the existing dictionary, not a general writable property setter.

States: resting, hover, pressed/dragging, selected/on, disabled, keyboard focus, success and retry. Instruments additionally show sounding notes; explanations show revealed/pending/playing and completion; rhythm has counting/running/result states. Hover uses styles only. The workshop's `data-preview-state` is a visual gallery mechanism, not a production state API.

Base `emit()` sends bubbling, composed CustomEvents. Programmatic property/attribute changes synchronize visuals without simulating user events. The room emits native CustomEvents with `bubbles:true` (no explicit `composed:true`). Boolean attributes use presence: `disabled="false"` is still disabled; remove it to enable.

Set structural configuration before insertion: segment `options`, range limits/positions/format, toggle variant and button icon are not all observed for runtime structural updates. Supported mutable properties are listed below; do not assume a setter for every attribute.

## Implemented controls

| Element | Configuration / properties | Events and interaction | Usage |
| --- | --- | --- | --- |
| `nota-button` | Attributes `label`, `icon`, `tone`, `value`, `disabled`, `toggle`, `selected`; inherited `disabled` property | `activate` with `{value, selected}`; click/tap/Enter/Space. `toggle` flips `selected`; exposes aria-pressed | Ivory default, `tone="dark"` or `amber`. Icons: `play`, `stop`, `arrow`, `reset`, `sound`. Action text is retained in current implementation |
| `nota-toggle` | `label`, boolean `checked`, `disabled`, optional `variant="rocker"`; properties `checked`, `disabled` | `input` then `change`, `{value:boolean}`; native button with switch role | Sound, labels and other binary settings |
| `nota-segments` | JSON `options` with up to four `{value,label}` objects; `value`, `label`, `disabled`; properties `value`, `disabled` | `input`, `change`, `{value:string}`; radio group; arrows wrap, Home/End select endpoints | 2-, 3- and 4-way choices. No separate component per segment count |
| `nota-knob` | `min` 0, `max` 100, `step` 0.1 defaults; `value`, `positions`, `format`, `base-note`, `unit`, `label`, `disabled`; property `value` | `input` during editing, `change` on commit; `{value:number,source:'pointer'|'keyboard'}` | Drag up/right to increase, down/left to decrease; Shift fine control; arrows/PageUp/PageDown/Home/End. Continuous and stepped forms use the same element |
| 25-position knob variant | `min="0" max="24" positions="25" format="note" base-note="48"`; value 0–24 | Same knob events; exactly 25 detents and 270° travel | Demonstrated range C3–C5. This is a configured knob, not a new custom element |
| `nota-fader` | Same range API; default 0–100, step 0.1; common page usage step 1 | Same range events and slider keyboard controls; vertical tap/drag, top = max | Output level, value formatting defaults to percent |
| `nota-piano` | `labels`, `disabled`; properties `labels`, `disabled`; `allNotesOff()` | `noteon` `{midi,voiceId,timbre,source}`; `noteoff` includes voice metadata; held pointer/key notes, glissando, multiple pointers | Fixed C4–C6, 25 notes. White/black keys, wood sides, note lamps and scroll rail |
| `nota-fretboard` | Same instrument API | Same note events; arrows move frets/strings, Home/End frets 0/12, Space/Enter plucks | Six strings, top-to-bottom MIDI `[64,59,55,50,45,40]`; frets 0–12, open string included. Fixed standard tuning |

Range `unit` defaults to `%`; `format="note"` uses `base-note + value`. Invalid numeric values are snapped/clamped by `kit-model.js`. For predictable behavior, supply valid nonzero ranges and at least two positions when using detents.

Piano shortcuts are defined by `KIT_SHORTCUTS`: A/W/S/E/D/F/T/G/Y/H/U/J/K/O/L/P/;/′ cover C4 through F5. Focused keys also support chromatic arrow navigation, endpoints and Enter/Space. Letter labels are not a full computer-keyboard mapping for every visible key. Pointer release/cancel, blur and visibility cleanup stop notes.

### Instrument Viewport

Wrap either or both canonical instruments in a `div.nk-instrument-viewport` from `kit.css`. Keep the instruments as direct children and set `hidden` on the inactive instrument. The lesson room uses this pattern to switch instruments in place. Learning Blocks use it for note selection and playable demonstrations. The [Piano](/library#piano) and [Fretboard](/library#fretboard) previews include the instrument selector, a Compact width setting, and copyable markup.

The viewport fills the width of its parent and aligns both instrument shells at the top. Its surface height is based on the taller of six fret rows with 40 px of fretboard trim and the nominal 191 px keyboard scaled by `--nk-scale` with 39 px of piano trim. Each instrument keeps its own key or fret geometry and scroll range. The viewport also includes surface padding and space for the scroll control, even when all notes fit. Set the available width on the parent and let the viewport take its intrinsic height.

The legacy prototype imports the same sizing rules from `instrument-viewport.css` and uses the playing row with its existing native scrollbars. Its note range, rendering and scoring remain part of the legacy app.

`--nk-scale` scales visual details and the nominal keyboard height. `--nk-hit` controls the minimum note target and is also used to size the fret rows and scroll control. Default targets are 44 px for PC and at least 56 px for coarse pointers, with the kit's explicit PC mode available. At narrow widths the note surfaces scroll horizontally, preserving playable keys and frets. The viewport has no height or aspect-ratio attribute. Both instruments retain their fixed note ranges. Keep changing host feedback in a stable region outside the viewport. The lesson monitor supports reserving feedback height through `setPractice({count, message, status, reserveMessages})`, where the optional `reserveMessages` array contains the possible localized strings. Set `stable-readouts` on the lesson monitor before connecting it to keep its live audio readouts the same height as their content changes. Long readouts can scroll.

## Implemented learning components

### `nota-rhythm-pad`

Module: `kit-learning.js`. Attributes: `tempo` (default 90, clamped 40–200 BPM), `disabled`, inherited feedback. Methods include `stop()` (cancel/reset round), `start()` and `hit()` used by its UI. Starts with four count-in beats, then scores eight taps with early/on-time/late feedback. Can also be struck freely. Space/Enter operates the focused pad. Disconnect, focus loss and page hiding cancel playback.

Events: `audio-unlock` `{}`, `padstrike` `{}`, `rhythmbeat` `{accent,delay}` where delay is seconds for host audio scheduling. This component does not inherit the room's completion logic. Device latency is uncalibrated.

### `nota-chord-builder`

Module: `kit-learning.js`. Attributes: `disabled` and inherited feedback. UI chooses major/minor, selects up to three notes, listens, clears and checks. Internal `notes` Set and `quality` are implementation state, not general configurable exercise attributes. Default training is C major/minor; the UI supplies note toggles and filled sockets. Sound requests emit `audition` `{notes,pattern:'together'}`; checking emits `answer` `{correct,exercise:'chord'}`. Invalid/full selection gives retry feedback. Programmatic arbitrary-root exercises are not implemented.

### `nota-interval-meter`

Module: `kit-learning.js`. Attributes/properties: integer `value` 0–12, `disabled`, inherited feedback. C4 root is fixed. Range input changes the interval; root/target/sequential/together playback and a perfect-fifth challenge are provided. Emits `input`/`change` `{value}`, `audition` `{notes,pattern:'together'|'sequence'}`, `answer` `{correct,exercise:'interval'}`. UI labels show both traditional name and semitone count. The later proposed “big three / малая тройка” terminology is not implemented.

### `nota-lesson-display`

Module: `kit-display.js`. Attributes: `interval` (fallback explored distance), `mode="practice"`, `disabled`, inherited feedback. Default mode shows five existing chord-teaching sentences, previous/next/restart actions, seven-segment counter and progress marks. `setNotes(midiArray)` updates live pitch/chord information; two simultaneous notes update the live interval. `audition` provides the example notes; `lessonstep` provides `{step}` (zero-based).

`setPractice({count=0,message='',status=''})` updates selected-note count and task feedback in practice mode. The room stylesheet hides the default teaching navigation and progress in this mode. Hosts must supply feedback text; mode alone does not define a complete exercise. Status values in the room are empty, `retry` and `success`. On key release, live sounding-chord data clears even though the separate answer sockets retain selected notes.

### `nota-explainer`

Module: `kit-explainer.js`; CSS: `kit-explainer.css`; content: `kit-explainer-data.js`. Attributes: `topic` (default fallback chord), `catalog`, `complete-label`, `disabled`, inherited feedback. `catalog` includes workshop header and topic selection; omit to embed one focused topic. Set catalog before connection. The optional `complete-label` replaces the final action text and supports host transition on completion.

| Topic | Content |
| --- | --- |
| `pitch` | Low/high notes and octave |
| `semitone` | Neighboring pitches, whole tone and E–F |
| `interval` | Major third and perfect fifth |
| `chord` | Root, third, full C major |
| `quality` | Major/minor third comparison |
| `scale` | Major-scale semitone pattern |
| `rhythm` | Quarter/eighth notes and rest |
| `tempo` | Same four beats at 60/90/120 BPM |

Each has three localized steps. `changeStep(0…2)` selects a step, `play()` starts its sound/highlight timeline and `stop()` cancels it. Topic changes return to step 0. Language/notation changes retain topic/step and stop playback. Timers and highlights clean up on disconnect/blur/visibility change. `explanationTimeline(topic,step)` is a pure exported helper with millisecond timing and silent rest frames.

Events: `explainstart` `{topic}`, `explainframe` `{at,duration,notes?,percussion?,accent?,beat?,rest?,group?}`, `explainstop` `{}`, `explainstep` `{topic,step}`, `explaincomplete` `{topic}`. Host audio wiring is required. Three numbered step buttons, arrows, previous/next and listen/stop remain implemented. Default completion shows a complete fragment and repeat action. No persisted lesson completion is implied.

### `nota-lesson-room`

Module: `lesson-room.js`; integration: `lesson.html`, `lesson-app.js`; CSS order documented in `DESIGN_SYSTEM.md`. This is a composed coordinator bound to the existing descendant IDs and DOM structure, not a standalone drop-anywhere exercise generator.

It contains the stage navigation, instrument segments, `nota-explainer`, folded explanation summary, `nota-lesson-display mode="practice"`, task buttons/sockets, sound controls and full-width piano/fretboard. Phase is `explanation` initially; completion of the explainer unlocks `practice` and animates its entrance. Return to explanation retains step and answer. Hidden instruments are disabled. Instrument switching clears the attempt and completion; language/notation switching preserves them.

Methods: `show('explanation'|'practice')`, gated by unlocked state; `setCompleted(boolean)`. Internal session state is `phase`, `unlocked`, `completed`; there is no attribute-driven lesson data API. Events: `roomphase` `{phase}`, and `roomcomplete` without detail when newly completed. `lesson-app.js` handles C major answer collection/evaluation and audio. Three pitch classes are collected, a fourth distinct one replaces the oldest; any octave is accepted. Correct checking enables result/repeat. Reload starts again at explanation.

## Supporting UI already present

The workshop has native HTML language and notation radio groups, Auto/PC/Touch sizing controls, a scale slider, hitbox visualization, sound/UI-feedback switches, state samples and lamps/readouts. These are page-composed UI, not additional custom-element APIs. The lesson room has similarly page-specific success and summary panels. Do not mistake images of dashboard icon buttons for existing controls.

## Audio and localization

`KitAudio` owns synthesized voices, mute/tone/level, UI effects, previews and metronome beats. `noteon`/`noteoff` must be wired to `startNote`/`endNote` in the host. Previews use `note`, cleanup uses `stopPreviews` or `stopAll`. `nota-audio-notes` on window provides active pitches for displays. Audio begins after interaction; no microphone/MIDI or recorded samples exist.

`getKitPreferences`, `setKitPreferences`, `kitNote`, `kitSpelling`, `kitChord`, `kitInterval`, `kitSemitones`, `kitText`, and `bindKitText` keep translated labels separate from MIDI/scoring. Languages are en/ru/es; notation letters/solfège is independent. Preference storage uses `nota-kit-preferences-v1` with session fallback. Do not replace pitches with translated strings in task logic.

## Course navigation views

[`src/course-view.js`](src/course-view.js) composes three light-DOM views. Load [`src/course.css`](src/course.css) after the kit stylesheet. The views use shared typography, colors, focus rings and the existing language preference. Their host supplies course content, completion counts, lesson states and navigation destinations.

| Export | Inputs and behavior |
| --- | --- |
| `renderLanguageSelector` | `locale`, optional `onLocaleChange`. Reusable EN/RU/ES arrow-key radio group for the application homepage. It sets the existing kit preference and emits `nota-preferences`. |
| `renderCourseHeader` | `locale`, optional `catalogHref`. Compact brand header; `catalogHref` adds the Back link on detail pages. It contains no language selector. |
| `renderCourseCatalog` | `courses`, `locale`, `detailsHref(course)`. The edge-to-edge grid uses two columns from 1024 px and one below. Each tile is one native link with a heading, description, illustration and native progress indicator. |
| `renderCourseDetails` | `course`, `locale`, optional `lessonHref(lesson, course)` for navigation. It reuses the tile presentation as a hero and shows an ordered learning path. Available, completed and in-progress lessons can link to the existing lesson host. A `locked` state, when supplied by the host, has no link. Screen readers receive translated marker statuses and progress counts. |

The shared presentation uses `data-course-container` (course ID) and `data-course-shared` (title, description, illustration and progress) as transition hooks. The route host owns history, focus restoration, and reduced-motion policy. The views render the supplied lesson state without computing prerequisites or writing progress. `course-mock-data.js` supplies four isolated presentation fixtures with noninteractive placeholder lesson lists; their progress is never persisted or passed to learning hosts.

## Implemented versus conceptual

| Item | Status |
| --- | --- |
| Workshop controls, instruments, state gallery, learning widgets | Implemented source |
| Eight-topic information display and live feedback display | Implemented source |
| First-chord room: explanation → practice → result | Implemented source |
| Original four-lesson app/studio and its local progress UI | Implemented older application, distinct style/state |
| New analog personal dashboard with sequential lesson unlocking | Image concept only |
| Per-lesson piano/guitar completion pictograms | Image concept only |
| Dashboard recap/full-replay icon buttons and minute-long recap flow | Image concept only |
| Authorization screen/accounts | Planned later; no implementation |
| New first lesson “12 steps to the next octave” | Conversation plan only |
| Informal numeric interval names (“большая тройка”, etc.) | Discussion only |

Concept references are in `references/conceptual/`. They do not expand the implemented component inventory. All unresolved items are tracked in `UNRESOLVED_ISSUES.md`.

## Interactive documentation usage

Select a component in `/library` or open `/library#button`, `#toggle`, `#segments`, `#knob`, `#fader`, `#piano`, `#fretboard`, `#lesson-display`, `#explainer`, `#rhythm-pad`, `#chord-builder`, `#interval-meter` or `#lesson-room`. Section links preserve the component and preview state. Use the property panel or Try buttons to compare variants; live event output and copyable source accompany every element preview. The lesson-room page loads the canonical room rather than duplicating it.

Documentation prose stays English, matching this reference. Preview language/notation preserve the existing independent preferences. Input mode and scale expose the existing PC/touch target sizes. Only one piano specimen is active on its page, preventing overlapping global shortcut listeners. Variant replacement and page changes clean up audio and component timers.

To add a UI component, implement/register it in a production module, include it in `kit.js`, add one catalog record with variants, states and contracts, and update standalone build module order. `test/library.test.mjs` checks catalog coverage against registrations. Do not create documentation-only copies of production controls.

## Learning Blocks documentation

`/library` now includes a separate Learning Blocks group, with 14 educational block pages using actual reusable implementations. `/playground` previews/edit/imports schema-v1 JSON lessons. These compositions reuse the UI components above and keep answer rules in `exercise-engine.js`. See [block contracts](../docs/LEARNING_BLOCKS.md), [lesson schema](../docs/LESSON_SCHEMA.md) and [authoring](../docs/CONTENT_AUTHORING.md). Existing fixed-content widgets and room retain their original APIs.

### Proportional Explainer pitch diagrams

Explainer pitch, interval, chord, quality and scale diagrams derive horizontal positions from absolute MIDI offsets, with one equal spatial unit per semitone. Every adjacent-note interval has a discrete connector on the common horizontal note axis. Equally spaced semitone-count indicators sit below it; interval brackets and their centered length labels form the third layer below the indicators. Markers retain their existing styling and naturally overlay the connector at endpoints. Wide structures scroll rather than redistribute notes; SVG scaling is uniform.

An additive, optional observed attribute supports independent configurations:

```html
<nota-explainer interval-structure='{"root":60,"intervals":[3,4],"labels":["C","E♭","G"]}'></nota-explainer>
```

`interval-structure` is a JSON object: `root` defaults to MIDI 60; `intervals` is a nonempty array of positive integer semitone gaps, with cumulative pitches remaining within MIDI 0–127. Optional `labels` supplies one nonempty spelling per note (up to eight characters); spellings affect labels only and preserve enharmonic choices through `kitSpelling`. Defaults include octave names, so crossing an octave is unambiguous. Arbitrary note counts are supported within the MIDI range. Invalid configuration shows a diagnostic and disables audition.

Custom mode replaces topic copy with generic localized interval copy and hides topic-specific navigation. Listen uses the configured pitches, sequentially then together, through the existing `explainstart`/`explainframe`/`explainstop` contract. Existing topic attributes, step behavior, playback and events remain compatible; removing the attribute returns to the selected topic. The library includes major, minor, diminished, augmented, asymmetric [1,7], four-note and octave-crossing examples.
