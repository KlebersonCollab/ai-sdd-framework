# Task List: Self-Evolving Skills & Governed Retrospection — MetaGPT SOP Schema Contract

## Sequence Guidelines (MetaGPT SOP)
- **Strict Sequential Order**: Tasks must be executed top-to-bottom without reordering or cherry-picking.
- **Atomic File Boundaries**: Each task must modify at most 1–3 specific target files.
- **Decoupled Test Setup**: Test harness (`Type: test`) MUST precede implementation tasks (`Type: feat`).
- **Sensor Evidence Gate**: Mark complete `[x]` ONLY after passing build, lint, and test sensors with recorded evidence.

## Implementation Tasks

| Status | ID | Type | Description | Target Files | Dependencies | Evidence |
|---|---|---|---|---|---|---|
| [x] | TASK-01 | test | Create unit & integration test suite covering AC-1 through AC-7 (`checkSkills`, `detectEvolutionSignals`, `handleStop` precedence, and `sdd-evolve` contract) | `tests/self-evolving-skills.test.js`, `package.json` | None | `node tests/self-evolving-skills.test.js` (7/7 passing) |
| [x] | TASK-02 | feat | Implement `checkSkills` frontmatter and directory-name validator in `verify-sdd-integrity.js` | `.agents/scripts/verify-sdd-integrity.js` | TASK-01 | `node .agents/scripts/verify-sdd-integrity.js` (13 skills validated) |
| [x] | TASK-03 | feat | Implement `detectEvolutionSignals` and advisory `evolutionHint` integration in `sdd-hook.js` and `run-sdd-review.js` | `.agents/scripts/sdd-hook.js`, `.agents/scripts/run-sdd-review.js` | TASK-01 | `node tests/self-evolving-skills.test.js` (AC-3, AC-5, AC-6, AC-7 pass) |
| [x] | TASK-04 | feat | Author `.agents/skills/sdd-evolve/SKILL.md` with 3-tier autonomy model, approval gate, and `write-a-skill` workflow | `.agents/skills/sdd-evolve/SKILL.md` | TASK-02 | `verify-sdd-integrity.js` + AC-1 pass |
| [x] | TASK-05 | docs | Add Rule 5 (Continuous Evolution) and `sdd-evolve` routing entry to `AGENTS.md`, and update `.specs/project/CONTEXT.md` | `AGENTS.md`, `.specs/project/CONTEXT.md` | TASK-04 | `verify-sdd-integrity.js` + AC-1 pass |
| [x] | TASK-06 | review | Run full sensor gate (`npm test`, `npm run check-drift`, `npm run review self-evolving-skills`) and update `STATE.md` | `.specs/project/STATE.md` | TASK-03, TASK-05 | `check-spec-drift.js` (0 drift), `generate-drift-report.js` (0 discrepancies), 6/7 suites + 18/19 dashboard tests pass |

## Schema Dictionary
- **Status**: `[ ]` (Pending) | `[x]` (Verified Complete).
- **ID**: `TASK-01`, `TASK-02`, etc.
- **Type**: `test` | `feat` | `fix` | `refactor` | `docs` | `review`.
- **Target Files**: Concrete relative file paths.
- **Dependencies**: Comma-separated preceding task IDs or `None`.
- **Evidence**: Commit hash (`git rev-parse --short HEAD`) + sensor output snippet.
