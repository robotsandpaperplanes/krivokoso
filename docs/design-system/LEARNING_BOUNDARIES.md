# Learning and progress boundaries

The [course patterns](../../packages/ui-kit/src/patterns/CoursePatterns.tsx) accept lesson links, states, completion counts and display metadata. A locked specimen demonstrates rendering only. The [Pilot policy](../../packages/core/src/learning.ts) keeps every lesson available. It derives status from saved evidence for the exact content revision.

The [Lesson Engine](../../packages/core/src/session.ts) owns submission history and per-run completion. [Exercise validation](../EXERCISE_TYPES.md) owns correct answers. A component receives a state snapshot and dispatches an action. The application owns saving and a repeat receives a new run ID. [Data contracts](../architecture/DATA_MODEL.md) define immutable evidence and conflict handling.

Authored feedback, local assessment and course credit are distinct. The [decision register](../../curriculum/DECISIONS.md) does not authorize general mastery, prerequisite enforcement or cooldown rules. Storybook specimens, draft previews and recovered prerequisite examples cannot persist learner credit.
