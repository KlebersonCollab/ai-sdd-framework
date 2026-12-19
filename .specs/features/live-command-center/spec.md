# Specification: Live Activity Feed & AI Command Center

## 1. User Stories
- **US-1**: As a developer using AI-SDD, I want a real-time visual timeline in the Cockpit showing lifecycle hook events, executed/blocked commands, and dispatches, so that I can monitor what my active AI agent is doing without digging through logs.
- **US-2**: As a developer, I want to see live sensor status (SDD Integrity, Spec Drift) and trigger quick SDD commands (`check-drift`, `verify-sdd`, `spec-review`, `review`, `npm test`) from the Cockpit, so that I can verify quality in one click.
- **US-3**: As a developer, I want a free-form command/prompt input box in the Cockpit that sends text straight to the embedded terminal session (`TerminalDrawer`), so that I can interact with Antigravity CLI, Claude Code, Codex, or PowerShell/bash from the same visual workspace.

## 2. Business Rules & Invariants
- **BR-1 (Hook stdout purity & non-blocking logging)**: `sdd-hook.js` MUST continue printing only valid single-line JSON to `stdout` for Antigravity hooks. Any error writing `.agents/memory/activity_log.jsonl` MUST be swallowed gracefully and MUST NOT alter hook `decision` or exit code.
- **BR-2 (Bounded log size)**: Activity log storage MUST stay bounded (max 500 JSONL lines; older lines pruned on append) so disk usage never grows unbounded.
- **BR-3 (Zero-dependency backend)**: New endpoints in `serve-dashboard.js` MUST use only Node.js built-in modules (`fs`, `path`, `http`, `child_process`).
- **BR-4 (Design System adherence)**: `ActivityCenterView.vue` MUST use semantic `DESIGN.md` Tailwind tokens (`bg-canvas`, `bg-surface-1..3`, `border-hairline`, `text-ink`, `text-ink-muted`, `text-primary`, `text-semantic-success`) and avoid uncalibrated arbitrary colors.
- **BR-5 (Safe command dispatch)**: `POST /api/activity` MUST validate that `summary` is a non-empty string (<= 500 chars) and `event` is an allowed category (`session`, `command`, `blocked`, `stop`, `sensor`, `prompt`, `info`). It MUST NOT execute arbitrary shell commands directly on the server via HTTP; execution goes exclusively through the existing user-interactive WebSocket `/api/terminal`.

## 3. Acceptance Criteria (BDD)

### Happy Path (Success Scenarios)
- **AC-1: Hook events are recorded to the activity log**
  - **Given** `sdd-hook.js` handles `session-start`, `pre-tool-use`, or `stop`
  - **When** the hook finishes computing its response
  - **Then** a valid JSONL entry containing `timestamp`, `event`, `decision`, and `summary` is appended to `.agents/memory/activity_log.jsonl` while `stdout` remains pure hook JSON.

- **AC-2: Blocked command is logged with reason**
  - **Given** `handlePreToolUse` receives a prohibited command (e.g., `git push --force`)
  - **When** the hook evaluates the command
  - **Then** the hook returns `{ decision: 'deny', ... }` and records an activity entry with `event: 'blocked'` and the blocked command summary.

- **AC-3: Cockpit API serves and appends activity events**
  - **Given** `serve-dashboard.js` is running
  - **When** a client calls `GET /api/activity?limit=50`
  - **Then** HTTP `200` returns `{ events: [...], count: N }` ordered newest-first, capped at `limit`.
  - **When** a client calls `POST /api/activity` with `{ event: 'prompt', summary: 'Run check-drift' }`
  - **Then** HTTP `201` appends the entry to the log, broadcasts an SSE `activity` event, and returns `{ ok: true, entry }`.

- **AC-4: Cockpit API returns live sensor status**
  - **Given** `serve-dashboard.js` is running
  - **When** a client calls `GET /api/sensors/status`
  - **Then** HTTP `200` returns structured status for `integrity` (`ok`, `summary`) and `drift` (`ok`, `driftingFiles`, `summary`) plus `timestamp`.

- **AC-5: Command Center sends commands and prompts to active terminal**
  - **Given** the user is on the `Live` view in `ActivityCenterView.vue`
  - **When** the user clicks a quick SDD button (e.g., `Drift Check`) or submits text in the prompt/command composer
  - **Then** the dashboard opens `TerminalDrawer` (if closed), sends the command/text to the active `/api/terminal` WebSocket session, and logs a `prompt` or `command` entry via `POST /api/activity`.

### Input & Validation Scenarios
- **AC-6: Invalid `POST /api/activity` payload is rejected**
  - **Given** a client sends invalid JSON, an empty `summary`, or an unknown `event` type to `POST /api/activity`
  - **When** the server validates the payload
  - **Then** HTTP `400` is returned with `{ error: "..." }` and nothing is written to `activity_log.jsonl`.

### Edge Cases & Exceptions (Resilience)
- **AC-7: Missing or corrupt activity log file**
  - **Given** `.agents/memory/activity_log.jsonl` does not exist or contains malformed JSON lines
  - **When** `GET /api/activity` is called
  - **Then** HTTP `200` skips malformed lines (or returns `events: []` if missing) without crashing.

- **AC-8: Log rotation under high volume**
  - **Given** `activity_log.jsonl` already has >= 500 entries
  - **When** a new event is appended
  - **Then** only the most recent 500 entries are retained.

## 4. Test Data & Boundary Matrix
| Parameter / Field | Valid Inputs (Happy) | Invalid / Boundary Inputs (Edge) |
|---|---|---|
| `event` | `["session", "command", "blocked", "stop", "sensor", "prompt", "info"]` | `["", null, "unknown_type", 123]` |
| `summary` | `["SessionStart rehydrated", "git status"]` | `["", "   ", null, "> 500 chars"]` |
| `limit` query param | `[1, 50, 100]` | `[0, -5, "abc", 9999]` (clamped to 1..500 or default 100) |
| Log file state | Existing valid JSONL | Missing file, empty file, mixed invalid JSON lines, > 500 lines |

## 5. Verification Sensors
| Sensor | Command / Target | Success Threshold |
|---|---|---|
| Tests | `node --test tests/live-command-center.test.js` | 100% pass |
| SDD Integrity | `node .agents/scripts/verify-sdd-integrity.js` | 0 violations |
| Spec Drift | `node .agents/scripts/check-spec-drift.js --working-tree` | 0 drifting files |
| Dashboard Build | `npm run build --prefix packages/dashboard` | Exit code 0, `.agents/dashboard/dist/` generated |
