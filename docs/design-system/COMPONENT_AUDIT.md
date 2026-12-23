# Component inventory

All public entries below are under `@nota/ui-kit`. Storybook loads the same code as the learner application.

| Entry | Ownership and use |
| --- | --- |
| [primitives](../../packages/ui-kit/src/primitives) | Button, Switch, SegmentedControl, RotaryKnob and SteppedFader use the established tactile elements. TextField, Checkbox, Select, Dialog and ProgressIndicator own form and focus behavior. |
| [elements](../../packages/ui-kit/src/elements) (private) | Native light-DOM controls own gestures, keyboard, focus, voice identities and localized labels. ControlElement reconciles React attributes and event subscriptions for elements with getter-only properties. |
| [instruments](../../packages/ui-kit/src/instruments) | PianoRoll, GuitarFretboard, InstrumentViewport and RhythmPad. See [instrument contracts](INSTRUMENTS.md). The [Rhythm Playground](RHYTHM_PLAYGROUND.md) prototype has a dedicated instrument entry point. |
| [theory](../../packages/ui-kit/src/theory) | TheoryExplainer exposes topic or interval structure, playback frames, completion and cancellation. |
| [learning](../../packages/ui-kit/src/learning) | LearningBlock consumes exercise data and state. The block catalog and JSON editor use isolated examples. |
| [patterns](../../packages/ui-kit/src/patterns) | CourseCatalog, CourseTile, CourseDetails, LessonList, PlaygroundTile, PlaygroundDetails and WorkspaceNavigation accept route and status data from their host. See [workspace examples](../student-workspace/README.md). |
| [sound](../../packages/ui-kit/src/sound) | Sound scope and optional specimen provider. The platform service owns playback. |
| [locale](../../packages/ui-kit/src/locale.tsx) | Immutable formatting contexts for English, Russian and Spanish with letter or solfege spelling. |
| [theme.css](../../packages/ui-kit/src/theme/index.css) | Tokens, fonts, instrument geometry, materials, transitions and state styling. |

## Archival evidence

[Workshop Evidence](../../packages/ui-kit/src/elements/WorkshopEvidence.stories.tsx) alone loads the fixed C-major display, chord builder and fifth challenge. These examples exercise the original interaction semantics. The [comparison story](../../packages/ui-kit/src/sound/InteractionSound.stories.tsx) mounts one set of elements through the original event wiring and another through public React bindings. Separate frozen measurements cover sound, travel and dimensions. No page controller or second copy of the controls is required.

The former lesson-room element orchestrated one lesson. LessonPage and the core session now own that flow. The [retirement inventory](../architecture/MIGRATION_PLAN.md) maps remaining files to their owners.
