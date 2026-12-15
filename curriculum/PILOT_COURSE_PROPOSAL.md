# Pilot course proposal: Hear and build major and minor triads

**Later status update (2026-11-28):** The user subsequently authorized implementation of this ten-lesson sequence for an external pilot. See the [pilot implementation decision](DECISIONS.md#pilot-course-implementation--2026-11-28) and the [authored runtime catalog](content/pilot.json). The original proposal and its pending-review wording below are preserved as the historical design record; general production curriculum approval remains open.

**Status:** Proposed for product owner review, 2026-11-28. This is a course design and pilot plan, not an approved catalog or a runtime lesson definition. The ten `pilot-*` IDs, order, durations, examples, schedule, objectives and assessment items below are proposals. They do not approve a production track taxonomy, hard prerequisites, mastery threshold, cooldown, or storage policy. The source lessons remain prototypes; none is an approved course lesson.

**Sources and boundaries:** The confirmed product goal is bite-sized theory plus practice in English ([decision register](DECISIONS.md)). The recovered note, interval and C-major lessons are described in the [content inventory](content/README.md) and represented in the [Student Preview catalog](unpublished/student.json); their prototype status is retained. Feasibility uses the implemented [schema v1](../docs/LESSON_SCHEMA.md), [block inventory](../docs/LEARNING_BLOCKS.md), [exercise contract](../docs/EXERCISE_TYPES.md), [UI component API](../docs/design-system/COMPONENT_AUDIT.md), and [implementation plan](../docs/IMPLEMENTATION_PLAN.md). This proposal does not alter those implementations or existing localization.

## Course overview

**Theme:** Hear, explain and build major and minor triads from the intervals between their notes. The limited C, G and F pitch material lets beginners revisit the same relationships in changed contexts without requiring a broad key or scale curriculum. The proposed outcome is that a learner can locate a root on the labeled piano, distinguish a major second, major or minor third and perfect fifth, construct the pitch classes of major and minor triads, identify their quality in a short listening comparison, and transfer that reasoning to a new root. “Quality” here means the chord's major/minor construction; emotional descriptions are invitations to listen, not answer criteria.

The course alternates construction, listening, explanation and retrieval. Lessons 2–4 adapt material from the three existing prototype lessons; later items and all major/minor comparisons are newly proposed. Each lesson can be assembled from existing blocks and exercises. The suggested dates create opportunities for spacing; they do not lock lessons or require waiting. Pedagogical prerequisites below describe what the teaching assumes, not approved course gates. A pilot facilitator may invite a learner to revisit an earlier lesson whenever useful.

| ID | Proposed lesson | Minutes | Main contribution |
| --- | --- | ---: | --- |
| `pilot-01-baseline` | What do you hear and build? | 5–7 | First-attempt diagnostic on pitch, interval, chord and sound |
| `pilot-02-pitch-distance` | Notes and distances | 7–9 | C/D/E/G anchors; major second and perfect fifth |
| `pilot-03-two-thirds` | Two kinds of third | 7–9 | C–E versus C–E♭; four versus three semitones |
| `pilot-04-major-triad` | Build C major | 7–9 | Root, major third, perfect fifth together |
| `pilot-05-hear-quality` | Hear the difference | 6–8 | Compare C major and C minor before building minor |
| `pilot-06-minor-triad` | Change one note | 7–9 | C minor; third changes, root and fifth stay |
| `pilot-07-new-root` | Move the pattern to G | 7–9 | G major/minor construction and listening transfer |
| `pilot-08-retrieve` | Remember the sound and shape | 5–7 | Delayed, less supported C/G recall |
| `pilot-09-apply` | Explain and repair a chord | 7–10 | Mixed independent explanation, correction and construction |
| `pilot-10-final` | What can you hear and build now? | 6–9 | Comparable final assessment using new F-root items |

### Authoring conventions for the outlines

`PD` means the existing `interactive-demonstration` with piano or interval knob; `AE` means `audio-example`; `CMP` means two-example `comparison`; `GP`, `IP` and `KC` mean `guided-practice`, `independent-practice` and `knowledge-check`. Each exercise uses an authored objective, instruction, answer, hints where exposed, explanatory correct/incorrect feedback and explicit retry setting as required by the [exercise contract](../docs/EXERCISE_TYPES.md). Piano note selection covers MIDI 60–84. An **ordered pair** uses exact `midi-sequence`; a **chord set** uses octave-independent `pitch-class-set`; a **choice** uses two to four fixed answer values. Audio notes and any displayed labels must be reviewed together so a supposedly auditory question does not reveal its answer. `IP` hides authored hints; feedback still appears after submission. All durations are estimates to validate with testers.

With letter-note naming, the current piano and selected-note text label black keys with sharps. Author flat-note theory in its musical context, but explain the control label at first use **after any blind first attempt**: E♭ is the key labeled D♯, B♭ is labeled A♯, and A♭ is labeled G♯. These are the same piano keys/pitch classes in the proposed exercises. Check every authored prompt, hint, feedback message and displayed control label together under the supported notation preferences during pilot content validation; do not let an answer-bearing label appear before a blind listening choice.

For each lesson, completion means local completion of the named required blocks, including a correct response on every required exercise and acknowledgement of any required closing block. A correct answer after retries permits completion; first-attempt performance is recorded separately. This is the existing lesson-local contract, not course mastery. The pilot proposes unlimited retries in teaching lessons and one first attempt as the evaluation datum; neither choice is a global progression rule. No numeric pass threshold or unlock is proposed.

## Individual lesson outlines

### `pilot-01-baseline` — What do you hear and build? · 5–7 minutes

- **Objectives / assumed knowledge:** Establish an individual baseline for finding a pitch, making an interval, building a chord and distinguishing two sounds. Assumes only that the learner can use the on-screen piano and choice controls; a brief neutral control demonstration teaches those interactions without giving the answers.
- **New / reinforced:** No theory is taught before the diagnostic. No prior course concepts are assumed or reinforced.
- **Theory and demonstration:** A neutral introduction explains that this is a starting point, not a graded gate. PD lets the learner try a key; the first KC shows how to submit with Check. The introductory prose avoids naming answers, although the piano keys themselves remain labeled.
- **Practice and interaction:** Four required KC items: select C from the labeled piano; play the ordered C4→E4 pair; respond to “Build a major triad rooted on C” without listing its notes; after neutral A/B chord playback, choose which example changes its middle note downward. The last task probes hearing a difference rather than knowledge of the term “minor.” A/B examples are C–E–G and C–E♭–G, with neutral labels and opposite order in the final assessment. The learner plays/listens, submits, can retry, and reaches a short close.
- **Support, validation and feedback:** No pre-answer hints. Incorrect feedback explains the relevant pitch or difference only after the first submission; a later retry can use that learning. Exact C4/E4 order is checked with MIDI `[60,64]`; the chord accepts pitch classes `{C,E,G}`; the comparison choice checks the authored A/B value. Record the first submission of each item before feedback, plus retries and any unavailable audio.
- **Completion / links:** Introduction, control demonstration, four KC blocks and `lesson-completion` are required. The diagnostic precedes instruction and supplies a within-person comparator for lesson 10; it does not place, exempt or block a learner.
- **Blocks / controls / audio:** `introduction` → PD → three KC → CMP → auditory KC → `lesson-completion`; `nota-piano`, `nota-segments`, `nota-button`; synthesized notes and simultaneous triads via existing audio service.

### `pilot-02-pitch-distance` — Notes and distances · 7–9 minutes

- **Objectives / assumed knowledge:** Find C, D, E and G; play C4→D4 and C4→G4 in order; describe an interval as the distance between notes. Assumes only the input familiarization from lesson 1.
- **New / reinforced:** Introduces pitch-name anchors, major second (two semitones) and perfect fifth (seven semitones); reinforces locating C and ordered input from the diagnostic.
- **Theory and demonstration:** Adapt the prototype “Meet the notes” explanation and “A little distance” major-second/fifth passages, then let the learner predict the landing key on a PD piano or interval knob before AE reveals C→D and C→G. Counting letter names and semitones is shown in plain text with the existing controls.
- **Practice and interaction:** GP locates D and G; GP plays C4→D4; IP plays C4→G4. The learner predicts, plays, listens, checks and compares the sound of the two distances.
- **Support, validation and feedback:** Guided hints point to the key position and root; later IP offers no hint. Ordered MIDI checks `[60,62]` and `[60,67]` require exact pitch and order; feedback distinguishes a misplaced root from a wrong distance and restates two versus seven semitones.
- **Completion / links:** Required explanations, demonstration/listening, both GP items, IP and close must complete. Establishes the fifth used in both triads and a familiar interval for delayed recall.
- **Blocks / controls / audio:** `explanation`, `definition`, PD, AE, GP, IP, `summary`, `lesson-completion`; piano/knob/buttons; sequential note playback. Source adaptations retain prototype provenance.

### `pilot-03-two-thirds` — Two kinds of third · 7–9 minutes

- **Objectives / assumed knowledge:** Contrast C4→E4 and C4→E♭4 by ear and keyboard; identify major third as four semitones and minor third as three. Assumes C and ordered interval play from lesson 2.
- **New / reinforced:** Introduces the minor third and E♭; reinforces interval, semitone count and the C→E major-third example from the interval prototype.
- **Theory and demonstration:** Use CMP to hear C→E and C→E♭ in neutral A/B positions, with no pitch names in the learner-facing prompt. Ask which heard pair has the smaller distance before revealing the note names and semitone counts; then explain that E♭ appears as D♯ on the piano, and predict and test what happens when E moves down one piano key with the generic interval knob demonstration. The proportional `nota-explainer` diagram is not a generic lesson block.
- **Practice and interaction:** First KC chooses which heard pair has the smaller distance; after the reveal, GP plays both ordered pairs and IP plays C4→E♭4 from a verbal three-semitone cue.
- **Support, validation and feedback:** Guided hints count three or four semitone steps between keys, including black keys; independent input hides hints. Exact ordered MIDI `[60,64]` and `[60,63]` validates construction. Choice feedback explains why the lower third has one fewer semitone, without describing either sound as inherently happy or sad.
- **Completion / links:** Required comparison, reveal, GP, KC, IP and close. Prepares the construction rule for lessons 4 and 6 and the listening task in lesson 5.
- **Blocks / controls / audio:** `introduction` → CMP → first KC → `definition`/PD → GP/IP → `summary`/`lesson-completion`; piano/knob/segments/buttons; sequential pairs.

### `pilot-04-major-triad` — Build C major · 7–9 minutes

- **Objectives / assumed knowledge:** Build and name C–E–G as root, major third and perfect fifth above C; hear the notes together. Assumes C→E and C→G from lessons 2–3.
- **New / reinforced:** Introduces triad as three notes arranged root–third–fifth and a major triad's major-third-plus-perfect-fifth construction; reinforces both intervals and pitch anchors.
- **Theory and demonstration:** Adapt “Your first chord” from the existing C-major room. Learner predicts the missing third or fifth, tries the PD piano, then hears one AE with C/E/G in `sequence` and a second AE with the notes `together`.
- **Practice and interaction:** GP builds the C-major pitch-class set with labeled root, third and fifth; IP builds it from an unlabeled verbal root-plus-interval cue; a brief choice KC identifies which role E plays. The learner selects, clears/retries, listens and explains the relationship.
- **Support, validation and feedback:** Guided hint names root, third and fifth; independent practice hides hints. Set answer `{C,E,G}` ignores octave and input order; choice answer identifies E as the third. Incorrect feedback points to the interval from C rather than repeating the entire answer without explanation.
- **Completion / links:** Required demonstration, audio, GP, IP, KC, summary and close. Supplies the known chord for the perceptual contrast in lesson 5.
- **Blocks / controls / audio:** `introduction`, `explanation`, PD, AE×2, `practice-instructions`, GP, IP, KC, `summary`, `lesson-completion`; piano/segments/buttons; sequential and simultaneous notes. Source is a prototype adaptation, not approved adoption.

### `pilot-05-hear-quality` — Hear the difference · 6–8 minutes

- **Objectives / assumed knowledge:** Distinguish fixed major and minor triad examples by hearing the changed third, then predict which note differs. Assumes C major and both thirds, but not minor-triad construction.
- **New / reinforced:** Introduces the auditory contrast of major versus minor triad quality; reinforces major/minor thirds and the unchanged root/fifth.
- **Theory and demonstration:** Present neutral Clip A/Clip B C–E–G versus C–E♭–G in CMP, ask for a prediction and first choice, then reveal the one-note change with PD piano. The playback labels do not include pitch names or quality before the answer.
- **Practice and interaction:** The first KC asks which neutral clip contains the lower third before any reveal. After explanation and piano exploration, a second KC asks whether root, third or fifth changed; a second CMP reverses example order before an IP choice names the minor example. The learner can replay both clips and test E/E♭ at the piano.
- **Support, validation and feedback:** First choice has no pre-answer hint; later KC may hint “listen to the middle note.” Choice scoring uses fixed value IDs, and feedback explains that lowering E to E♭ changes the third while C/G remain. Record replay requests as requests, not proof of hearing.
- **Completion / links:** Required comparisons, KC items, IP and close. Moves from visual construction to ear recognition before the learner builds C minor in lesson 6.
- **Blocks / controls / audio:** CMP → first KC → `explanation`/PD → second KC → CMP/IP → `summary`/`lesson-completion`; piano/segments/buttons; simultaneous synthesized triads. Neutral A/B labels and answer-blind text are required for an honest ear task.

### `pilot-06-minor-triad` — Change one note · 7–9 minutes

- **Objectives / assumed knowledge:** Build C–E♭–G; explain why changing only the third changes C major to C minor. Assumes C major and the minor third.
- **New / reinforced:** Introduces minor-triad construction; reinforces interval quality, fixed root/fifth and auditory comparison.
- **Theory and demonstration:** Predict a one-key change to the C-major pattern, use PD to try it, then CMP plays the two triads with a short explanatory reveal.
- **Practice and interaction:** GP constructs `{C,E♭,G}`; KC chooses the correct changed note; IP constructs C minor after hearing a neutral C-minor example. Learner listens, selects and submits without a note-by-note visual answer in the independent item.
- **Support, validation and feedback:** Guided hint locates E♭ immediately left of E; independent item hides hints. The set answer accepts any octave of pitch classes `{C,E♭,G}`. Incorrect feedback explains the four-to-three-semitone third change; it does not treat a correctly built chord in another inversion as wrong.
- **Completion / links:** Required demonstration, audio, GP, KC, IP, summary and close. Establishes the transformation later transferred to G.
- **Blocks / controls / audio:** `explanation`, PD, CMP, GP, KC, IP, `summary`, `lesson-completion`; piano/segments/buttons; simultaneous chord audio.

### `pilot-07-new-root` — Move the pattern to G · 7–9 minutes

- **Objectives / assumed knowledge:** Construct G–B–D and G–B♭–D, and explain the same third change above a new root. Assumes the C major/minor construction rule and a perfect fifth.
- **New / reinforced:** Introduces transfer to a new root (G); reinforces major/minor thirds, unchanged fifth and chord-quality listening. It does not introduce a G-major scale curriculum.
- **Theory and demonstration:** PD lets learners predict B and B♭ relative to G4; explain before construction that the piano labels B♭ as A♯. Two AE blocks play G4–B4–D5 and G4–B♭4–D5 as separate sequences, and CMP plays the two triads together as separate examples. A short reveal counts four versus three semitones from G.
- **Practice and interaction:** GP builds G major; IP builds G minor; a neutral A/B CMP followed by KC identifies the lower-third clip. The learner must apply the rule without C-key pattern copying.
- **Support, validation and feedback:** Guided hint names G as root and D as fifth; independent exercise hides hints. Set answers `{G,B,D}` and `{G,B♭,D}` ignore octave; audio discrimination is fixed-value choice. Feedback names which interval was changed.
- **Completion / links:** Required prediction, GP, IP, listening KC and close. Gives a second context for retrieval and mixed application in lessons 8–9.
- **Blocks / controls / audio:** PD, AE×2, CMP, GP, IP, KC, `summary`, `lesson-completion`; piano/segments/buttons. All named MIDI examples fit the piano's C4–C6 range.

### `pilot-08-retrieve` — Remember the sound and shape · 5–7 minutes

- **Objectives / assumed knowledge:** Retrieve C/G third and chord relationships after a recommended gap without first seeing an explanatory recap. Assumes lessons 2–7 have been attempted; no timed unlock is imposed.
- **New / reinforced:** No new concept; reinforces major/minor thirds, fifth, chord construction and hearing in a changed order. The delayed context, mixed retrieval and reduced support are the new challenge.
- **Theory and demonstration:** Open with the ordered-pair and chord KC items before an optional disclosure recap; place neutral A/B CMP immediately before its auditory KC. After all first attempts, recap and summary let the learner compare and explain the answers. This is retrieval followed by corrective teaching, not a passive reread.
- **Practice and interaction:** KC plays G4→B♭4 as an ordered pair from a verbal “minor third above G4” cue; KC builds C minor from a verbal root-and-quality cue; after CMP, choice KC identifies which neutral A/B G triad has the lower third.
- **Support, validation and feedback:** No hints before first attempts; optional recap and explanatory feedback follow. Exact MIDI `[67,70]`, a pitch-class set `{C,E♭,G}` for the chosen minor example, and a fixed choice value are evaluated. Record first attempts separately from eventual correct completion.
- **Completion / links:** Three KC items, the audio comparison and close are required; recap is optional. Scheduled after a gap to compare retrieval with lesson 7's immediate success; failure invites replay and review, not a policy gate.
- **Blocks / controls / audio:** two KC → CMP → auditory KC → optional `hint` or `explanation` → `summary`/`lesson-completion`; piano/segments/buttons; sequential pair and simultaneous triads.

### `pilot-09-apply` — Explain and repair a chord · 7–10 minutes

- **Objectives / assumed knowledge:** Diagnose a stated wrong note in a fixed triad example, choose a correction, and independently build the intended major or minor chord. Assumes all prior construction and comparison work.
- **New / reinforced:** No new music-theory term; introduces independent error diagnosis and a mixed C/G application. Reinforces root–third–fifth reasoning, interval counting and listening.
- **Theory and demonstration:** Present a deliberately altered G–B–C example as text and AE; ask learners to predict which note stops it being the taught G-major pattern, then reveal the correct G–B–D after the choice. The fixed example is explicitly a task example, not a newly named chord type.
- **Practice and interaction:** KC chooses “replace C with D” from plausible corrections; IP builds G major; CMP C major versus C minor leads to an IP choice identifying the lower third; a final IP constructs C minor. The learner diagnoses, corrects, listens and transfers between roots.
- **Support, validation and feedback:** Independent blocks hide hints; explanatory incorrect feedback distinguishes the incorrect fifth in G–B–C from the third change that separates major and minor. Choice uses fixed option IDs; set checks use `{G,B,D}` and `{C,E♭,G}`. The exercise does not require a drag-to-repair interaction or dynamic audio-input scoring.
- **Completion / links:** Required KC, three IP items, explanatory reveal and close. This independent application prepares for the final assessment without repeating its F-root questions.
- **Blocks / controls / audio:** AE, KC, `explanation`, IP, CMP, `summary`, `lesson-completion`; piano/segments/buttons; fixed synthesized chord examples.

### `pilot-10-final` — What can you hear and build now? · 6–9 minutes

- **Objectives / assumed knowledge:** Demonstrate pitch location, ordered interval, chord construction and auditory difference on a new F root. Assumes the teaching sequence but does not depend on a formal mastery state.
- **New / reinforced:** F as a transfer root is a new context, not a new theory rule. Reinforces the same four skill families sampled in lesson 1 plus reasoning about the third and fifth.
- **Theory and demonstration:** A neutral introduction explains the transfer task; no answer-bearing demonstration precedes the first submissions. After all questions, a summary and optional playback explain F–A–C versus F–A♭–C.
- **Practice and interaction:** Four KC items parallel the diagnostic without repeating it: select F from the labeled piano; play ordered F4→A4 (`[65,69]`); respond to “Build a major triad rooted on F” without listing its notes (answer `{F,A,C}`); after neutral A/B F-major/F-minor playback, choose the clip in which the middle note moved downward. Learner submits first answers, then uses feedback/retries to finish.
- **Support, validation and feedback:** No pre-answer hints. Exact MIDI order, octave-independent chord set and fixed choice value match lesson 1's response types. Feedback after each submission explains F–A as four semitones, F–A♭ as three, and C as the perfect fifth; only after the blind comparison, explain that the piano labels A♭ as G♯. Compare first submissions and hint/retry history to lesson 1; eventual completion or built-in assessment percentage alone is not a retention measure.
- **Completion / links:** Four KC blocks and close are required. A later optional follow-up on a different day can probe durability, but no cooldown or timed availability is imposed.
- **Blocks / controls / audio:** `introduction` → three KC → CMP → auditory KC → optional AE → `summary`/`lesson-completion`; piano/segments/buttons; simultaneous F-root triads. All pitches fall within the existing piano range.

## Concept progression and reinforcement

| Concept or skill | Introduced / first observed | Changed-context reinforcement | Delayed or independent evidence |
| --- | --- | --- | --- |
| Piano pitch location and ordered input | Baseline L1; taught L2 | E/E♭ in L3; G/B/B♭/D in L7 | L8 pair; F in L10 |
| Interval as a measured distance | L2 major second and perfect fifth | L3 two thirds; L4 chord roles; L7 G intervals | L8 ordered minor third; L10 F major third |
| Major triad root–third–fifth | Baseline L1; taught L4 | Auditory L5; contrast L6; G major L7 | Repair L9; F major L10 |
| Minor triad and changed third | Heard L5; built L6 | G minor L7 | L8 recall; L9 correction; F comparison L10 |
| Auditory comparison | Baseline L1 | L3 interval pair; L5 C chords; L7 G chords | L8 and L9 mixed clips; L10 F clips |
| Explanation and transfer | L2–L4 guided prediction | L6 one-note transformation; L7 new root | L9 independent repair; L10 unseen root |

The progression revisits one idea in a different action or pitch context. L5 deliberately puts listening before construction; L8 puts retrieval before recap. L9 asks for diagnosis rather than another identical chord build.

## Recommended 12-day pilot schedule

| Day | Suggested work | Purpose |
| ---: | --- | --- |
| 1 | L1, then L2 | Capture baseline before instruction; start note/interval anchors |
| 2 | L3 | First return; contrast the two thirds |
| 3 | L4 | Construct a major triad from learned intervals |
| 5 | L5, then L6 | Hear the quality contrast before constructing minor |
| 7 | L7 | Transfer the rule to G after a short gap |
| 9 | L8 | Delayed retrieval before recap |
| 10 | L9 | Independent mixed application |
| 12 | L10 and final questionnaire | Comparable final assessment on F and overall reflection |

The other days are natural spacing opportunities, not forced inactivity. A learner who misses a date can continue in the same proposed order at a convenient time. A facilitator can offer a short voluntary replay of an earlier audio or lesson on days 4, 6 or 11 and record it as extra practice, but should keep the first attempts in L8 and L10 distinguishable from such practice. This schedule is a pilot recommendation, not a prerequisite graph or cooldown rule.

## Learning block, exercise and capability coverage

| Lesson | Main block sequence (planning shorthand) | Exercise types | Existing controls / audio | Schema use |
| --- | --- | --- | --- | --- |
| L1 | Introduction → PD → KC×3 → CMP/KC → completion | Pitch-class set, MIDI sequence, choice | Piano, segments, button; simultaneous chord comparison | Ordered blocks, required IDs, attempts |
| L2 | Explanation/definition → PD/AE → GP×3 → IP → summary/completion | Pitch-class set, MIDI sequence | Piano/knob/button; sequential notes | Repeated blocks, required IDs |
| L3 | CMP/KC → definition/PD → GP/IP → summary/completion | MIDI sequence, choice | Piano/knob/segments; pairs | Repeated blocks, required IDs |
| L4 | Introduction/explanation → PD/AE×2 → GP/IP/KC → summary/completion | Pitch-class set, choice | Piano/segments; sequence and together | Repeated exercises, required IDs |
| L5 | CMP/KC → explanation/PD → KC → CMP/IP → completion | Choice | Segments/piano; together comparison | Repeated comparison, required IDs |
| L6 | Explanation/PD/CMP → GP/KC/IP → summary/completion | Pitch-class set, choice | Piano/segments; together chords | Repeated practice, required IDs |
| L7 | PD/AE×2 → GP/IP → CMP/KC → completion | Pitch-class set, choice | Piano/segments; sequences and together comparisons | Repeated practice, required IDs |
| L8 | KC×2 → CMP/KC → optional recap → summary/completion | MIDI sequence, pitch-class set, choice | Piano/segments; pair and chords | Optional block, required IDs, attempts |
| L9 | AE/KC → explanation/IP → CMP/IP×2 → completion | Choice, pitch-class set | Piano/segments; fixed chords | Repeated IP, required IDs |
| L10 | Introduction → KC×3 → CMP/KC → optional AE → summary/completion | Pitch-class set, MIDI sequence, choice | Piano/segments; F chord comparison | Optional block, required IDs, attempts |

Every listed block and answer mode exists in schema v1. Authoring will need exact block IDs, exercise records, text, MIDI answers, neutral listening prompts and `completion.requiredBlockIds`; the table is not itself importable JSON. There is no proposed new UI element. Existing controls retain their current localized labels and preferences; authored English course text needs a product translation/fallback decision before general release.

## Pilot evaluation

Use a small, consented tester cohort with a simple participant ID and session log. The pilot's educational questions are whether learners return across sessions, retain the interval/triad rule after a gap, apply it to G and F, and find the sequence understandable and motivating. Do not interpret lesson completion alone as knowledge gain. Compare each participant's **first submissions** in L1 and L10 across the four matched skill families; the root and audio clips differ. Also examine L8 after the recommended delay and the independent L9 task. Report descriptive counts and examples rather than a significance claim from a small sample.

| Question | Behavioral observation | Subjective feedback / interpretation |
| --- | --- | --- |
| Completion and return | Which lessons finished, dates of visits, gap before L8/L10; distinguish a full course return from reopening in one sitting | Ask what prompted return or nonreturn in final interview |
| Time and friction | Start/end per lesson, paused time if known, retries and first wrong answer by objective | Ask which step felt slow or confusing |
| Support | Hint requests, replays, revisits and eventual correct answer | Ask whether the hint or explanation helped and why |
| Retention | L1 vs L10 first-attempt outcomes by skill; L8 first attempts after elapsed days | Ask what rule the learner remembers without showing an answer |
| Independent application | L7 G transfer, L9 repair, L10 F transfer first attempts and explanations | Ask learner to explain one correction in their own words |
| Perceived experience | No objective score inferred from time or clicks alone | Difficulty, usefulness, clarity and motivation ratings plus one open response |

**What the current runtime can expose:** The lesson session reports local block completion, attempts/answers, correctness and hint use through progress snapshots; the Student Preview retains state only during the tab visit. Schema `assessment` is a latest-success summary and may reach 100% after retries, including for a diagnostic or final lesson. `audio-example`/`comparison` completion confirms a playback request, not that the learner listened or could hear it. The existing runtime has no course-wide multi-session persistence or analytics pipeline ([schema](../docs/LESSON_SCHEMA.md), [architecture](../docs/ARCHITECTURE.md#student-preview-vertical-slice)).

The piano displays pitch labels in the existing exercise UI. The L1/L10 single-pitch items therefore measure ability to use a labeled control as well as pitch familiarity; they are an input-orientation check, not strong evidence of pitch-location learning. Treat the interval, chord and ear first-attempt comparisons, plus learner explanation, as the main knowledge evidence.

**Pilot collection proposal:** A facilitator or lightweight research harness records participant ID, lesson/content version, wall-clock start/stop with pauses, first submission per item, retries, hints, audio availability, date of each session and completion. Export or transcribe existing progress events if convenient, and use a manual log for return dates, paused time and questions that the current runtime does not persist. Do not add analytics infrastructure in this phase. If a runnable unattended multi-session pilot is later commissioned, a product-approved course host and durable progress/event capture become required; their consent, privacy and retention details need a separate decision. Instrumentation is not implied by this documentation proposal.

**Short post-lesson check:** At the end of each *lesson* (never after each exercise), a facilitator or optional external form asks: “How difficult was this lesson?” (1 very easy–5 very hard); “What was confusing?” (one sentence or “nothing”); “Would you continue?” (yes/maybe/no). Keep it under a minute and permit skipping. For L1, avoid asking theory questions before the baseline is captured.

**Final course questionnaire:** (1) Which idea can you now explain to someone else? (2) How useful was hearing examples compared with seeing keys? (1–5, why?) (3) Which lesson or exercise was hardest, and why? (4) Did the gaps between sessions help you remember, make return harder, or neither? (5) How confident are you building a major and a minor triad on a new root? (1–5) (6) Would you continue with another short course? (yes/maybe/no, why?) Pair these answers with behavioral evidence rather than treating confidence as a test score.

## Dependencies and decisions for product owner review

| Classification | Dependency or limit | Reason / proposed handling |
| --- | --- | --- |
| **Required for a runnable multi-session pilot** | Review and approve the ten lesson objectives, wording, MIDI answers, first/final assessment comparability and prototype adaptations | This document cannot grant curriculum approval; author independent schema-v1 records after review. |
| **Required for a runnable multi-session pilot** | Decide a course catalog/host and how a returning tester resumes without losing their work | Current Student Preview resets on reload. A facilitator-managed manual record could support a small supervised study, but a distributed self-serve pilot needs durable progress and version handling. This is a product decision, not an approved Learning Engine rule. |
| **Required for a runnable multi-session pilot** | Decide and verify first-attempt/event collection and tester consent | Latest-success assessment and completion do not show retention by themselves; a manual research log is viable for supervised testing. No analytics build is authorized here. |
| **Required for pilot launch validation** | Check audible distinction, playback activation, replay, navigation cleanup, browser/device compatibility and latency on target devices and headphones/speakers | Existing `KitAudio` synthesis supports the proposed notes, but target-device sound quality and physical touch have not been validated. |
| **Optional improvement** | Counterbalance A/B order and add a clear replay affordance or post-answer reveal where the existing blocks are awkward | Fixed A/B choices can be authored now; systematic counterbalancing would improve the ear measure but is not needed to test the teaching sequence. |
| **Optional improvement** | Integrate the existing proportional `nota-explainer` interval diagram into the generic renderer | Current generic interval demonstrations use a knob and audio; the diagram is available in another UI context but is not an existing learning block. The pilot can teach intervals without this integration. |
| **Optional improvement** | Short learner-facing course recap and readable progress view | Could reduce return friction after pilot observation; avoid creating a new mandatory gate. |
| **Deferred beyond pilot** | Microphone/singing scoring, recorded instrument samples, adaptive hints, generic rhythm assessment, full content translation, mastery or cooldown rules | None is needed to test interval/triad construction with current blocks; any addition needs separate scope and decisions. |

**Decisions requested:** Approve or revise the theme and ten-lesson sequence; choose whether the three recovered prototypes may become course content after editorial review; decide whether the first/final skill families and 12-day schedule fit the pilot; choose supervised manual logging or a later self-serve host with durable progress. These are review questions, not implicit authorization to implement the course.
