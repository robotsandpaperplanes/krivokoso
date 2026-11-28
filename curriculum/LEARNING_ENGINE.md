# Learning Engine — Parallel Tracks and Progression

**Handoff date:** 2026-11-27  
**Purpose:** Record the proposed learning-system behavior without treating discussion examples as implementation requirements.

## Status summary

| Area | Evidence from discussion | Status |
|---|---|---|
| Learn multiple tracks concurrently | User wants to learn Intervals and Rhythm simultaneously instead of following a single fixed sequence | **User direction (not finalized)** |
| Cross-track roadblocks | User suggests redirecting learners to supporting subjects if they advance too far in one track | **User direction (not finalized)** |
| Temporary cooldown | User suggested a cooldown of a couple of days as a possible restriction | **User idea; not specified/approved** |
| Practice during a restriction | User explicitly wants previously learned Rhythm material still practicable when another track is restricted | **User-stated behavioral expectation**, subject to roadblock design |
| Hard vs. soft prerequisite | Assistant proposed differentiating required knowledge from recommended knowledge | **Proposed** |
| Consolidation checkpoint | Assistant proposed demonstrations of understanding before progressing | **Proposed** |
| Knowledge-based gates rather than timers | Assistant recommended mastery checks in place of mandatory time gates | **Proposed; not approved** |
| Learn / Practice / Challenge separation | Assistant proposed three learning activities | **Proposed** |

## Parallel learning tracks

**User direction (not finalized):** the product should permit concurrent work on distinct streams, e.g. Intervals and Rhythm. It should not force everyone through a global linear syllabus.

An illustrative user scenario from the discussion: a learner progresses to approximately **level 7 in Intervals** while lacking supporting material from another area such as Scales. This was a **hypothetical example**; there is no approved seven-level cap, and no defined level-to-lesson mapping.

The later proposed five-stream grouping is documented in [CURRICULUM.md](CURRICULUM.md). Its names and count are not frozen.

## Roadblocks and cross-track prerequisites

**User idea:** after advancing substantially in one subject, the learner may be directed back toward another subject to strengthen prerequisites. Precise dependency pairs and thresholds are **unresolved**.

**Assistant-proposed classification — not approved:**

| Type | Meaning | Example used in discussion |
|---|---|---|
| Hard prerequisite | Essential supporting knowledge required before continuing | Understanding thirds before triad construction |
| Soft prerequisite | Recommended supporting material; the learner could still proceed | Major-scale knowledge before chord progressions |
| Consolidation checkpoint | A demonstration of understanding or practice before moving on | Identifying intervals correctly without hints |

No graph, thresholds, failure/skip behavior, or exception rules have been approved.

## Cooldowns

**User idea:** a learner who outpaces other tracks could face a **cooldown for a couple of days** in the ahead-of-schedule area, while retaining practice access to previously learned material elsewhere.

**Assistant counterproposal:** avoid arbitrary mandatory timers; favor a **knowledge-based checkpoint** or **advisory cooldown** so progress is not blocked solely by elapsed time. This recommendation was discussed but **not adopted as a final decision**.

**Unresolved:** whether cooldowns exist at all; exact duration; timer start/reset; whether practice or challenge can bypass cooldown; whether an assessment can unlock progress; offline and repeat-learner behavior.

## Mastery and assessment

**Confirmed:** lessons include practice.  
**Proposed:** use evidence of understanding rather than time spent as the primary progression signal; potentially use mastery checks without hints, contextual feedback, and a test-out for prior knowledge.

**Not established:** mastery threshold, scoring, attempt limits, retention model, spaced repetition algorithm, hint penalty, assessment retakes, mastery decay, data model, or persistence requirements.

## Practice availability

**User-stated expectation:** restricting a learner's progress in one track should **not remove access to already learned practice**. The user used Rhythm as an example of a track that remains available for practice while Intervals/Scales progression is restricted.

**Proposed generalization:** unlocked learning content remains repeatable; practice should remain available independently from unlocking new lessons. This was the assistant's broader rule, not a fully specified approved policy.

## Suggested separation of activities (**Proposed**) 

- **Learn:** introduce concepts, potentially subject to knowledge prerequisites.
- **Practice:** reinforce previously learned concepts; remain available.
- **Challenge:** apply knowledge across topics; potentially require multiple competencies.

These are conceptual activity types, not confirmed screens or modules.

## Open rules requiring product decisions

1. Is concurrency an approved architectural requirement, and how many subject streams are in v1?
2. Which prerequisites are genuinely hard versus advisory?
3. What conditions trigger a roadblock, and where does the learner go next?
4. Will cooldowns be mandatory, optional, advisory, or omitted?
5. What proves mastery? How are returning or advanced learners handled?
6. What remains available while progression is restricted: previously completed lessons, exercises, challenges, audio demos?
7. Can a user bypass a roadblock through an assessment?

For user-facing decisions and their status, see [DECISIONS.md](DECISIONS.md).
