# Plan: Live Activity Feed & AI Command Center

## 1. Problem Statement & Motivation
Today, AI-SDD hooks (`SessionStart`, `PreToolUse`, `Stop`) emit JSON silently to the harness without giving the developer a live visual timeline of what the agent is doing, what commands were run or blocked, or which files changed. Meanwhile, the Cockpit Web (`serve-dashboard.js` + `packages/dashboard`) already provides live specs, memory graph, living docs, and a WebSocket shell (`TerminalDrawer.vue`), but lacks:
1. A real-time **Activity Timeline** streamed from lifecycle hooks (`sdd-hook.js`) and working-tree sensor checks.
2. A unified **Command Center** to run quick SDD actions (`check-drift`, `verify-sdd`, `review`, `spec-review`) and send free-form prompts/commands directly to an active terminal session running an AI CLI (Antigravity CLI, Claude Code, Codex, or shell).
3. Live **Sensor Status Badges** (SDD integrity, spec drift, test suite summary) integrated next to `tasks.md` progress.

## 2. Scope & Boundaries
- **In Scope**:
  - Append-only local event log (`.agents/memory/activity_log.jsonl`, capped/rotated) written safely by `sdd-hook.js` on `SessionStart`, `PreToolUse`, and `Stop`.
  - Backend endpoints in `.agents/scripts/serve-dashboard.js`:
    - `GET /api/activity` — returns recent activity events (default last 100, newest first).
    - `POST /api/activity` — appends a structured event (e.g., manual command dispatch from the UI) and broadcasts via existing SSE `/api/events`.
    - `GET /api/sensors/status` — runs lightweight non-destructive sensor checks (`verify-sdd-integrity.js`, `check-spec-drift.js --working-tree`) and returns structured pass/fail status with timestamps.
    - Existing `/api/events` SSE stream broadcasts `activity` events in real time when `.agents/memory/activity_log.jsonl` changes or when commands are dispatched.
  - New Vue component `packages/dashboard/src/components/ActivityCenterView.vue` (styled with `DESIGN.md` tokens) featuring:
    - Live hook/action timeline with filters (`all`, `session`, `command`, `blocked`, `stop`, `sensor`, `prompt`).
    - Live sensor health bar with one-click refresh.
    - Quick SDD action buttons (`check-drift`, `verify-sdd`, `spec-review`, `review`, `npm test`) that open/send directly to `TerminalDrawer`.
    - Free-form command/prompt composer that sends text directly into the active `/api/terminal` WebSocket session (with Enter/append-newline toggle) and logs the dispatch in the timeline.
  - Navigation tab (`Live`) wired in `Navbar.vue` and `App.vue`.
  - Automated unit & integration tests in `tests/live-command-center.test.js`.
- **Out of Scope**:
  - Injecting ANSI/OSC sequences into external OS terminals outside the Cockpit.
  - Adding native C++ dependencies like `node-pty` (keep zero-dependency Node.js backend compatible with Windows/POSIX).
  - Unrelated dashboard redesigns or refactoring of `SpecsCascade.vue`, `MemoryGraphView.vue`, or `LivingDocsView.vue`.
  - Calling undocumented Antigravity RPCs for mid-turn prompt injection.

## 3. High-Level Approach
1. **Event Capture Layer (`sdd-hook.js`)**: Every lifecycle hook invocation appends a compact single-line JSON record (`timestamp`, `event`, `decision`, `summary`, `details`) to `.agents/memory/activity_log.jsonl` inside a non-throwing `try/catch` (never breaking hook stdout JSON or blocking execution if logging fails). Automatically rotates/trims when exceeding a max line cap (e.g., 500 entries).
2. **Streaming & Sensor Layer (`serve-dashboard.js`)**: Reuses the existing HTTP server, SSE `/api/events` broadcaster, file watcher, and `/api/terminal` WebSocket bridge. Adds `/api/activity` (GET/POST) and `/api/sensors/status` (GET). Watches `.agents/memory/activity_log.jsonl` to push live updates to all connected browsers.
3. **Visual Command Center (`ActivityCenterView.vue` + `App.vue` + `Navbar.vue`)**: Adds a dedicated `Live` view adhering to `DESIGN.md` dark surface/hairline/lavender-accent tokens. Displays live sensor pills, quick SDD command buttons, a free-form command/prompt input box targeting the embedded `TerminalDrawer` session, and a filterable real-time activity timeline.

## 4. Dependencies & Prerequisites
- Existing `serve-dashboard.js` WebSocket `/api/terminal` and SSE `/api/events`.
- Existing `sdd-hook.js` lifecycle hook runner.
- Note: `packages/dashboard` build (`npm run build` inside `packages/dashboard`) produces `.agents/dashboard/dist/` served by `serve-dashboard.js`.

## 5. Architectural Decision Records (ADRs)
- **ADR 0009** (Accepted): Antigravity Native Lifecycle Hooks (`.agents/hooks.json` & `sdd-hook.js`). This feature extends hook observability passively without altering hook decision contracts.
- Reuse zero-dependency Node.js `child_process` + native WebSocket framing instead of introducing `node-pty` to preserve zero-build backend portability across Windows/macOS/Linux.
