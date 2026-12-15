# Project agents

These six project-scoped agents use Codex's [standalone custom-agent format](https://developers.openai.com/codex/subagents#custom-agents): one `.codex/agents/<name>.toml` with `name`, `description` and `developer_instructions`. The filename matches the agent name. No project `config.toml`, model override, permission override or feature flag is needed. Model, permissions, provider and connected tools follow the parent session. File scopes are instructions, not filesystem sandbox boundaries.

The primary agent remains the coordinator; see [root guidance](../AGENTS.md) for delegation and integration rules. Role files contain exact ownership, allowed modifications, required context, collaboration boundaries and checks. Load only the selected role's relevant references.

## Role inventory

| Name | Role file |
| --- | --- |
| `ui-kit-controller` | [UI kit](agents/ui-kit-controller.toml) |
| `curriculum-designer` | [Curriculum](agents/curriculum-designer.toml) |
| `lesson-framework-developer` | [Lesson framework](agents/lesson-framework-developer.toml) |
| `music-engine-developer` | [Music engine](agents/music-engine-developer.toml) |
| `learning-engine-developer` | [Learning engine](agents/learning-engine-developer.toml) |
| `qa-reviewer` | [QA](agents/qa-reviewer.toml) |

The [module contracts](../docs/architecture/MODULE_CONTRACTS.md) define runtime responsibilities. The coordinator owns mixed integration, deployment, platform data and root configuration unless explicitly assigned.

## Validation

Parse each role as TOML. Check nonempty name, description and developer instructions, unique names matching filenames and agreement with current ownership. The six role files express defaults. A task assignment sets the actual writable scope.
