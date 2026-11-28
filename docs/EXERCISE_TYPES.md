# Configurable exercise types

The [exercise engine](../ui/src/exercise-engine.js) has no DOM or audio dependency. UI components emit MIDI or choice values; the host collects answers and submits them to pure validation. Every exercise supplies `id`, `objective`, `instructions`, `initial`, `interaction`, `answer`, `hints`, `feedback.correct`, `feedback.incorrect`, `retry.maxAttempts`, and `completion.correctAnswers: 1`.

| Type | Configuration and expected interaction | Validation |
| --- | --- | --- |
| `note-selection` / `pitch-class-set` | Piano or fretboard; `initial.notes`, `interaction.count` 1–12, MIDI `answer` of that length | Ignore octave, compare exact distinct pitch-class set; duplicate pitch classes are not collected; excess notes replace the oldest |
| `note-selection` / `midi-sequence` | Piano or fretboard; same fields, ordered note input | Exact MIDI pitch and order; repeated pitches allowed; a rolling buffer retains the last `count` notes |
| `choice` | `initial.choice` null or valid value; `interaction.options` 2–4 unique `{value,label}` entries; string `answer` | Exact option value; no translated-label scoring |

Piano is MIDI 60–84; fretboard is 40–76. Ordered answers outside the configured instrument range are rejected. Pitch-class answers can use any octave because both instruments cover all twelve classes. Initial notes are selected answers, not held notes or audio. A null initial choice requires intentional selection; the first radio remains keyboard reachable.

Submission increments the attempt count once. A correct submission locks the exercise and completes its block; incorrect feedback explains the authored misconception. Clear resets the answer while retaining attempt and hint history. `maxAttempts: null` allows unlimited retries; a positive integer stops submissions when exhausted. Restart preview resets the entire local session. There is no inferred curriculum retry policy. Guided practice and knowledge checks reveal authored hints in order; independent practice does not offer hints. Hint use is reported and does not affect scoring.

Separate practice-instructions blocks describe the task before, between or after other blocks. The exercise's own instructions are self-contained so its implementation can also run on its own. Demonstration listening belongs in audio/comparison blocks; ear-training templates combine listening with a choice exercise.

[Recovered validation records](LESSON_TEMPLATES.md) use note naming, ordered intervals and C-major construction. Their composition, objectives and feedback adapters are prototype mappings with explicit sources, not approval of production content. The old rhythm pad retains its internal timing rules; no generic timing evaluator or mastery threshold has been added.
