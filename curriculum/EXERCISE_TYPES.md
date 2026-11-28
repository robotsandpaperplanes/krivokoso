# Exercise Types — Existing Evidence and Open Specifications

> Historical handoff below is preserved. The framework now has an [implemented v1 contract](../docs/EXERCISE_TYPES.md); this does not approve a course catalog.


**Handoff date:** 2026-11-27  
**Important:** There is **no verified inventory of implemented exercise UI** or completed exercise specification in the accessible source material. The separate project chat titled **“UI library”** could not be retrieved. Everything below is categorized accordingly.

## 1. Confirmed educational format

- The user wants **bite-sized theory introduction followed by practice**.
- Learners should be able to **practice already learned material**, including when progress elsewhere is constrained.
- The curriculum covers music-theory concepts such as notes, intervals, modes, rhythm, and harmony.

No exact exercise formats, answer modes, or scoring rules were approved.

## 2. Exercise ideas explicitly mentioned — **illustrative/proposed, not confirmed implemented**

| Example format | Discussed learner action | Possible content context | Status |
|---|---|---|---|
| Note selection | Select a note corresponding to a described relationship | Example: C to E as a major third | Prior assistant illustration |
| Interval identification | Recognize an interval, potentially without hints | Interval understanding / mastery checkpoint | Prior assistant illustration |
| Chord/triad construction | Build or reason about thirds in triads | Chords and Harmony | Example of dependency, not an authored task |
| Rhythmic practice | Revisit learned rhythm content | Practice during restrictions elsewhere | User's availability example; interaction unspecified |
| Cross-topic challenge | Combine musical concepts in one exercise | Melody with scale, intervals and rhythm | Prior assistant proposal |

These rows are **not a completed exercise catalog** and should not be turned into production exercise types without verification.

## 3. UI mechanisms mentioned as possibilities — **unverified against the actual UI library**

Previously suggested UI elements included piano keyboard, piano roll, guitar fretboard, audio playback, active-note highlighting, semitone-distance indicators, interactive explanation surfaces, response validation, contextual hints, lesson navigation, rhythm sequencer, chord builder, interval visualizer and ear-training controls.

They were **examples**, not an authenticated component inventory. A separate prior design discussion described a physical synthesizer / control-panel aesthetic, but this does not establish the availability or API of any specific exercise widget.

## 4. Interaction requirements

**Confirmed:** exercises must support a form of learner practice, but no input specification was approved.

**Proposed exercise-design checklist** (to apply after auditing the UI kit):

- Learner action / input mechanism
- Prompt and any media or visual demonstration
- Initial state and allowed actions
- Check / submit / retry behavior
- Correctness criteria
- Hint behavior
- Feedback behavior
- Replay or repeat behavior
- Accessibility / alternative input considerations

This checklist is a **documentation tool**, not a newly approved feature list.

## 5. Validation

No answer-validation implementation, grading formula, acceptable-answer policy, timing tolerance, or partial-credit rule has been agreed.

Previously discussed (proposed): provide immediate explanatory feedback and distinguish independent answers from those completed with hints. A note-selection example can be verified against a target note/interval, but its exact rules remain unspecified.

## 6. Hints and feedback

**Proposed** lesson anatomy includes a guided exercise with contextual hints, an independent challenge, and a closing takeaway. The assistant recommended feedback that explains **why** an answer is correct or incorrect.

**Unspecified:** hint count, hint reveal triggers, skip behavior, retry limits, sound/animation behavior, scoring impact, wording, and incorrect-answer handling.

## 7. Practice and repetition

**User-stated expectation:** previously learned practice is available even when advancement in a different stream is restricted.

**Assistant proposal:** practice is generally repeatable, and separate from unlocking new material; challenge modes may integrate tracks. Neither a session model nor a practice-generation algorithm has been finalized.

## 8. Required source recovery before implementing exercises

1. Obtain the actual **UI library** inventory and interaction contracts.
2. Retrieve any existing lesson/exercise source text, if it exists elsewhere.
3. Cross-reference each genuine exercise format to available UI primitives.
4. Record per-exercise prompts, correct answers, validation, hints and feedback as authored content — do not generate these merely to fill the migration archive.

See [LESSON_SCHEMA.md](LESSON_SCHEMA.md) for a proposed record structure and [DECISIONS.md](DECISIONS.md) for approval status.
