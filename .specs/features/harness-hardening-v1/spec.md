# Spec: Harness Hardening & CI Gate v1

## Business Rules
- **BR-1 (Spec Review Report Fidelity)**: `formatSpecReviewReport` in `.agents/scripts/run-spec-review.js` must incorporate `tasksSop.valid` into `statusBadge` and render a dedicated SOP section listing every violation when `tasksSop.issues.length > 0`.
- **BR-2 (Full Test Suite Registration)**: `package.json` `scripts.test` must execute `tests/live-command-center.test.js` and `tests/harness-hardening-v1.test.js` alongside all existing test suites.
- **BR-3 (Tier 1 PreToolUse Command Blocking)**: `handlePreToolUse` in `.agents/scripts/sdd-hook.js` must deny `git stash`, `git rebase`, `git checkout -- .`, `git restore .`, `git cherry-pick`, `git revert`, `rm -rf`, `Remove-Item -Recurse -Force`, and `del` commands in addition to existing prohibited commands.
- **BR-4 (Harness Script Drift Coverage)**: `isExempt` in `.agents/scripts/check-spec-drift.js` must return `false` for files under `.agents/scripts/` while keeping `.agents/memory/`, `.agents/rules/`, `.agents/skills/`, and `.agents/dashboard/` exempt.
- **BR-5 (Automated CI Sensor Gate)**: `.github/workflows/ci.yml` must run on `push` and `pull_request` using Node.js 20 and execute `node .agents/scripts/verify-sdd-integrity.js`, `npm test`, and `node .agents/scripts/check-spec-drift.js`.
- **BR-6 (Operational State Accuracy)**: `.specs/project/STATE.md` must reflect the latest completed feature (`live-command-center`) and remove the resolved `serve-dashboard.test.js` failure note.

## Acceptance Criteria

### Happy Path
- **AC-1: Spec review verdict reflects SOP failures**
  - **Given** `formatSpecReviewReport` receives `ambiguities: []`, complete BDD criteria, and `tasksSop: { valid: false, issues: ['TASK-01 declares 4 target files'], taskCount: 1 }`
  - **When** the markdown report is generated
  - **Then** the report contains `Review Verdict: NEEDS_REFINEMENT` and lists `TASK-01 declares 4 target files` in the SOP section.

- **AC-2: Test suite executes live-command-center and harness-hardening tests**
  - **Given** `package.json` in the repository root
  - **When** `scripts.test` is inspected and `npm test` runs
  - **Then** `scripts.test` includes both `tests/live-command-center.test.js` and `tests/harness-hardening-v1.test.js` and exits with code 0.

- **AC-3: PreToolUse blocks remaining Tier 1 destructive commands**
  - **Given** a `run_command` payload invoking `git stash`, `git rebase main`, `git checkout -- .`, `git restore .`, `git cherry-pick abc123`, `git revert HEAD`, `rm -rf src`, or `Remove-Item -Recurse -Force src`
  - **When** `handlePreToolUse` evaluates the payload
  - **Then** it returns `{ decision: 'deny', reason: ... }` for each command and returns `{ decision: 'allow' }` for `git status` and `npm test`.

- **AC-4: Spec Drift Sensor audits `.agents/scripts/` files**
  - **Given** paths `.agents/scripts/sdd-hook.js` and `.agents/rules/TIER1_PROHIBITIONS.md`
  - **When** `isExempt` is evaluated on both paths
  - **Then** `isExempt('.agents/scripts/sdd-hook.js')` returns `false` and `isExempt('.agents/rules/TIER1_PROHIBITIONS.md')` returns `true`.

- **AC-5: CI workflow validates SDD sensors and tests**
  - **Given** `.github/workflows/ci.yml`
  - **When** its YAML content is parsed
  - **Then** it triggers on `push` and `pull_request` and invokes `npm test`, `verify-sdd-integrity.js`, and `check-spec-drift.js`.

### Edge Cases & Errors
- **AC-6: Spec review passes when `tasksSop` is omitted or valid**
  - **Given** `formatSpecReviewReport` receives zero ambiguities, complete BDD criteria, and either no `tasksSop` property or `tasksSop: { valid: true, issues: [], taskCount: 2 }`
  - **When** the markdown report is generated
  - **Then** the report contains `Review Verdict: PASS`.
