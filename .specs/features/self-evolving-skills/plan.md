# Plan: Self-Evolving Skills & Governed Retrospection

## 1. Problem Statement & Motivation
Currently, `ai-sdd-framework` supports cross-session memory (`memory_graph.jsonl`) and manual knowledge distillation (`.specs/knowledge/`), as well as skill authoring guidelines (`write-a-skill`). However, the framework lacks an explicit, governed feedback loop to turn recurring execution friction, repeated user corrections, or newly discovered multi-step workflows into concrete improvements to existing skills (`.agents/skills/*/SKILL.md`), new skills, or curated knowledge base entries.

Unconstrained self-modification poses a governance risk in SDD: an agent could silently weaken rules or alter `AGENTS.md` / `.agents/rules/` to bypass constraints, or introduce orphaned edits violating `check-spec-drift.js`. Therefore, self-evolution must be **governed, signal-driven, sensor-validated, and approval-gated**.

## 2. Scope & Boundaries
- **In Scope**:
  - New canonical skill `.agents/skills/sdd-evolve/SKILL.md` defining the governed retrospection and skill evolution workflow (3-tier autonomy model: autonomous memory/knowledge logging, user-approved skill diff/creation, immutable Tier 1 rules).
  - Directive & routing entry in `AGENTS.md` (Rule 5: Continuous Evolution & Skill Self-Improvement) + routing matrix row.
  - Deterministic skill integrity validation (`checkSkills`) in `.agents/scripts/verify-sdd-integrity.js` validating YAML frontmatter (`name`, `description`), directory name alignment, and absence of Tier 1 contradiction markers.
  - Lightweight friction/evolution signal detector (`detectEvolutionSignals`) in `.agents/scripts/sdd-hook.js` (`Stop` hook) and surfaced in `.agents/scripts/run-sdd-review.js` when recurring friction/corrections are detected in `memory_graph.jsonl`.
  - Automated unit & integration tests in `tests/self-evolving-skills.test.js` wired into `package.json` `npm test`.
  - ADR `0010-governed-self-evolving-skills.md` recording the architectural decision and trade-offs.
- **Out of Scope**:
  - Automatic silent rewriting of `AGENTS.md`, `.agents/rules/TIER1_PROHIBITIONS.md`, or `.agents/skills/*/SKILL.md` without user confirmation.
  - Introducing `SOUL.md` or persona-based prompt files.
  - External LLM API calls from CLI scripts (all scripts remain zero-dependency deterministic Node.js).

## 3. High-Level Approach
1. **Skill-Level Protocol (`sdd-evolve`)**: Provide a structured retrospection protocol that inspects recent `memory_graph.jsonl` observations, review reports, and session friction, then classifies outputs into Tier 1 (auto-record in memory/knowledge), Tier 2 (propose concrete `SKILL.md` diff or new skill via `write-a-skill` for explicit user approval), and Tier 3 (propose ADR/rule change, never auto-applied).
2. **Deterministic Signal Detection (`sdd-hook.js` & `run-sdd-review.js`)**: Scan `memory_graph.jsonl` for active observations tagged with `friction:` or `correction:` prefixes (threshold >= 2) and surface a non-blocking recommendation to run `sdd-evolve`.
3. **Deterministic Skill Sensor (`verify-sdd-integrity.js`)**: Enforce structural integrity across `.agents/skills/*/SKILL.md` so any newly generated or modified skill cannot break frontmatter contracts or omit required metadata.
4. **Governance Integration (`AGENTS.md`)**: Document the Continuous Evolution rule and routing so all harnesses (`Antigravity`, `Claude Code`, `Codex`) follow the exact same governed loop.

## 4. Dependencies & Prerequisites
- Existing `verify-sdd-integrity.js`, `sdd-hook.js` (ADR 0009), `run-sdd-review.js`, and `write-a-skill/SKILL.md`.

## 5. Architectural Decision Records (ADRs)
- [ADR 0010: Governed Self-Evolving Skills & Friction Signal Detection](../../project/ADRs/0010-governed-self-evolving-skills.md)
