# Learning blocks

The [registry](../ui/src/learning-block-registry.js) defines educational metadata and a shared renderer key. [Implementations](../ui/src/learning-blocks.js) compose existing controls; no implementation contains lesson-specific teaching copy. [Typed configurations](../ui/src/learning-contracts.d.ts) map every block type to its interface. Each type has a live documentation page at `/library#block-<type>`, with preview, configurations, states, properties, behavior, examples and limitations. Previews use `LessonRenderer` and the production registry.

## Inventory validation

The request dated 2026-11-28 establishes this framework scope. The [recovered inventory](../curriculum/content/README.md) supplies evidence for explanation, definition, musical demonstration, listening, comparison and practice. Existing room behavior supplies instruction, hint, feedback, summary and completion examples. Introduction, guided/independent practice and knowledge checks are reusable presentation roles requested for the framework; they do not approve the earlier five-stage lesson proposal or a mandatory sequence. Ear-training and review configurations remain architecture demonstrations.

| Type | Educational purpose | Required configuration | UI / interaction | Completion |
| --- | --- | --- | --- | --- |
| `introduction` | Orient to the objective | `text` | Prose, optional disclosure | Acknowledge |
| `explanation` | Explain a relationship | `text` | Prose, optional disclosure | Acknowledge |
| `definition` | Define terminology | `term`, `text` | Term and prose | Acknowledge |
| `interactive-demonstration` | Explore musically | `text`, `component` | `piano`, `fretboard`, `interval` (knob with MIDI root and optional 0–12 value) or `explainer` (proportional diagram with `intervalStructure`) | Play, change or request playback |
| `audio-example` | Hear an example | `text`, `notes`, `pattern`, `durationMs` | Kit button / host `KitAudio` | Request playback |
| `comparison` | Contrast examples | `text`, two `examples` | Each example has `label` and audio configuration | Request both examples |
| `practice-instructions` | Set up a task separately | `text` | Prose, optional disclosure | Acknowledge |
| `guided-practice` | Apply with support | `exerciseId` | Configured instrument or segments; check, clear, hint | Correct submission |
| `independent-practice` | Apply without revealed hints | `exerciseId` | Same exercise implementation; hints hidden | Correct submission |
| `knowledge-check` | Check understanding | `exerciseId` | Same engine with optional hints or replayable audio for choices | Correct submission |
| `hint` | Reveal support | `text` | Native details disclosure | Acknowledge |
| `feedback` | Explain a result/misconception | `text`, `tone: success|retry` | Text and state accent | Acknowledge |
| `summary` | Consolidate the idea | `text` | Prose, optional disclosure | Acknowledge |
| `lesson-completion` | Close the local activity | `text` | Prose; renderer reports actual completion | Acknowledge |

All text-bearing configurations accept optional `details` (except the hint block, whose text is itself disclosed). Audio notes are 1–32 MIDI integers 0–127; `pattern` is `sequence` or `together`, and `durationMs` is 100–5000. Comparison contains exactly two labeled audio configurations. Content is plain text, set through DOM text APIs, not evaluated HTML or Markdown. Controls retain their language and note-naming preferences; new English authored prose has no invented translations.

Explainer demonstrations reuse the UI Kit diagram and highlight the pitches during sequential and simultaneous playback. See [Interactive demonstration preview](../ui/library.html#block-interactive-demonstration) and [Explainer configuration](../ui/COMPONENT_LIBRARY.md#proportional-explainer-pitch-diagrams). Any of the three exercise blocks can present a choice with optional `audio`, so learners can replay the prompt while answering. Optional `referenceAudio` lets them hear the root separately from the prompt. See [Knowledge check preview](../ui/library.html#block-knowledge-check).

States are initial, in progress and completed; disclosure can be expanded/collapsed. Exercise states add selected, incorrect, hint revealed, retry, correct and attempt-limit exhaustion. UI feedback and answer validation stay separate. A feedback block is authored explanatory text; exercise feedback is emitted from its exercise definition. Completion is session state keyed by block ID; playback cancellation does not revoke a completed interaction. Audio interaction completion acknowledges a request and does not prove listening duration.

The generic interval demonstration uses the reusable knob because the existing interval-meter embeds a fixed fifth challenge. Chord-builder and rhythm-pad also embed local exercise rules and are preserved as older widgets. Rhythm evaluation, external media, notation rendering beyond existing controls, adaptive hints and a visual editor are outside v1. Fixed instrument ranges and physical touch/audio-latency limits remain those of the UI Kit.
