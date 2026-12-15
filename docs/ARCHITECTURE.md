# Nota architecture

[The learner app](../apps/web/src/main.tsx) composes the published course, React UI Kit, pure engines and browser services. [Storybook](../.storybook/preview.tsx) mounts the same package components with isolated example state. It has no learner repository.

## Dependency graph

```text
apps/web             → @nota/ui-kit, @nota/core, @nota/platform, curriculum/content
Storybook + fixtures → @nota/ui-kit, @nota/core, platform audio, curriculum examples
@nota/ui-kit         → @nota/core, platform audio contracts and scoped sound host
@nota/platform       → @nota/core
curriculum/content   → authored JSON, locale overlays and assets
unpublished examples → pure core helpers
@nota/core           → framework-independent rules and types
```

The [boundary check](../scripts/check-boundaries.mjs) follows imports and re-exports, checks entry points and stylesheet references, rejects cycles, duplicate engine owners, retired paths, UI storage access and learner imports of unpublished material. Tests use injected storage, audio graphs and isolated browser contexts. See the [module contracts](architecture/MODULE_CONTRACTS.md) and [decision record](architecture/DECISIONS.md).

## Runtime

1. Vite builds the learner shell at `/`. [Routes](../apps/web/src/routes.ts) use real links, history, Back and Forward. The shell restores focus on navigation and cancels outgoing playback. [Vercel](../vercel.json) redirects bookmarks and rewrites named deep links.
2. [The catalog](../apps/web/src/catalog.ts) loads a [validated release](architecture/CONTENT_SCHEMA.md). The [learning policy](../packages/core/src/learning.ts) maps evidence to status. No lesson requires an earlier completion.
3. [LessonPage](../apps/web/src/lesson-page.tsx) dispatches actions to the [Lesson Engine](../packages/core/src/session.ts). The pure session tracks position, responses and local completion. [Exercise rules](EXERCISE_TYPES.md) own correctness and retries. A [Learning Block](LEARNING_BLOCKS.md) renders data and emits actions. Presentation cannot grant course credit.
4. [The writer](../apps/web/src/lesson-writer.ts) serializes saves. A [learner repository](../packages/platform/src/learner.ts) commits a versioned snapshot, attempts, completion and revision atomically. Identity supplies a stable scope. [Storage contracts](architecture/DATA_MODEL.md) explain repeats and conflicts.
5. [AudioService](../packages/platform/src/audio.ts) owns browser activation, gain, scheduling, cleanup and one lazy synthesis engine per host. Free exploration reuses its timbre and timing options. React supplies the sound port to controls and callbacks to instruments. Review [sound evidence](design-system/INTERACTION_SOUND.md) before changing any parameter.

## Language and theme

`NotaLocaleProvider` takes an explicit language and notation from the app or Storybook. Each subtree has independent formatting. Web Components receive the formatter through their `notaLocale` property. English and letter names are the defaults. Russian and Spanish interface strings come from the existing catalogs. The shell sets the document language for assistive technology. Components do not infer preferences from it. Published metadata uses its approved overlays. Missing authored translations fall back to English and carry the corresponding language tag. Grading uses stable IDs, choices and MIDI.

The [single theme entry](../packages/ui-kit/src/theme/index.css) loads scoped materials followed by tokens and state rules. Keep the dark default, light option, licensed typography and shared geometry. See [contribution rules](design-system/CONTRIBUTING.md).

## Preserved integrations

[Account modules](ACCOUNT_PERSISTENCE.md) are isolated for a later migration. They have no application startup hook. The read-only [study export](RESEARCH.md) is a small utility in the same build, independent of the learner entry. Neither service changes the hosted database. [Retirement and rollback](architecture/MIGRATION_PLAN.md) explain the archive and data compatibility gates.
