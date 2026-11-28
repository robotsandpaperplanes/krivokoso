# Curriculum — Music Theory Learning App

**Handoff date:** 2026-11-27  
**Scope:** Existing discussion only; not a new curriculum design.  
**Status terms:** **Confirmed** = explicitly established by the user; **User direction (not finalized)** = approach raised by the user for discussion; **Proposed** = assistant recommendation, not approved; **Unspecified** = not yet documented.

## 1. Purpose and format

**Confirmed**

- The app helps learners understand the basics of music theory, including **notes, intervals, modes, rhythm, and harmony**.
- Lessons should be **bite-sized** and include a **brief theoretical introduction and practice**.
- The curriculum/content workspace and its documentation operate **in English**.
- An existing UI library has been developed elsewhere in the project; its exact component inventory was **not retrievable** for this handoff. Do not treat any suggested interface component as implemented.

**User direction (not finalized)**

- Avoid a compulsory end-to-end sequence such as Fundamentals → Intervals → Scales → Rhythm.
- Let learners progress in several directions at once (the user explicitly mentioned learning **Intervals** and **Rhythm** simultaneously).
- Introduce cross-track progression constraints when a learner advances far ahead of relevant supporting knowledge. Details remain open; see [LEARNING_ENGINE.md](LEARNING_ENGINE.md).

## 2. Two *alternative proposals* discussed — neither is the approved curriculum

### A. Earlier nine-module outline (**Proposed; preliminary**)

| Proposed module | Topics mentioned in the original outline |
|---|---|
| Fundamentals | Notes; pitch; octaves; accidentals |
| Intervals | Semitones; whole tones; interval qualities |
| Scales | Major, minor and pentatonic scales; scale degrees |
| Chords | Triads; inversions; seventh chords |
| Harmony | Chord functions; progressions; cadences |
| Modes | Modal structures; characteristics; applications |
| Rhythm | Beats; subdivisions; time signatures; syncopation |
| Tonality | Keys; tonic; modulation; circle of fifths |
| Composition | Melody; tension; resolution; musical structure |

This was an assistant-produced **topic/module sketch**, not a chapter sequence or approved lesson plan.

### B. Later five-parallel-track outline (**Proposed; preliminary**)

| Proposed track | Topic description from discussion |
|---|---|
| Notes & Pitch | Notes, octaves, accidentals, pitch relationships |
| Intervals | Distances, qualities, recognition |
| Scales & Modes | Patterns, tonal centers, scale structures |
| Chords & Harmony | Chord construction, functions, progressions |
| Rhythm & Time | Pulse, subdivisions, meter, rhythmic patterns |

This later grouping reflects the discussion of parallel learning, but **the number of tracks, names, groupings and order were not approved**. Do not merge the two outlines into a third design during migration.

## 3. Chapters and lessons

**Unspecified / not available:** No finalized chapter list, numbered lesson catalog, lesson IDs, ordered learning objectives per chapter, or completed lesson scripts were available in the accessible conversation history. Do **not** create placeholder chapters with invented titles and treat them as existing content.

The established overall learning objective is **understanding music-theory fundamentals through short explanations and practice**. Track-topic phrases in §2 describe areas of coverage, **not approved measurable outcomes**.

### Existing lesson-related examples — *illustrations only, not published lessons*

- **Major third**: a prior assistant example illustrated that a major third spans **four semitones**, with **C → E** as an example and a prompt to select a corresponding note. This was expressly an illustrative draft, **not an approved or completed lesson**. Its exact full script was not available.
- **Triad construction and thirds**: cited as a possible prerequisite relationship, not an authored lesson.
- **Identifying intervals without hints**: cited as an example of a consolidation or mastery check, not an authored exercise specification.

No additional existing lesson text was found. See [LESSON_SCHEMA.md](LESSON_SCHEMA.md) for a *proposed* format to capture lessons after source recovery.

## 4. Lesson progression and anatomy

**Proposed** earlier lesson anatomy (no approval recorded):

1. Introduction — one concept, briefly explained.
2. Demonstration — visual/interactive/audible example.
3. Guided practice — a basic exercise with contextual hints.
4. Challenge — independent application.
5. Takeaway — one key principle.

The assistant also suggested a **3–5-minute** duration; that is **not a confirmed time requirement**.

**Confirmed format constraint:** theory introduction + practice, bite-sized.  
**User direction (not finalized):** parallel progression between subject areas.  
**Not established:** individual lesson order, exact track levels, cross-track thresholds, unlock criteria, chapter boundaries, and estimated durations.

## 5. Migration guardrails

- Preserve the two historical proposed outlines separately until an explicit curriculum decision is made.
- Do not infer the existence of nine final modules, five final tracks, seven levels, or any particular lesson numbering.
- Do not invent lessons to fill the missing chapter/lesson inventory.
- Validate actual UI capabilities against the source project before assigning exercises to components.
- For progression mechanics and their status, see [LEARNING_ENGINE.md](LEARNING_ENGINE.md) and [DECISIONS.md](DECISIONS.md).
