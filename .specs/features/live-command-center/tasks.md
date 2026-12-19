# Task List: Live Activity Feed & AI Command Center — MetaGPT SOP Schema Contract

## Sequence Guidelines (MetaGPT SOP)
- **Strict Sequential Order**: Tasks must be executed top-to-bottom without reordering or cherry-picking.
- **Atomic File Boundaries**: Each task must modify at most 1–3 specific target files.
- **Decoupled Test Setup**: Test harness (`Type: test`) MUST precede implementation tasks (`Type: feat`).
- **Sensor Evidence Gate**: Mark complete `[x]` ONLY after passing build, lint, and test sensors with recorded evidence.

## Implementation Tasks

| Status | ID | Type | Description | Target Files | Dependencies | Evidence |
|---|---|---|---|---|---|---|
| [x] | TASK-01 | test | Create unit & integration tests covering activity log rotation, hook logging, `/api/activity` GET/POST validation, corrupt-line resilience, and `/api/sensors/status` | `tests/live-command-center.test.js` | None | Red baseline confirmed (0/5 pass before impl) |
| [x] | TASK-02 | feat | Add non-blocking bounded `appendActivityLog` helper and emit activity entries from `handleSessionStart`, `handlePreToolUse`, and `handleStop` in `sdd-hook.js` | `.agents/scripts/sdd-hook.js` | TASK-01 | `antigravity-harness-v2` 10/10 + `live-command-center` AC-1/AC-2/AC-8 pass |
| [x] | TASK-03 | feat | Add `GET /api/activity`, `POST /api/activity`, `GET /api/sensors/status`, and SSE watching for `activity_log.jsonl` in `serve-dashboard.js` | `.agents/scripts/serve-dashboard.js` | TASK-02 | `live-command-center.test.js` 5/5 pass |
| [x] | TASK-04 | feat | Create `ActivityCenterView.vue` with live filterable timeline, sensor status bar, quick SDD buttons, and free-form terminal command/prompt composer using `DESIGN.md` tokens | `packages/dashboard/src/components/ActivityCenterView.vue` | TASK-03 | Created component with DESIGN.md semantic tokens |
| [x] | TASK-05 | feat | Wire `Live` navigation tab in `Navbar.vue`, expose `sendCommand` in `TerminalDrawer.vue`, and connect `ActivityCenterView` + SSE `activity` updates in `App.vue` | `packages/dashboard/src/components/Navbar.vue`, `packages/dashboard/src/components/TerminalDrawer.vue`, `packages/dashboard/src/App.vue` | TASK-04 | Wired tab, SSE activity refresh, and terminal command dispatch |
| [x] | TASK-06 | review | Rebuild dashboard dist, run unit/integration tests, run `verify-sdd-integrity.js`, and check spec drift | `tests/live-command-center.test.js`, `.agents/scripts/sdd-hook.js`, `.agents/scripts/serve-dashboard.js` | TASK-05 | `npm run build:dashboard` built in 3.68s; `serve-dashboard` + `live-command-center` 24/24 pass; integrity OK; 0 drift |
| [x] | TASK-07 | feat | Add Antigravity ConversationService bridge endpoints (`/api/antigravity/status`, `/api/antigravity/conversations`), target selector (`AI CLI`, `Shell`, `New Antigravity Chat`), 1-click CLI launchers, and PowerShell prose guard | `.agents/scripts/serve-dashboard.js`, `packages/dashboard/src/components/ActivityCenterView.vue`, `tests/live-command-center.test.js` | TASK-06 | `npm run build:dashboard` OK (4.24s); 25/25 tests pass; 0 drift |
| [x] | TASK-08 | feat | Parse real `BR-*` and `AC-*` entries from `spec.md` in `run-sdd-review.js` Verification Report matrix | `.agents/scripts/run-sdd-review.js`, `tests/live-command-center.test.js` | TASK-07 | `run-sdd-review.js live-command-center` APPROVED (5 real BRs, 8 real ACs, all sensors PASS) |

## Schema Dictionary
- **Status**: `[ ]` (Pending) | `[x]` (Verified Complete).
- **ID**: `TASK-01`, `TASK-02`, etc.
- **Type**: `test` | `feat` | `fix` | `refactor` | `docs` | `review`.
- **Target Files**: Concrete relative file paths.
- **Dependencies**: Comma-separated preceding task IDs or `None`.
- **Evidence**: Commit hash (`git rev-parse --short HEAD`) + sensor output snippet.
