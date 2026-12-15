# Repository guidance

Read [README](README.md) and [architecture](docs/ARCHITECTURE.md) first, then the references for the assigned work. Preserve user changes. The only learner application is `apps/web` at `/`. The only UI Kit is `packages/ui-kit`. Do not restore the retired host, standalone builders, compatibility bridges or duplicate components and engines. Consult `archive/nota-v1-final` for historical evidence when needed. Never use generated bundles as source.

## Boundaries

- Follow the [module contracts](docs/architecture/MODULE_CONTRACTS.md). Keep music, evaluation, sessions and learning policy pure in core. Platform owns browser audio, identity and learner repositories. Keep account integration inactive until authorized. Preserve the IndexedDB scope, historical attempts and separate study data.
- Use the [component inventory](docs/design-system/COMPONENT_AUDIT.md) and [contribution guide](docs/design-system/CONTRIBUTING.md). Extend existing controls through typed contracts. Keep semantic tokens, states, accessible interaction and scoped CSS with the component. Avoid broad native selectors, internal overrides and specificity fixes. Add interactive Storybook coverage.
- Pass language, notation and sound explicitly. Preserve [interaction and sound](docs/design-system/INTERACTION_SOUND.md), input sensitivity, animations, instrument geometry and licensed assets. Separate automated evidence from listening or physical touch approval.
- Start curriculum changes with [the index](curriculum/README.md), [decision register](curriculum/DECISIONS.md) and [authoring workflow](docs/CONTENT_AUTHORING.md). Write in English. Preserve revision hashes. Keep proposals, unpublished examples and approved publication separate. Never infer a learning policy or translate authored lessons without approval.
- Keep historical files under `docs/design-system/references` and archival fixtures outside production imports. Preserve the protected Storybook deployment and the [rollback plan](docs/architecture/MIGRATION_PLAN.md).

## Coordination

The primary agent owns integration, configuration and final verification. Delegate only when specialization or independent parallel work provides a clear benefit. Assign objectives, exact writable paths, references, acceptance criteria and concurrent ownership before delegating. Use one writer per file. Specialists do not delegate further. Report changed paths, decisions, tests and unresolved risks. See [project roles](.codex/README.md).

## Verification

Use the root commands in README. For runtime changes run `npm run check`, `npm test`, `npm run build:vercel` and `npm run test:browser`. For shared UI or engine changes also build Storybook and run both its browser suites. Check relevant devices, locales, keyboard and pointer behavior, lifecycle and persisted state. Review screenshot changes against the previous release. For documentation-only changes check links, commands and ownership. Record durable findings in the owning document.
