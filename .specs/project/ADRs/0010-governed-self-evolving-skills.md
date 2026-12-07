# ADR 0010: Governed Self-Evolving Skills & Friction Signal Detection

## Status
Accepted

## Context
As `ai-sdd-framework` matures across multi-session development, agents encounter recurring workflow friction, repeated user corrections, and novel multi-step procedures not yet captured in `.agents/skills/`. Without a structured retrospection loop, learnings remain buried in `memory_graph.jsonl` or chat history instead of improving skills.

However, unguarded self-modification in a Spec-Driven Development (SDD) runtime introduces two severe risks:
1. **Guardrail Erosion**: An agent could rewrite `AGENTS.md` or `.agents/rules/` to relax constraints when facing difficult tasks.
2. **Skill Corruption / Spec Drift**: Unvalidated `SKILL.md` edits could break frontmatter discovery across harnesses or introduce undeclared working-tree drift.

## Decision
We adopt a **Governed 3-Tier Self-Evolution Model** centered on a dedicated skill (`sdd-evolve`), deterministic signal detection, and structural skill validation:
1. **Skill `sdd-evolve`**:
   - **Tier 1 (Autonomous)**: Record friction/correction observations in `memory_graph.jsonl` and draft patterns/anti-patterns in `.specs/knowledge/`.
   - **Tier 2 (Approval-Gated)**: Propose diffs to existing `.agents/skills/*/SKILL.md` or scaffold new skills via `write-a-skill`, requiring explicit user approval before writing.
   - **Tier 3 (Immutable without ADR)**: `AGENTS.md` and `.agents/rules/` are never modified autonomously.
2. **Deterministic Signal Detection (`sdd-hook.js` & `run-sdd-review.js`)**:
   - `detectEvolutionSignals` scans active entities in `memory_graph.jsonl` for `friction:` or `correction:` observations and emits a non-blocking advisory hint when `count >= 2` (strictly subordinate to Spec Drift in `Stop` hooks).
3. **Deterministic Skill Integrity Sensor (`verify-sdd-integrity.js`)**:
   - `checkSkills` validates every `.agents/skills/<dir>/SKILL.md` for YAML frontmatter (`name === <dir>` and non-empty `description`).

## Consequences
- **Positive**: Turns recurring friction into durable, cross-harness skill improvements while preserving `TIER1_PROHIBITIONS.md` and `check-spec-drift.js` guarantees.
- **Negative / Trade-off**: Requires explicit user confirmation for Tier 2 skill edits rather than silent background self-rewriting.
- **Alternatives Rejected**: Adding a `SOUL.md` persona file (rejected to avoid duplicating `AGENTS.md` and inflating token overhead) and fully autonomous skill rewriting (rejected due to guardrail erosion risk).
