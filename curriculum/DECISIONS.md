# Decisions and Open Questions

**Handoff date:** 2026-11-27  
**Rule:** This register distinguishes the user's explicit instructions from ideas explored together. A user's hypothetical example is **not** a signed-off implementation specification.

## Status definitions

- **Confirmed:** explicitly established by the user in accessible conversation.
- **User direction — not finalized:** requested or proposed direction from the user; details and final acceptance remain open.
- **Proposed — not approved:** assistant-originated recommendation or draft.
- **Unresolved:** needs information, decisions, or source recovery.

## Confirmed product context

| ID | Decision / fact | Status |
|---|---|---|
| D-001 | The app teaches the basics of music theory; explicitly mentioned subjects: notes, intervals, modes, rhythm and harmony. | **Confirmed** |
| D-002 | Content work for this curriculum chat is in **English only**. | **Confirmed** |
| D-003 | Lessons should be **bite-sized**, with some theoretical introduction and practice. | **Confirmed** |
| D-004 | A UI library exists in another chat/project context; this handoff must not treat a speculative component list as verified. | **Confirmed existence; inventory unresolved** |
| D-005 | Current migration must preserve known decisions/content, label proposals, and **not expand or redesign** the curriculum. | **Confirmed** |

## User-originated product directions still awaiting exact specification

| ID | Direction or idea | Status / caveat |
|---|---|---|
| D-006 | Multiple subject streams should be learnable in parallel, rather than a single mandatory sequence. | **User direction — not finalized**; explicitly illustrated with Intervals and Rhythm |
| D-007 | Advancing far into one stream may lead to a roadblock requiring relevant work in another (e.g. Scales). | **User direction — not finalized**; triggers/dependencies unknown |
| D-008 | A cooldown for “a couple of days” could be used when a learner outpaces supporting knowledge. | **User idea — not approved**; exact duration and policy unknown |
| D-009 | Already learned practice (e.g. in Rhythm) should remain accessible when another direction is blocked. | **User-stated behavioral expectation**; exact scope unknown |

## Assistant-originated proposals — not approved

| ID | Proposal | Status |
|---|---|---|
| P-001 | Nine-module topic outline (Fundamentals, Intervals, Scales, Chords, Harmony, Modes, Rhythm, Tonality, Composition). | **Proposed** |
| P-002 | Later five-track outline (Notes & Pitch, Intervals, Scales & Modes, Chords & Harmony, Rhythm & Time). | **Proposed** |
| P-003 | Typical lesson length of 3–5 minutes. | **Proposed** |
| P-004 | Five-part lesson flow: Introduction, Demonstration, Guided Practice, Challenge, Takeaway. | **Proposed** |
| P-005 | Three gate types: hard prerequisite, soft prerequisite, consolidation checkpoint. | **Proposed** |
| P-006 | Prefer knowledge-based mastery checks to mandatory time-based cooldowns; make cooldowns advisory. | **Proposed**; alternative to D-008, not a resolution |
| P-007 | Separate Learn, Practice and Challenge activities. | **Proposed** |
| P-008 | Progressive integration across tracks, unrestricted repeat practice, tests for prior knowledge. | **Proposed** |
| P-009 | Keyboard, fretboard, piano roll, audio, interval/ear-training and other UI mechanisms discussed as examples. | **Proposed / unverified**, not an implementation inventory |
| P-010 | Prior assistant's major-third (C → E) interactive example. | **Illustrative**, not approved lesson content |
| P-011 | Working fields such as `learningObjectives`, `theoryBlocks`, `exercises`, `hints`, `feedback` and `masteryCriteria`. | **Proposed**, not verified actual code |

## Unresolved questions / missing evidence

| ID | Question or gap |
|---|---|
| O-001 | What components and interactions are *actually* implemented in the separate **UI library** chat or Codex project? |
| O-002 | Are there existing complete lessons, chapters, media or authored exercise texts outside accessible history? |
| O-003 | Which outline, if either, becomes the final track taxonomy? |
| O-004 | What is the approved list/order of chapters and lessons and their measurable objectives? |
| O-005 | How are within-track and cross-track prerequisites represented and triggered? |
| O-006 | Are roadblocks hard, advisory, or bypassable by demonstrated prior knowledge? |
| O-007 | Will time-based cooldowns be used? If so, exactly when, how long and with what exceptions? |
| O-008 | How is mastery measured, persisted, revisited and used to unlock lessons? |
| O-009 | Which kinds of already learned lessons, exercises or challenges remain accessible under a roadblock? |
| O-010 | Which exercise types, hints, answer-validation rules and feedback mechanisms match available UI components? |
| O-011 | What lesson schema already exists in code, if any? |

## Evidence limitation

The accessible conversation contains an early topic outline and learning-engine discussion, **not a finalized curriculum or actual lesson catalog**. Searches did not recover the precise **“UI library”** chat. No fictional approvals, chapter names, lesson IDs or implementation details have been introduced to fill those gaps.

