# Specification: Self-Evolving Skills & Governed Retrospection

## 1. User Stories
- **US-1**: As an AI-SDD framework maintainer, I want a dedicated `sdd-evolve` skill and `AGENTS.md` directive so that the agent can systematically improve existing skills or propose new skills from recurring workflow gaps without bypassing SDD governance.
- **US-2**: As an AI-SDD user, I want the `Stop` hook and `run-sdd-review.js` to detect recurring friction or correction signals in `memory_graph.jsonl` and suggest running `sdd-evolve` without blocking my workflow.
- **US-3**: As an AI-SDD maintainer, I want `verify-sdd-integrity.js` to validate all `.agents/skills/*/SKILL.md` files deterministically so auto-generated or edited skills always conform to canonical frontmatter and directory conventions.

## 2. Business Rules & Invariants
- **BR-1 (Approval-Gated Skill Mutation)**: `sdd-evolve` MUST present proposed `SKILL.md` diffs or new skill drafts to the user and obtain explicit approval before modifying or creating files under `.agents/skills/`.
- **BR-2 (Tier 1 Rule Immutability)**: `sdd-evolve` MUST NEVER modify `AGENTS.md` or `.agents/rules/*.md` autonomously; any governance rule change requires explicit user authorization and an ADR.
- **BR-3 (Skill Frontmatter & Naming Invariant)**: Every directory `<skill-name>` in `.agents/skills/` MUST contain a `SKILL.md` with YAML frontmatter (`--- ... ---`) containing non-empty `name` (matching `<skill-name>`) and `description` fields.
- **BR-4 (Non-Blocking Evolution Signal)**: `detectEvolutionSignals` in `sdd-hook.js` (`Stop` hook) MUST remain advisory (`decision: 'allow'` when no Spec Drift exists) and MUST only surface a recommendation when >= 2 active `friction:` or `correction:` observations exist in `memory_graph.jsonl`.
- **BR-5 (Zero-Dependency Determinism)**: All sensor and hook extensions in `.agents/scripts/` MUST use only built-in Node.js modules (`fs`, `path`).

## 3. Acceptance Criteria (BDD)

### Happy Path (Success Scenarios)
- **AC-1: Canonical `sdd-evolve` Skill & `AGENTS.md` Routing**
  - **Given** the repository contains `.agents/skills/sdd-evolve/SKILL.md` and `AGENTS.md`
  - **When** an agent or user inspects `AGENTS.md` and `sdd-evolve/SKILL.md`
  - **Then** `AGENTS.md` defines Rule 5 (Continuous Evolution) and routes evolution intents to `sdd-evolve`, and `sdd-evolve/SKILL.md` defines the 3-tier autonomy model, approval gate (BR-1), and integration with `write-a-skill`.

- **AC-2: Deterministic Skill Integrity Sensor Passes Valid Skills**
  - **Given** `.agents/skills/` contains skill subdirectories each with a valid `SKILL.md` having YAML frontmatter `name` matching the directory name and non-empty `description`
  - **When** `checkSkills(skillsDir)` in `verify-sdd-integrity.js` is executed
  - **Then** it returns `{ ok: true, count: <number_of_skills>, errors: [] }` and exits with code 0 during `npm run verify-sdd`.

- **AC-3: Friction Signal Detection in `sdd-hook.js` & `run-sdd-review.js`**
  - **Given** `.agents/memory/memory_graph.jsonl` contains 2 or more active entity observations prefixed with `friction:` or `correction:`
  - **When** `detectEvolutionSignals(rootDir)` is called (directly or via `handleStop` when no spec drift is present, or via `run-sdd-review.js`)
  - **Then** `detectEvolutionSignals` returns `{ shouldEvolve: true, signalCount: >= 2, signals: [...] }` and `handleStop` returns `decision: 'allow'` with an advisory `evolutionHint` message recommending `sdd-evolve`.

### Input & Validation Scenarios
- **AC-4: Skill Integrity Sensor Rejects Invalid or Mismatched `SKILL.md`**
  - **Given** a skill directory `.agents/skills/broken-skill/` is missing `SKILL.md`, lacks YAML frontmatter, has an empty `description`, or has `name: other-name` mismatched with `broken-skill`
  - **When** `checkSkills(skillsDir)` is executed
  - **Then** it returns `{ ok: false, errors: [...] }` containing a descriptive error naming `broken-skill` and the specific violation.

- **AC-5: Below-Threshold Signals Do Not Trigger Evolution Hint**
  - **Given** `.agents/memory/memory_graph.jsonl` contains 0 or 1 active `friction:` / `correction:` observation (or only `status: "superseded"` entities)
  - **When** `detectEvolutionSignals(rootDir)` is executed
  - **Then** it returns `{ shouldEvolve: false, signalCount: <0|1>, signals: [...] }` and `handleStop` emits no `evolutionHint`.

### Edge Cases & Exceptions (Resilience)
- **AC-6: Missing or Malformed `memory_graph.jsonl` Handling**
  - **Given** `.agents/memory/memory_graph.jsonl` does not exist or contains malformed JSON lines
  - **When** `detectEvolutionSignals(rootDir)` or `handleStop` executes
  - **Then** it skips malformed lines without throwing an uncaught exception and returns `{ shouldEvolve: false, signalCount: 0, signals: [] }`.

- **AC-7: Spec Drift Precedence Over Evolution Hint in `handleStop`**
  - **Given** both uncommitted Spec Drift exists in the working tree AND `memory_graph.jsonl` has >= 2 `friction:` observations
  - **When** `handleStop` executes on `NO_TOOL_CALL` with `executionNum: 1`
  - **Then** Spec Drift takes strict precedence, returning `{ decision: 'continue', reason: '...Spec Drift...' }` without suppressing the drift guardrail.

## 4. Test Data & Boundary Matrix
| Parameter / Field | Valid Inputs (Happy) | Invalid / Boundary Inputs (Edge) |
|---|---|---|
| `SKILL.md` frontmatter `name` | `"sdd-evolve"` (matches folder `sdd-evolve`) | `""`, missing `name`, `"wrong-name"` (mismatch) |
| `SKILL.md` frontmatter `description` | Non-empty string `"Governed retrospection..."` | `""`, missing `description`, whitespace-only |
| `memory_graph.jsonl` observation prefixes | `"friction: ..."`, `"correction: ..."` | `"decision: ..."`, `""`, malformed JSON line, missing file |
| Active friction signal count | `2`, `3`, `5` (triggers `shouldEvolve: true`) | `0`, `1`, `2` on `status: "superseded"` entity (`shouldEvolve: false`) |

## 5. Verification Sensors
| Sensor | Command / Target | Success Threshold |
|---|---|---|
| SDD Integrity | `node .agents/scripts/verify-sdd-integrity.js` | Exit 0, 0 violations |
| Unit & Integration Tests | `npm test` | 100% pass across all suites including `tests/self-evolving-skills.test.js` |
| Spec Drift | `node .agents/scripts/check-spec-drift.js` | 0 drifting files |
| Semantic Drift | `node .agents/scripts/generate-drift-report.js self-evolving-skills` | 0 discrepancies |
