# Learning blocks in the Nota UI Kit

## Inventory and migration status

The legacy [registry](../../ui/src/learning-block-registry.js) defines all 14 schema-v1 block types. Legacy pages use [learning-blocks.js](../../ui/src/learning-blocks.js). V2 and Storybook use the same typed [LearningBlock](../../packages/ui-kit/src/learning/LearningBlock.tsx) with core exercise and session contracts. The Pilot Interval story exercises the compact dial and readout against the actual course definition.

All 14 have live legacy documentation at `/library#block-<type>` and appear in Storybook through **06 Learning Blocks**. The original framework has one block implementation across hosts. The block rows below add evidence for individual configurations. All share light-DOM markup, host-owned layout and feedback materials in [`lesson-workshop.css`](../../ui/src/lesson-workshop.css), and the [schema-v1 contracts](../../ui/src/learning-contracts.d.ts). Legacy authored copy and most block chrome display in English. Embedded Kit components have their existing English, Russian, and Spanish UI translations. The Storybook Russian fixtures and block-chrome translations are UI-review material, separate from the English curriculum.

| Component | Purpose, implementation, and usage | States, dependencies, and limitations | Strategy |
| --- | --- | --- | --- |
| Introduction | `copy`; orient to an objective. Used in the theory and chord-reference templates, Student Preview and Pilot. | Short/long plain text and optional disclosure. Native `details`/`summary`; no direct completion event. Wraps with its panel. | Reuse with adaptation |
| Explanation | `copy`; explain a musical relationship. Used in the workshop theory/mixed presets, Preview, Pilot, and Experimental lessons. | Optional native disclosure; headings and text reflow. Legacy disclosure chrome is English. No built-in rich-text or notation editor. | Reuse with adaptation |
| Definition | `definition`; present a term and its explanation. Used in the intervals reference, Preview, Pilot, and Experimental lessons. | Strong term, copy and optional details. Term/pronunciation are authored data; no glossary behavior. | Reuse with adaptation |
| Interactive Demonstration | `demo`; explore a piano/fretboard note, configurable interval, or proportional Explainer diagram. Used in the templates, Preview and Pilot. | Actual Kit elements and Unified Instrument Viewport. Keyboard and pointer input qualify; hearing/understanding is not assessed. The diagram and instrument keep their existing internal scroll ranges. Fixed note ranges and native scroll labels remain. | Reuse with adaptation |
| Audio Example | `audio`; hear a configured group or sequence. Used in the interval reference, ear/mixed presets, Preview, Pilot, and Experimental lessons. | Kit Listen button emits configured MIDI, pattern and milliseconds. User gesture requests completion even if playback is unavailable. The block has no loading or sound-device status. | Reuse with adaptation |
| Comparison | `comparison`; compare two labeled examples. Used in Pilot and Experimental listening activities. | Two Kit actions, each replayable. Completes after both distinct examples have been requested. Stacked subpanels wrap copy. Completion is not an answer or confirmation of listening. | Reuse with adaptation |
| Practice Instructions | `copy`; present the instructions separately from the answer UI. Used in the chord reference and guided preset. | Plain copy and optional disclosure reflow. Similar wording also appears in each self-contained exercise and in the fixed Lesson Room task. Those content records have separate scopes. | Reuse with adaptation |
| Guided Practice | `exercise`; collect an answer with optional hints. Used in the note/chord references, Preview, Pilot and Experimental lessons. | Piano/fretboard or segments, initial and selected answers, hint, wrong/retry, and correct/locked. [`exercise-engine.js`](../../ui/src/exercise-engine.js) owns evaluation; live region announces selections and result. Limited attempts disable input. The fixed chord-room and chord-builder widgets duplicate parts of this presentation but retain distinct contracts. | Reuse with adaptation |
| Independent Practice | `exercise`; apply the same rules without showing hints. Used in intervals reference, mixed preset, Preview, Pilot and Experimental lessons. | Same presentation and engine as Guided Practice; the existing renderer suppresses hints. Sequence and pitch-class answers remain distinct. | Reuse with adaptation |
| Knowledge Check | `exercise`; verify a concept, optionally with replayable prompt and reference audio. Used in ear/review templates, Pilot and Experimental lessons. | MIDI or two to four stable choice values, feedback and attempts. Native radio-style controls provide arrow navigation and intentional empty selection. Authored option labels are separate from scoring IDs. | Reuse with adaptation |
| Hint | `hint`; let the learner reveal standalone help. Used in the Pilot and the documentation catalog. | Responsive native disclosure, evaluated separately from exercise hint count; host acknowledges the block. The title appears in both the surrounding heading and the disclosure in the original renderer. | Reuse with adaptation |
| Feedback | `feedback`; explain success or a misconception outside an exercise. Used by the documentation fixture. | `success` and `retry` accents, visible text. No live assertion on its own; interactive exercise feedback is announced by the exercise status region. | Reuse with adaptation |
| Summary | `copy`; restate the concept. Used in chord/lesson templates, Preview, Pilot, and Experimental lessons. | Text and optional details. Reflows at narrow widths; acknowledgment belongs to the host. | Reuse with adaptation |
| Lesson Completion | `copy`; present closing text. Used in the chord reference, Pilot and Experimental lessons. | Closing panel is authored copy. Required-block completion and assessment remain session outcomes. The room result panel and Pilot course questionnaire have separate host behavior. | Reuse with adaptation |

