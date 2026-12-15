# Configurable exercise types

The [exercise engine](../packages/core/src/exercise-engine.js) has no DOM or audio dependency. UI components emit MIDI or choice values; the host collects answers and submits them to pure validation. Every exercise supplies `id`, `objective`, `instructions`, `initial`, `interaction`, `answer`, `hints`, `feedback.correct`, `feedback.incorrect`, `retry.maxAttempts`, and `completion.correctAnswers: 1`.

| Type | Configuration and expected interaction | Validation |
| --- | --- | --- |
| `note-selection` / `pitch-class-set` | Piano or fretboard; `initial.notes`, `interaction.count` 1–12, MIDI `answer` of that length | Ignore octave, compare exact distinct pitch-class set; duplicate pitch classes are not collected; excess notes replace the oldest |
| `note-selection` / `midi-sequence` | Piano or fretboard; same fields, ordered note input | Exact MIDI pitch and order; repeated pitches allowed; a rolling buffer retains the last `count` notes |
| `choice` | `initial.choice` null or valid value; `interaction.options` 2–4 unique `{value,label}` entries; string `answer` | Exact option value; no translated-label scoring |

Piano is MIDI 60–84; fretboard is 40–76. Ordered answers outside the configured instrument range are rejected. Pitch-class answers can use any octave because both instruments cover all twelve classes. Initial notes are selected answers, not held notes or audio. A null initial choice requires intentional selection; the first radio remains keyboard reachable.

Submission increments the attempt count once. A correct submission locks the exercise and completes its block; incorrect feedback explains the authored misconception. Clear resets the answer while retaining attempt and hint history. `maxAttempts: null` allows unlimited retries; a positive integer stops submissions when exhausted. Restart preview resets the entire local session. There is no inferred curriculum retry policy. Guided practice and knowledge checks reveal authored hints in order; independent practice does not offer hints. Hint use is reported and does not affect scoring.

Separate practice-instructions blocks describe the task before, between or after other blocks. The exercise's own instructions are self-contained so its implementation can also run on its own. Demonstration listening belongs in audio/comparison blocks; ear-training templates combine listening with a choice exercise.

[Recovered validation records](LESSON_TEMPLATES.md) use note naming, ordered intervals and C-major construction. Their composition, objectives and feedback adapters are prototype mappings with explicit sources, not approval of production content. The old rhythm pad retains its internal timing rules; no generic timing evaluator or mastery threshold has been added.

## Experimental curriculum practice

The [curriculum materializer](../packages/core/src/curriculum-exercises.js) expands a `generated-practice` authoring block into ordinary schema-v1 practice blocks before the course host creates a lesson session. The exercise engine, answer collection, feedback, retries and local completion are shared with fixed lesson exercises. A course host must keep the same seed while resuming or retrying a set. The materializer derives each set from the lesson ID, content version, block ID, optional authored seed and host seed.

```json
{
  "id": "construct-triads",
  "title": "Build a triad",
  "type": "generated-practice",
  "completion": "correct",
  "config": {
    "task": "build-chord",
    "roots": ["C", "D", "F"],
    "qualities": ["major", "minor"],
    "octaves": [4],
    "inversions": [0],
    "questionCount": 3,
    "difficulty": "mixed",
    "support": "guided",
    "hints": true,
    "validation": "pitch-class",
    "seed": "major-minor-review"
  }
}
```

| Setting | Supported values and behavior |
| --- | --- |
| `task` | `build-chord` selects pitches on the Piano. `spell-chord` selects an exact spelling from enharmonic alternatives. `identify-quality` recognizes a sounded chord of a named root. `identify-inversion` recognizes the bass relationship to the named chord. Both listening tasks include independent root and chord playback. |
| `pattern` | Listening tasks can sound the voicing `together` (default) or play each note from bass to top with `sequence`. Root reference playback is available in either mode. |
| `roots`, `qualities` | Required pools of unique written roots and [quality keys](../packages/core/src/curriculum-music.js). Accidentals may use ASCII or Unicode. Targets that sound alike for the same quality are deduplicated across enharmonic root names for pitch and listening tasks. Spelling tasks retain written distinctions. |
| `octaves`, `inversions` | Defaults are `[4]` for the written root octave and `[0]` for root position. The generator skips impossible voicings, including third inversions of triads and exact MIDI construction outside the Piano range of 60–84. |
| `questionCount` | Positive count, default 1. Each generated set samples distinct targets without replacement. An oversized count produces an authoring error. Identical pitch-class builds across octaves count as one target. |
| `difficulty` | `introductory`, `mixed` (default), `challenge`. Choice targets offer up to 2, 3 or 4 options respectively, within the available pool. Introductory construction also states how many tones to select. |
| `support`, `hints` | `guided` (default), `independent`, `check` map to the corresponding existing blocks. Set `hints: false` to suppress support hints. Independent practice omits hints. |
| `validation` | Construction uses `pitch-class` in root position by default. A nonzero inversion requires `exact-midi`, which expects the close voicing tapped in ascending order. Spelling uses `exact-spelling` and recognition uses choice scoring. |
| `seed`, `fixed` | String or safe integer seed. For controlled practice and assessment use ordinary fixed exercises, or set `fixed` to an ordered array of target objects `{root, quality, octave?, inversion?}` selected from the allowed pools. Target and option order for these fixed sets is independent of the host seed. Count defaults to the number of fixed targets. |

Completion and assessment lists may refer to the authoring block ID. Materialization replaces that reference with the IDs of its expanded items. Authored exercises already in schema-v1 format keep their IDs and scoring. A practice signature lets a host compare the actual generated targets across seeds. Reordering the same questions or changing distractors does not change that signature.
