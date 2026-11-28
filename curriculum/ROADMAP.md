# Roadmap — Proposed Migration and Implementation Priorities

**Handoff date:** 2026-11-27  
**Status:** **Proposed prioritization only.** No implementation milestones or dates were approved. This is a safe continuation order, not an expansion or redesign of the curriculum.

## Priority 0 — Recover and audit existing source material

- [ ] Retrieve the original **“UI library”** chat or the corresponding Codex project component inventory.
- [ ] Identify actual reusable UI components, interaction behaviors and APIs.
- [ ] Find any authored lesson, exercise, chapter or media content not available in this chat.
- [ ] Reconcile these files with existing code/docs, preserving original authored material.

**Exit condition (proposed):** verified UI/lesson inventory; no assumptions presented as existing functionality.

## Priority 1 — Resolve product decisions

- [ ] Approve the track structure (the nine-module and five-track sketches are alternatives, not merged requirements).
- [ ] Decide whether parallel tracks are a fixed product requirement.
- [ ] Decide the meaning of roadblocks and whether cooldowns are needed.
- [ ] Define whether already learned practice remains universally available or only in specified cases.

**Exit condition (proposed):** unresolved choices in [DECISIONS.md](DECISIONS.md) have explicit decisions/owners.

## Priority 2 — Inventory chapters, lessons and objectives

- [ ] Preserve and catalog existing authored content first.
- [ ] Assign existing lessons to the approved tracks/chapters without inventing content during migration.
- [ ] Document objectives and actual prerequisites per authored lesson.
- [ ] Adopt or adapt a lesson record schema to existing implementation requirements.

**Exit condition (proposed):** traceable lesson catalog and schema that match source material.

## Priority 3 — Specify the learning engine

- [ ] Define the chosen parallel-progression model and cross-track dependency mapping.
- [ ] Specify roadblock display/unlock logic and any cooldowns.
- [ ] Define what mastery or prior-knowledge checks count toward progression.
- [ ] Specify practice access under every restriction scenario.

**Exit condition (proposed):** deterministic progression rules with test cases; no arbitrary assumed level thresholds.

## Priority 4 — Match practice formats to verified UI

- [ ] Map authored exercises to actual UI library components.
- [ ] Specify learner input, validation, hints, feedback and repetition behavior for each genuine exercise format.
- [ ] Verify accessible alternatives and audio requirements against the implemented system.

**Exit condition (proposed):** practice specifications are buildable with confirmed components, or documented as requiring new work.

## Priority 5 — Validate with a limited existing-content slice

- [ ] Use **existing** lessons (if recovered) to check theory → practice → feedback → progression integration.
- [ ] Check simultaneous track study, a triggered prerequisite and continued practice availability.
- [ ] Confirm every lesson and rule traces to an approved requirement or a clearly labeled proposal.

**Exit condition (proposed):** a validated content-engine workflow without curricular expansion during migration.

## Explicit non-goals of this handoff

- No new tracks, chapters or lessons.
- No new exercise mechanics, scoring system or cooldown algorithm.
- No assumption that any illustrative UI components are already implemented.
- No conversion of preliminary assistant recommendations into approved requirements.
- No promised delivery dates, engineering estimates or release commitments.

The source of truth for decision status is [DECISIONS.md](DECISIONS.md).