See [CURRICULUM.md](CURRICULUM.md), [LEARNING_ENGINE.md](LEARNING_ENGINE.md), [EXERCISE_TYPES.md](EXERCISE_TYPES.md), and [LESSON_SCHEMA.md](LESSON_SCHEMA.md) for the corresponding source-based summaries.

## Framework request — 2026-11-28

Source: the user's “Lesson Framework & Reusable Learning Blocks” implementation request in this workspace.

| ID | Decision / scope | Status |
| --- | --- | --- |
| D-010 | Separate UI components, learning blocks, configurable exercise validation, lesson rendering/content and Learning Engine policy; use a versioned schema and registry | Confirmed framework instruction |
| D-011 | Add Learning Blocks documentation, editable reference templates and a JSON Lesson Playground; verify with existing lessons | Confirmed framework instruction |
| D-012 | Permit arbitrary theory/practice ordering and optional/repeated blocks; preserve UI language and existing curriculum; do not introduce unapproved progression/mastery rules | Confirmed framework constraints |

The implemented [schema v1](../docs/LESSON_SCHEMA.md) supersedes the earlier speculative worksheet for runtime integration. [Prototype validation adapters](../docs/LESSON_TEMPLATES.md) reuse recovered note, interval and chord examples; structural objectives/feedback mappings and ear-training/review templates are implementation demonstrations, not newly approved curriculum. O-001 and O-011 now have local implementation evidence; course approvals and O-003–O-009 remain open. The generic exercise inventory partially addresses O-010; rhythm assessment remains embedded in its older widget.

## Curriculum integration vertical slice — 2026-11-28

Source: the user's “Curriculum Integration & Vertical Slice” implementation request in this workspace. The request asks for 3–5 representative lessons, a learner-facing Student Preview, temporary session progress and basic prerequisite validation. It preserves curriculum decisions and excludes production progression, mastery and cooldown rules. In the subsequent clarification, the user explicitly directed: “Делаем новый каталог” (“Create a new catalog”).

Creating a new catalog for this slice is confirmed user-authorized scope. The [Student Preview catalog](unpublished/student.json) contains three recovered lessons as independent structured records. Their source content retains `prototype` provenance: catalog creation does not approve the recovered lessons as production curriculum, establish a track taxonomy or resolve O-003–O-009. Their selection and structured adaptations validate the architecture while production placement and content approval remain open.

| Selected existing lesson | Objective and source | Reused capabilities |
| --- | --- | --- |
| Meet the notes | Find and play C, D and E; all three note steps in `ui/src/music.js`, adapted through `ui/src/lesson-content.js` | Repeated explanation and guided-practice blocks, piano, contextual hints, pitch-class answer validation and completion |
| A little distance | Play a major second, major third and perfect fifth above C; all three interval steps in the same sources | Repeated definition, audio-example and independent-practice blocks; ordered MIDI answer validation and explanatory feedback |
| Your first chord | Build C major from C, E and G; existing C-major room and chord explanations, adapted through `ui/src/lesson-content.js` | Introduction, interactive piano demonstration, practice instructions, guided practice, summary, simultaneous triad audio example and completion; octave-independent pitch-class set validation |

The catalog retains the source category labels `THE BASICS`, `INTERVALS` and `YOUR FIRST CHORD` as preview groups. These are existing prototype topic groups, not an approved multi-track curriculum; lesson `track`, `chapter` and estimated duration remain `null`. Original lessons and framework fixtures are unchanged. Interval task instructions explicitly identify C4 and the upper D4/E4/G4 to match exact ordered MIDI evaluation. Added completion copy restates the existing objectives.

| Implementation choice | Status and boundary |
| --- | --- |
| Create a new catalog for the vertical slice | Confirmed user follow-up; three recovered lessons become independent structured catalog records while retaining prototype source status |
| Use one self-contained structured catalog with the existing schema and renderer | Implementation choice within the confirmed catalog scope; new lessons using existing blocks require content changes only |
| Demonstrate Notes → Intervals → C-major dependencies across source topic groups | Temporary preview fixture chosen for prerequisite validation, motivated by finding notes before playing intervals and identifying thirds/fifths before building a triad; no production prerequisite graph is approved |
| Use current-preview-session lesson completion to satisfy the fixture | Temporary integration behavior, not mastery, assessment policy, persistence, cooldowns or approval of hard product gates; reload starts a new session |

No new learning block or exercise type is required by this content. Production content adoption, approved tracks and prerequisite policy remain open. Runtime verification and deferred architectural work belong in the existing [implementation plan](../docs/IMPLEMENTATION_PLAN.md) and framework validation record.

## Pilot course implementation — 2026-11-28

Source: the user's “Pilot Course Implementation” instruction in this workspace. It explicitly authorizes implementing the ten-lesson [pilot proposal](PILOT_COURSE_PROPOSAL.md) as a functional, external-testing course, including editorial review and promotion of the three relevant prototypes **for this pilot**. This supersedes the proposal's pending-implementation status for pilot use; it does not approve a general production curriculum, track taxonomy or course mastery policy.