## Hosts and duplicate patterns

| Existing source and usage | Status in this foundation |
| --- | --- |
| [`lesson-renderer.js`](../../ui/src/lesson-renderer.js), [`lesson-session.js`](../../ui/src/lesson-session.js), Library previews, JSON Playground, Student Preview, Pilot and Experimental Courses | The block Storybook adapter remains smaller than the lesson host. Shell navigation, acknowledgment, restart, assessment, learner-state serialization, and community/business rules stay outside the shared UI block. Existing host interactions remain available on their current routes. |
| [`lesson.html`](../../ui/lesson.html), [`lesson-app.js`](../../ui/src/lesson-app.js) and [`lesson-room.js`](../../ui/src/lesson-room.js) | Fixed C-major layout duplicates some task controls, standalone feedback, progress and next actions. Defer replacing the room while its exact DOM, stage transitions, instrument changes and copy are covered only by its existing host. |
| [`kit-learning.js`](../../ui/src/kit-learning.js) workshop chord builder and interval meter | Exercise and demonstration goals overlap. The widgets own fixed challenge rules, controls and preview wiring. Defer consolidation until their interactions have parity fixtures. The generalized Guided Practice and Explainer stories already use the framework types. |
| [`lesson-workshop.js`](../../ui/src/lesson-workshop.js) and [`playground.html`](../../ui/playground.html) | The internal preset select, JSON editor, file input and live validation/reporting remain authoring tools. Their persist/validation responsibilities do not transfer to LearningBlock. |
| [`pilot-app.js`](../../ui/src/pilot-app.js) and [`pilot.css`](../../ui/src/pilot.css) | Course progress, resume, optional feedback forms and research data controls stay host-specific. Storybook uses a separate fixture with no Pilot storage or reporting import. The legacy Pilot styles reach into block headings and nested Kit buttons in lesson cards. Its form styles are scoped to the feedback and questionnaire forms. The migrated block styles use a scoped module. Storybook loads the Kit styles for Learning Blocks and omits the Pilot and workshop styles. |

## Public contract

Import `LearningBlock` and its types from `@nota/ui-kit/learning`. Supply validated structured `block` content and the matching `exercises` map for any exercise reference. Keep those definition objects stable during ordinary React renders. Changing the block type, ID or exercise ID remounts its interaction state. To reset or move between incompatible content revisions under the same ID, set a React `key` that includes the revision or session ID. Changing display copy or locale under the same IDs keeps the local interaction state. The existing renderer uses text nodes for authored content.

```tsx
import { LearningBlock } from '@nota/ui-kit/learning';

<LearningBlock
  key={`${revision}:${block.id}`}
  block={block}
  exercises={exercises}
  text={translateBlockChrome}
  onAttempt={recordAttempt}
  onComplete={recordBlockInteraction}
  onPlay={playExample}
/>
```

| API | Contract |
| --- | --- |
| `inLesson` | Selects nested lesson heading semantics and hides the documentation-only type label. The surrounding host owns page headings and progress controls. |
| `text(source, values?)` | Optional formatting for renderer chrome, with the original English copy as fallback. Supply translated titles, authored prose and option labels in the definition. MIDI, answer values and musical spelling remain independent of prose. |
| `onAttempt(attempt)` | Receives a grading result from the existing exercise engine, including block/exercise IDs, answer, correctness, attempt ordinal and hints used. Wrong and correct attempts both emit. |
| `onComplete(blockId)` | Receives a qualifying interaction or a correct submission. An interactive block can request completion more than once. Hosts handle acknowledgment and deduplicate local credit. No course availability, mastery, cooldown, storage or account work occurs here. |
| `onPlay({notes, pattern, durationMs})` | Optional audio request to the host. Existing note events use `onNoteOn({midi, voiceId, timbre, source})` and `onNoteOff({midi, voiceId})`. Diagrams request activation through `onStartPlayback` and cleanup through `onStopPlayback`. Hosts should scope and cancel playback for this block. |

The component's scoped CSS owns the panel, typography, spacing, disclosure focus and feedback colors. It uses the shared surface, border, text, focus, warning and success tokens. Existing Kit selectors own physical key dimensions, keyboard focus, pressed/sounding visuals, and instrument scrolling. Put width constraints on the parent. The migrated host configures focused piano shortcuts so one example cannot respond to another example's keystrokes in documentation.

## Storybook verification targets

- **Guided Practice** uses the approved `pilot-04-major-triad` / `guided-chord` definition. Cover keyboard input, scoped letter shortcuts, hint, wrong C–E♭–G, clear, correct C–E–G in a different octave/order, feedback, attempt events and disabled completion. The Guitar, Russian, Compact, and Limited Attempts stories are fixture variants of the same block.
- **Block Catalog** covers the other 13 variants with the original documentation configurations. The Choice Flow checks keyboard radio interaction and stable value grading. Comparison Flow verifies both requests are required. Long Russian Explanation checks Cyrillic and expanded copy in a narrow host. Interactive Demonstration uses the existing proportional D♭–F–A♭ diagram.
- Both themes use the same markup, data and events. Storybook's audio adapter uses [`KitAudio`](../../ui/src/kit-audio.js) and releases voices/timers on hide, navigation and unmount. Physical touch accuracy, audible output quality and screen-reader testing require actual devices. Per-note disabled areas, an adaptive hint policy, and a generic rhythm assessment are unimplemented capabilities.
