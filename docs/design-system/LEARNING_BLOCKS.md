# Learning Block presentation

See the [fourteen block contracts](../LEARNING_BLOCKS.md) and [public implementation](../../packages/ui-kit/src/learning/LearningBlock.tsx). The [catalog](../../packages/ui-kit/src/learning/BlockCatalog.stories.tsx) supplies working examples. The [JSON editor](../../packages/ui-kit/src/learning/Authoring.stories.tsx) exercises whole lessons with the same component.

Use stable block IDs and a new interaction state for each block. Supply translated interface labels, the language of the authored content, optional audio callbacks and instrument events. The host stops playback on navigation. In learner mode, supply the Lesson Engine state and dispatch function. In standalone examples, keep local attempts independent of progress. A Russian review fixture does not authorize translation of the published course.

[Authoring](../CONTENT_AUTHORING.md) · [Exercise semantics](../EXERCISE_TYPES.md) · [Ownership](LEARNING_BOUNDARIES.md)
