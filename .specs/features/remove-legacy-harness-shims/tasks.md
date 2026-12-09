# Task List: Remove Legacy Harness Shims — MetaGPT SOP Schema Contract

## Sequence Guidelines (MetaGPT SOP)
- **Strict Sequential Order**: Tasks must be executed top-to-bottom without reordering or cherry-picking.
- **Atomic File Boundaries**: Each task must modify at most 1–3 specific target files.
- **Decoupled Test Setup**: Test harness (`Type: test`) MUST precede implementation tasks (`Type: feat`).
- **Sensor Evidence Gate**: Mark complete `[x]` ONLY after passing build, lint, and test sensors with recorded evidence.

## Implementation Tasks

| Status | ID | Type | Description | Target Files | Dependencies | Evidence |
|---|---|---|---|---|---|---|
| [x] | TASK-01 | test | Update harness parity test to assert AGENTS.md and absence of legacy shims | `tests/antigravity-harness-v2.test.js` | None | Updated BR-6 test in tests/antigravity-harness-v2.test.js |
| [x] | TASK-02 | feat | Delete legacy root shim files CLAUDE.md, .cursorrules, .windsurfrules, .clinerules | `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, `.clinerules` | TASK-01 | Deleted CLAUDE.md, .cursorrules, .windsurfrules, .clinerules |
| [x] | TASK-03 | feat | Remove legacy shim filenames from root sync lists in setup.ps1 and setup.sh | `setup.ps1`, `setup.sh` | TASK-02 | Updated $canonicalRootFiles in setup.ps1 and ROOT_FILES in setup.sh |
| [x] | TASK-04 | docs | Remove legacy shim references from README.md and regenerate docs/index.html | `README.md`, `docs/index.html` | TASK-03 | Updated README.md, exported docs/index.html; all sensors & tests pass |

## Schema Dictionary
- **Status**: `[ ]` (Pending) | `[x]` (Verified Complete).
- **ID**: `TASK-01`, `TASK-02`, etc.
- **Type**: `test` | `feat` | `fix` | `refactor` | `docs` | `review`.
- **Target Files**: Concrete relative file paths.
- **Dependencies**: Comma-separated preceding task IDs or `None`.
- **Evidence**: Commit hash (`git rev-parse --short HEAD`) + sensor output snippet.
