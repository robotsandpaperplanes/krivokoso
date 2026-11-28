# Project agents

These six project-scoped agents use Codex's [standalone custom-agent format](https://developers.openai.com/codex/subagents#custom-agents): one `.codex/agents/<name>.toml` with `name`, `description` and `developer_instructions`. The filename matches the agent name. No project `config.toml`, model override, permission override or feature flag is needed. Model, permissions, provider and connected tools follow the parent session. File scopes are instructions, not filesystem sandbox boundaries.

The primary agent remains the coordinator; see [root guidance](../AGENTS.md) for delegation and integration rules. Role files contain exact ownership, allowed modifications, required context, collaboration boundaries and checks. Load only the selected role's relevant references.

## Inventory and source

Setup requested by the user on 2026-11-28. Inspection found no existing personal agents in `~/.codex/agents/`, no legacy `[agents.<name>]` registrations in the global config, no global `AGENTS.md`/override, and no project `.codex/` or `.agents/` configurations. Six missing agents were created; no custom agents were reused. Existing root guidance, architecture and domain documentation were reused. Global configuration and application/curriculum files were left unchanged.

| Name | Role file |
| --- | --- |
| `ui-kit-controller` | [UI kit](agents/ui-kit-controller.toml) |
| `curriculum-designer` | [Curriculum](agents/curriculum-designer.toml) |
| `lesson-framework-developer` | [Lesson framework](agents/lesson-framework-developer.toml) |
| `music-engine-developer` | [Music engine](agents/music-engine-developer.toml) |
| `learning-engine-developer` | [Learning engine](agents/learning-engine-developer.toml) |
| `qa-reviewer` | [QA](agents/qa-reviewer.toml) |

Architecture and the curriculum decision register remain authoritative for domain boundaries and approval status. In particular, a course Learning Engine, course catalog, mastery/cooldown policy and shared persistence are still open dependencies; the role configuration does not implement or approve them.

## Validation

Validate all six files as TOML, requiring nonempty string fields `name`, `description`, `developer_instructions`, unique names matching filenames, and no unrecognized settings. Check referenced local paths and the ownership split against the architecture. On a fresh Codex session, confirm that all six custom names are discovered; existing sessions may retain their original agent list.

Validated on 2026-11-28 with the installed Codex CLI `0.171.0-alpha.13.2`:

- All six TOML files parse, use exactly the three supported required fields, have unique names matching filenames, and specify all seven requested responsibility/context/verification areas.
- `codex debug prompt-input 'Configuration discovery check only; do not execute a task.'` discovered all six names and their exact descriptions in the native available-role list. This rendered startup context locally without spawning agents or executing a model task.
- `codex --strict-config app-server --print-startup-config` passed native startup configuration validation.
- Local guidance links, current ownership paths and grouped path references resolve; primary ownership scopes do not overlap. Mixed files and cross-domain contracts remain with the coordinator.
- SHA-256 comparisons confirm application, generated output, curriculum, existing docs and global configuration are unchanged. Only root `AGENTS.md` and the new `.codex/` configuration/documentation were authored. This workspace has no Git metadata, so file hashes were used for scope verification.

No unresolved configuration issues were found. Application tests/build and browser smoke checks were unnecessary for this configuration-only change. The native discovery check used a fresh startup context; open chats may need a fresh session to expose the new roles.
