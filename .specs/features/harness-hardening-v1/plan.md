# Plan: Harness Hardening & CI Gate v1

## Problem
The SDD harness currently has three alignment gaps and two safety-gate gaps:
1. `tests/live-command-center.test.js` exists and passes (7/7) but is omitted from `package.json`'s `npm test` script.
2. `.agents/scripts/run-spec-review.js` computes `tasksSop` and uses it for exit status, but `formatSpecReviewReport` omits it from both `statusBadge` and report body (can exit 1 while reporting `PASS`).
3. `.specs/project/STATE.md` still references `self-evolving-skills` instead of the latest completed feature `live-command-center`.
4. `.agents/scripts/sdd-hook.js` (`PROHIBITED_COMMANDS`) does not block remaining Tier 1 destructive git/deletion commands (`git stash`, `git rebase`, `git checkout -- .`, `git restore .`, `git cherry-pick`, `git revert`, `rm -rf`, `Remove-Item -Recurse -Force`, `del`).
5. `.agents/scripts/check-spec-drift.js` exempts all of `.agents/`, leaving `.agents/scripts/*.js` untracked by the spec drift sensor.
6. The repository has no GitHub Actions workflow under `.github/workflows/` running the SDD sensors and test suite on push/PR.

## In Scope
- Add `tests/live-command-center.test.js` to `package.json` `scripts.test`.
- Render `tasksSop` violations in `formatSpecReviewReport` and include `tasksSop.valid` in `statusBadge` inside `.agents/scripts/run-spec-review.js`.
- Update `.specs/project/STATE.md` to reflect `live-command-center` and `harness-hardening-v1`.
- Expand `PROHIBITED_COMMANDS` in `.agents/scripts/sdd-hook.js` to enforce remaining Tier 1 git and file-deletion prohibitions.
- Narrow `.agents/` exemption in `.agents/scripts/check-spec-drift.js` so `.agents/scripts/` is audited by the Spec Drift Sensor.
- Add `.github/workflows/ci.yml` executing `npm test`, `verify-sdd-integrity.js`, and `check-spec-drift.js`.
- Add unit tests in `tests/harness-hardening-v1.test.js` and register it in `package.json`.

## Out of Scope
- `PreToolUse` interception of `write_file`/`edit_file`.
- Context token budgeting for `SessionStart`.
- Adding a JavaScript linter dependency or external CI actions beyond `actions/checkout`.
- Adding native hooks for harnesses other than Google Antigravity.
