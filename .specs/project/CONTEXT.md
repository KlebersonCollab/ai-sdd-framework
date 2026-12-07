# Project Context & Domain Glossary

## Domain Terms
- **SDD (Spec Driven Development)**: Software development lifecycle where executable and audited specifications precede code implementation.
- **Feature Cascade**: The top-down hierarchy: Feature (Epic/Capability) -> Plan / User Stories (Intent) -> Spec / Acceptance Criteria (BDD) -> Tasks (Atomic execution).
- **Spec Drift**: Divergence between actual repository code modifications and declared feature tasks.
- **Sensor Gate**: Automated command-line checks (linter, unit tests, build, drift detection) that must pass before task completion or commit approval.
- **Memory Graph**: JSONL-based persistent associative memory tracking entities, relations, and observations across sessions.
- **Canonical Governance**: Unified standards defined via `AGENTS.md`, `DESIGN.md`, and `.agents/`, serving as the framework's single source of truth across all tools.
- **Feature Dashboard**: An interactive visual presentation tool parsing .specs/features/ to display feature progress, user stories, acceptance criteria, and task tables.
- **AI Agent Cockpit**: Modular web workspace (Vue 3 SPA) combining living specs, real-time Kanban task tracking, memory graph visualization, and an embedded terminal for sensor and agent execution.
- **Reactive Kanban Board**: Column-based task view dynamically driven by `tasks.md` status, updating automatically via SSE/WebSocket without destructive UI-induced drift.
- **Embedded PTY Terminal**: In-browser interactive terminal powered by `xterm.js` streaming to a local shell over WebSockets with 1-click trigger actions for SDD sensors.
- **Antigravity Lifecycle Hooks**: Native event handlers (`SessionStart`, `PreToolUse`, `Stop`) configured in `.agents/hooks.json` and executed by the Google Antigravity runtime via JSON stdin/stdout contracts.
- **Active Task Scope Filtering**: Spec drift validation rule where only uncompleted (`[ ]` or `[-]`) task rows in `tasks.md` authorize code modifications, preventing completed historical features from masking orphaned file edits.
- **Knowledge Base Distillation**: Curated architectural patterns (`.specs/knowledge/patterns/`) and forbidden designs (`.specs/knowledge/anti-patterns/`) indexed and enforced across sessions.
- **Governed Skill Evolution**: 3-tier retrospection loop (`sdd-evolve`) turning recurring `friction:`/`correction:` signals in `memory_graph.jsonl` into autonomous knowledge entries (Tier 1) and approval-gated `SKILL.md` updates or new skills (Tier 2), while keeping Tier 1 rules immutable.


