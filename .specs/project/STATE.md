# Project State & Context

## 🏁 Session Status
- **Current Task**: Completed implementation and verification of feature `harness-hardening-v1` (`TASK-01` through `TASK-06`), following `live-command-center` (`f5eaf3d`).
- **Progress**: Phase 6 (Verified) — 6/6 tasks completed. Included `live-command-center.test.js` and `harness-hardening-v1.test.js` in `npm test`, surfaced `tasksSop` violations in `run-spec-review.js`, expanded Tier 1 `PROHIBITED_COMMANDS` in `sdd-hook.js`, narrowed `.agents/` exemption in `check-spec-drift.js` to audit `.agents/scripts/`, and added `.github/workflows/ci.yml`.
- **Verification Sensors**:
  1. SDD Integrity Sensor: `node .agents/scripts/verify-sdd-integrity.js` — 100% pass (13 skills validated, 0 violations).
  2. Unit & Integration Tests: `npm test` — 100% pass including `serve-dashboard.test.js` (19/19), `live-command-center.test.js` (7/7), and `harness-hardening-v1.test.js` (6/6).
  3. Spec Drift Sensor (File-level): `node .agents/scripts/check-spec-drift.js --working-tree` — 0 drifted files (now auditing `.agents/scripts/`).

## 💡 Decisions Log
- **2026-12-18 - Harness Hardening & CI Gate v1 (`harness-hardening-v1`)**: Fixed `formatSpecReviewReport` to reflect `tasksSop.valid` and list SOP violations, registered `live-command-center.test.js` and `harness-hardening-v1.test.js` in `npm test`, expanded `PROHIBITED_COMMANDS` in `sdd-hook.js` for remaining Tier 1 git/deletion prohibitions, narrowed `.agents/` exemption in `check-spec-drift.js` to `/^\.agents\/(?!scripts\/)/`, and added `.github/workflows/ci.yml`.
- **2026-12-18 - Live Activity Feed & AI Command Center (`live-command-center`, `f5eaf3d`)**: Implemented activity logging with 500-line rotation in `sdd-hook.js`, `/api/activity` and `/api/sensors/status` endpoints in `serve-dashboard.js`, `parseSpecMatrix` in `run-sdd-review.js`, and `ActivityCenterView.vue`.
- **2026-12-06 - Governed Self-Evolving Skills & Friction Signal Detection (ADR 0010)**: Implemented `sdd-evolve` skill with 3-tier autonomy model (autonomous memory/knowledge, user-approved `SKILL.md` edits/creations, immutable Tier 1 rules), `checkSkills` frontmatter/directory validator in `verify-sdd-integrity.js`, and `detectEvolutionSignals` advisory hook in `sdd-hook.js` & `run-sdd-review.js`. Accepted ADR 0010.
- **2026-11-15 - PowerShell One-Liner (`irm | iex`) BOM-Free & Pipeline Resilience (`AC-8`)**: Stripped 3-byte UTF-8 BOM (`0xEF 0xBB 0xBF`) from `setup.ps1`, replaced top-level `[CmdletBinding()] param(...)` with `iex`-safe `$env:AI_SDD_REPO` / `$env:AI_SDD_BRANCH` fallbacks, and switched `memory_graph.jsonl` initialization to `System.Text.UTF8Encoding($false)` to prevent Windows PowerShell 5.1 from injecting BOM bytes or failing AST parsing during `irm ... | iex`.
- **2026-11-14 - Antigravity Harness Lifecycle Hooks, Active Drift Scope & Sensors v2 (ADR 0009)**: Adopted native `.agents/hooks.json` + `.agents/scripts/sdd-hook.js` (`SessionStart` context injection, `PreToolUse` Tier 1 command blocking, and `Stop` single-turn drift guardrail), `activeOnly` task filtering in `check-spec-drift.js`, bilingual PT/EN + SOP task audit in `run-spec-review.js`, `detectArchitecturalDivergence` in `generate-drift-report.js`, and initial Knowledge Base seeding. Accepted ADR 0009.
- **2026-11-03 - Canonical EGM Lifecycle, Agent Skills Convention & Semantic Drift Engine (ADR 0008)**: Formalized the 5-phase Elephant-Goldfish Model (EGM) in `AGENTS.md`. Packaged Goldfish adversarial spec review as a canonical Agent Skill (`.agents/skills/sdd-spec-review/SKILL.md`) following Anthropic's open standard. Implemented native zero-dependency Semantic Drift Engine (`generate-drift-report.js`) classifying discrepancies into 4 categories (Missing Features, Incomplete Models, Logic Shortcuts, Architectural Divergences) and integrated as Stage 6 in `run-sdd-review.js`. Accepted ADR 0008.
- **2026-11-02 - GitHub One-Liner Installer & Update-Safe Distribution (ADR 0007)**: Implemented dual-platform zero-dependency one-liner installers (`setup.ps1` and `setup.sh`) pulling directly from GitHub archive. Enforced update-safety invariance protecting `.specs/` and `memory_graph.jsonl`, automatic greenfield/brownfield bootstrapping, and pre-commit hook registration. Accepted ADR 0007.
- **2026-10-18 - Core Sensors Robustness & Productivity Automation Tooling (ADR 0006)**: Introduced dual-mode verification (`--bootstrap` vs canonical), DFS topological task dependency cycle sensor, working-tree aware spec drift detection, worktree-resilient pre-commit hooks, and native CLI automation tools (`auto-discover.js`, `create-feature.js`, `run-sdd-review.js`). Accepted ADR 0006.
- **2026-09-27 - Unified Spec Execution Cascade & Kanban Retirement (ADR 0005)**: Retired legacy 3-column Kanban board in favor of AI-native execution cascade inside `SpecsCascade.vue` featuring real-time topological dependency resolution, Next Actionable task pulse highlight, inline `Delegar`/`Rejeitar` actions, and clickable dependency badges. Superseded ADR 0003.
- **2026-09-27 - Universal Living HTML Docs Architecture (ADR 0004)**: Formalized dual-projection living documentation strategy combining native Node.js endpoints (`/api/project`, `/api/codebase`, `/api/rules`, `/api/knowledge`), in-browser Mermaid diagram rendering in Vue 3 Cockpit, and a standalone zero-dependency static HTML exporter (`export-docs.js`).
- **2026-09-27 - SSE Reactivity Normalization**: Standardized SSE payloads to transmit `{ type: 'reload', event: 'reload', timestamp }` and updated `App.vue` to handle both, eliminating the manual refresh requirement. Wired `fetchMemory` in `MemoryGraphView` and `fetchDocs` in `LivingDocsView` to live sync events.
- **2026-09-27 - ADR Lifecycle & Canonical Integrity**: Enforced explicit ADR lifecycle (`Proposed` -> `Accepted` -> `Superseded`). Marked ADR 0001 as superseded by ADR 0003. Created `ROADMAP.md` to satisfy AGENTS.md requirements.
- **2026-09-11 - Interactive Human-AI Cockpit (ADR 0003)**: Decoupled Vue 3 + Vite SPA in `packages/dashboard` emitting pre-compiled production assets to `.agents/dashboard/dist/` served statically by native Node.js (`serve-dashboard.js`).
- **2026-09-03 - Memory Graph Visualization (ADR 0002)**: Selected Vis-Network via CDN integrated into unified Specs Dashboard with top navigation tabs, native `GET /api/memory`, and Neo4j-style side inspector drawer.
- **2026-09-03 - Live Sync & Auto-Reload**: Implemented native Server-Sent Events (`/api/events`) with debounced (300ms) recursive `fs.watch` on `.specs/`.

## 🚧 Active Blockers
- None currently blocking.

## ❄️ Deferred Ideas / Icebox
- PDF generator export alongside HTML export.
- Auto-sync to GitHub Pages via GitHub Actions workflow.

## ⚠️ Known Technical Debts
- **Knowledge Base Content**: Populate initial patterns (e.g. Zero Host Pollution, Dual-Projection Living Docs) in `.specs/knowledge/patterns/`.
