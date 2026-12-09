# Specification: Remove Legacy Harness Shims

## 1. User Stories
- **US-1**: As a framework maintainer, I want to remove `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, and `.clinerules`, so that `AGENTS.md` serves as the single root governance file without redundant shims.

## 2. Business Rules & Invariants
- **BR-1**: `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, and `.clinerules` must not exist in the repository root and must not be synced by `setup.ps1` or `setup.sh`.
- **BR-2**: `AGENTS.md`, `DESIGN.md`, and `.github/copilot-instructions.md` must remain intact and continue to be synced by `setup.ps1` and `setup.sh`.

## 3. Acceptance Criteria (BDD)

### Happy Path (Success Scenarios)
- **AC-1: Legacy root shim files removed**
  - **Given** the repository root contains `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, and `.clinerules`
  - **When** the legacy shims are removed
  - **Then** none of those 4 files exist in the repository root, while `AGENTS.md` and `DESIGN.md` remain present

### Input & Validation Scenarios
- **AC-2: Installers sync only canonical root governance files**
  - **Given** `setup.ps1` and `setup.sh` define root files to copy into target projects
  - **When** inspecting `$canonicalRootFiles` in `setup.ps1` and `ROOT_FILES` in `setup.sh`
  - **Then** they list only `AGENTS.md` and `DESIGN.md` (no `CLAUDE.md`, `.cursorrules`, `.windsurfrules`, or `.clinerules`)

### Edge Cases & Exceptions (Resilience)
- **AC-3: Tests and documentation remain green without legacy shims**
  - **Given** `tests/antigravity-harness-v2.test.js` and `README.md` previously referenced the 4 shims
  - **When** running `node .agents/scripts/verify-sdd-integrity.js`, `tests/antigravity-harness-v2.test.js`, and `tests/installer.test.js`
  - **Then** all checks pass with 0 failures and 0 spec drift

## 4. Test Data & Boundary Matrix
| Parameter / Field | Valid Inputs (Happy) | Invalid / Boundary Inputs (Edge) |
|---|---|---|
| Root governance files | `["AGENTS.md", "DESIGN.md"]` | `["CLAUDE.md", ".cursorrules", ".windsurfrules", ".clinerules"]` |

## 5. Verification Sensors
| Sensor | Command / Target | Success Threshold |
|---|---|---|
| Integrity | `node .agents/scripts/verify-sdd-integrity.js` | Exit 0, 0 violations |
| Tests | `node tests/antigravity-harness-v2.test.js && node tests/installer.test.js` | 100% pass |
| Spec Drift | `node .agents/scripts/check-spec-drift.js --working-tree` | 0 drifting files |
