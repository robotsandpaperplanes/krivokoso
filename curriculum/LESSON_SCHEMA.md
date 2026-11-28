# Lesson Schema — Working Documentation Template

> Historical handoff below is preserved. The framework now has an [implemented v1 contract](../docs/LESSON_SCHEMA.md); this does not approve a course catalog.


**Handoff date:** 2026-11-27  
**Status:** **Proposed schema, not approved or implemented.** The user requested reusable lesson structure for migration; no existing machine-readable lesson schema was available for preservation.

## 1. What is established

**Confirmed educational format:** short lesson with theory introduction and practice.  
**Not established:** exact fields, format, lesson duration, required media, completion rules, validation schema and implementation APIs.

An assistant previously proposed a 5-part anatomy:

1. Introduction
2. Demonstration
3. Guided practice
4. Challenge
5. Takeaway

This was **not formally approved**. The assistant suggested 3–5 minutes as a target, also **not approved**.

## 2. Prior suggested data fields

Earlier discussion proposed these field names for a lesson engine: `id`, `track`, `prerequisites`, `learningObjectives`, `theoryBlocks`, `exercises`, `hints`, `feedback`, `masteryCriteria`. Other documentation fields below are an organizing aid, not proof of existing code.

## 3. Proposed reusable lesson record (YAML illustration)

```yaml
# TEMPLATE ONLY — no lesson content or UI capability is implied.
id: null
track: null
chapter: null
title: null
status: draft

learningObjectives: []
prerequisites: []  # Cross-track or within-track rules TBD

theoryBlocks: []
demonstration: null

exercises:
  # Each authored exercise may eventually record:
  # - prompt
  # - interaction (must map to VERIFIED UI library component)
  # - validation
  # - hints
  # - feedback
  # - repeatability
  []

hints: []
feedback: null
masteryCriteria: null
takeaway: null
unlocks: []
```

Fields are intentionally empty. No particular storage format, API schema, or mandatory field semantics are approved. `status` and `chapter` are included for documentation convenience, not because they were previously defined.

## 4. Human-authored lesson worksheet (**Proposed**)

| Field | What the content author would record | Status |
|---|---|---|
| Track / chapter | Curriculum placement | Not finalized |
| Lesson name | One concept addressed | Not finalized |
| Learning objective | What the learner should understand or do | Concept requested; no lesson-specific objectives exist |
| Prerequisites | Required/recommended prior concepts | Roadblock model unresolved |
| Theory introduction | Short explanation | **Confirmed in principle** |
| Demonstration | Visual/audible illustration | Proposed |
| Guided practice | Supported interactive task with hints | Practice confirmed; guided form proposed |
| Independent challenge | Task completed without help | Proposed |
| Feedback | Explanation after responses | Proposed |
| Mastery criteria | How completion is assessed | Unspecified |
| Takeaway | One memorable principle | Proposed |
| Unlocks | What becomes accessible next | Unspecified |

## 5. Existing illustrative lesson fragment (NOT an approved lesson)

A previous assistant response used a **major third** to illustrate the lesson concept: four semitones; example **C → E**; a request for the learner to select a corresponding note. The full original scripted lesson was not recovered. This fragment must **not** be treated as published content or as a complete lesson record.

## 6. Integration guidance

- Before implementation, compare this template with the actual UI library, lessons and code already in the new Codex project.
- Preserve any existing schema or authored lessons found there; do not overwrite them with this proposed template.
- Keep authored content separate from component/API assumptions until the UI inventory is verified.
- Record approvals for changes in [DECISIONS.md](DECISIONS.md).
