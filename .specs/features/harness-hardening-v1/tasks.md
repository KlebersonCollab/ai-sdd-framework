# Tasks: Harness Hardening & CI Gate v1

| Status | ID | Type | Description | Target Files | Dependencies | Evidence |
|---|---|---|---|---|---|---|
| [x] | TASK-01 | test | Add unit tests for AC-1 through AC-6 in `tests/harness-hardening-v1.test.js` | `tests/harness-hardening-v1.test.js` | None | Red baseline verified: 5 fail, 1 pass |
| [x] | TASK-02 | feat | Render `tasksSop` in `formatSpecReviewReport` and include in `statusBadge` | `.agents/scripts/run-spec-review.js` | TASK-01 | Updated formatSpecReviewReport |
| [x] | TASK-03 | feat | Expand `PROHIBITED_COMMANDS` in `sdd-hook.js` for remaining Tier 1 rules | `.agents/scripts/sdd-hook.js` | TASK-01 | Expanded PROHIBITED_COMMANDS |
| [x] | TASK-04 | feat | Narrow `.agents/` exemption in `check-spec-drift.js` to audit `.agents/scripts/` | `.agents/scripts/check-spec-drift.js` | TASK-01 | Narrowed EXEMPT_PATTERNS to .agents/(?!scripts/) |
| [x] | TASK-05 | chore | Register `live-command-center` and `harness-hardening-v1` tests in `package.json` and add `.github/workflows/ci.yml` | `package.json`, `.github/workflows/ci.yml` | TASK-02, TASK-03, TASK-04 | Updated scripts.test and created ci.yml |
| [x] | TASK-06 | docs | Update `.specs/project/STATE.md` to reflect `live-command-center` and `harness-hardening-v1` | `.specs/project/STATE.md` | TASK-05 | Updated STATE.md |
