# Plan: Remove Legacy Harness Shims

## 1. Problem Statement & Motivation
`AGENTS.md` is now natively supported across major AI coding harnesses (including Anthropic Claude Code, Cursor, Windsurf, Cline, and Google Antigravity). Maintaining redundant root shim files (`CLAUDE.md`, `.cursorrules`, `.windsurfrules`, `.clinerules`) adds noise and maintenance overhead.

## 2. Scope & Boundaries
- **In Scope**:
  - Delete `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, `.clinerules` from repository root
  - Remove those 4 filenames from root sync lists in `setup.ps1` and `setup.sh`
  - Update `tests/antigravity-harness-v2.test.js` to verify `AGENTS.md` instead of the removed shims
  - Update `README.md` and `docs/index.html` to remove references to the deleted shims
- **Out of Scope**:
  - Removing `.github/copilot-instructions.md` or `DESIGN.md`
  - Modifying `.agents/hooks.json` or `AGENTS.md` governance rules

## 3. High-Level Approach
Consolidate root harness governance on `AGENTS.md` + `DESIGN.md` (and `.github/copilot-instructions.md` for GitHub Copilot), removing the 4 legacy root shim files and updating installers, tests, and documentation accordingly.

## 4. Dependencies & Prerequisites
- `antigravity-harness-v2` (ADR 0009)

## 5. Architectural Decision Records (ADRs)
- Supersedes the legacy multi-shim distribution noted in [ADR 0007](../../project/ADRs/0007-github-one-liner-installer-architecture.md) and [ADR 0009](../../project/ADRs/0009-antigravity-harness-hooks-and-sensors-v2.md) by consolidating on `AGENTS.md`.