| ID | Pilot decision | Status / boundary |
| --- | --- | --- |
| D-013 | Implement all ten proposed lessons in the stated concept sequence, with delayed retrieval and a comparable final assessment. | Confirmed Pilot scope. All ten lessons in the [catalog](content/pilot.json) were approved at content version 1.0.0. |
| D-014 | Adapt and editorially verify the prototype notes, intervals and C-major chord lessons. | Confirmed pilot adoption only; the original Student Preview catalog remains prototype material. |
| D-015 | No registration, authentication, backend or database; persist and resume with localStorage. | Confirmed pilot product policy. |
| D-016 | Preserve first submitted answers apart from retries; record hint use, retries, lesson completion and session timestamps; support anonymized JSON export and confirmed manual reset. | Confirmed pilot research and data policy. |
| D-017 | Keep the 12-day schedule advisory; no mandatory cooldown or extra progression restrictions. | Confirmed pilot availability policy. Lessons have no hard prerequisites. |
| D-018 | Provide course overview, objectives, lesson states/progress, start/continue, theory and practice, feedback, post-lesson check and final questionnaire in a learner-facing entry point. | Confirmed pilot experience scope. |

Editorial checks for the authored catalog: C4=60, D4=62, E♭4=63, E4=64, F4=65, G4=67, A♭4=68, A4=69, B♭4=70, B4=71, C5=72 and D5=74. Ordered pairs use exact MIDI values; triads use octave-independent pitch classes. The C, G and F major/minor triad answers and all A/B keys agree with their audio pitches. Flat spellings appear in teaching context after blind first choices; the piano's sharp labels are explained when introduced. L1 and L10 each sample pitch location, an ordered major third, a major triad and lowered-middle-note hearing. L10 uses F and reversed comparison order. First submissions, rather than eventual completion, are the proposed comparison evidence.

## Nota V2 Pilot migration — 2026-12-12

The user's “Nota V2 — Content Engine & Complete Pilot Migration” brief authorizes publishing the same ten approved lessons in V2. The [catalog](content/pilot.json) preserves the English text, examples, answer definitions, completion requirements and order from the original Pilot. D-017 applies to both applications. Experimental courses, reference examples, drafts and test fixtures remain outside the approved release.

The original `/pilot` remains the research entry point for D-015, D-016 and D-018, including the questionnaire, export and reset. V2 stores guest learning activity separately in IndexedDB. Its attempts and completion records are excluded from the Pilot research dataset. No change to curriculum taxonomy, grading, mastery or pacing was authorized.

## Longitudinal pilot course proposal — 2026-11-28

Source: the user's “Pilot Course — Longitudinal Learning Experience” brief supplied in this workspace on 2026-11-28. At the time, the user requested an 8–10 lesson educational design and evaluation plan for product owner review, with no full-course implementation or unapproved Learning Engine rules. The resulting [ten-lesson intervals and triads plan](PILOT_COURSE_PROPOSAL.md) was **proposed — not approved** when written. Its `pilot-*` IDs, theme, sequence, 5–10-minute lesson estimates, 12-day schedule, teaching text, examples and pilot measures were design proposals. Adaptation candidates “Meet the notes,” “A little distance” and “Your first chord” retained prototype status in the source catalog. The proposal established no production track taxonomy, hard prerequisites, mastery policy, cooldown, persistence contract or analytics requirement. The later [pilot implementation direction](#pilot-course-implementation--2026-11-28) authorizes the scoped pilot catalog and policies in D-013–D-018; general production decisions remain open.


## Experimental curriculum expansion

The user's “Autonomous Curriculum Expansion & Exercise Variability” brief authorizes the experimental catalog exposed from Student Preview. The [expansion map](EXPANSION.md) records the authored concept sequence and its relationship to the approved pilot. Course and lesson prerequisites guide study order. Learners and reviewers can open any lesson in the expansion preview. The preview records local completion and resumes a practice set from its saved seed. A new set is an explicit action after completing a generated lesson. Curriculum release approval, device testing and any shared progression policy remain open.

## Single application consolidation

The product owner retired the requirement for simultaneous production generations after PR #15. The ten Pilot revisions and answer semantics remain unchanged. The learner catalog at root uses only the published manifest. Experimental courses, recovered lessons, proposals and translation evidence remain separate. References above to old paths describe the decision at that time and can be resolved in `archive/nota-v1-final`. See [recovery and approval status](content/README.md).

## Curriculum expansion and educational review

The Curriculum Expansion & Educational Review brief authorizes preparing the five existing Intervals lessons and a new introductory Rhythm & Time course in English and Russian. They remain unpublished candidates pending explicit product-owner approval. Existing lesson IDs and approved Pilot revisions stay intact. The five-direction map and recommended preparation are proposals for review. The review does not introduce mandatory prerequisites, timers or mastery thresholds. [Candidates](CANDIDATE_MAP.md) · [Experimental audit](CANDIDATE_AUDIT.md)
