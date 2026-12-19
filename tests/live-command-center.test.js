/**
 * Test Suite: Live Activity Feed & AI Command Center
 * AI-SDD Framework | .specs/features/live-command-center/spec.md
 * Uses native node:test and node:assert (zero external dependencies)
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');

const REPO_ROOT = path.resolve(__dirname, '..');

function loadModule(relPath) {
  const fullPath = path.join(REPO_ROOT, relPath);
  delete require.cache[require.resolve(fullPath)];
  return require(fullPath);
}

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-activity-test-'));
  fs.mkdirSync(path.join(dir, '.agents', 'memory'), { recursive: true });
  return dir;
}

function cleanupTempWorkspace(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (e) {
    // ignore cleanup errors on temp dir
  }
}

function httpRequest(port, method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined
      ? (typeof body === 'string' ? body : JSON.stringify(body))
      : undefined;

    const req = http.request({
      hostname: '127.0.0.1',
      port,
      method,
      path: urlPath,
      headers: payload !== undefined
        ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
        : {}
    }, res => {
      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(raw); } catch (e) {}
        resolve({ status: res.statusCode, headers: res.headers, raw, json });
      });
    });

    req.on('error', reject);
    if (payload !== undefined) req.write(payload);
    req.end();
  });
}

// ==============================================================================
// Suite 1: sdd-hook.js Activity Logging (AC-1, AC-2, AC-8)
// ==============================================================================

test('AC-1: sdd-hook.js appends valid activity entries for SessionStart, PreToolUse, and Stop', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  assert.strictEqual(typeof hookMod.appendActivityLog, 'function', 'Expected appendActivityLog export');

  const tmpDir = makeTempWorkspace();
  try {
    const sessionRes = hookMod.handleSessionStart({ workspacePaths: [tmpDir] });
    assert.ok(Array.isArray(sessionRes.injectSteps), 'SessionStart contract preserved');

    const allowRes = hookMod.handlePreToolUse({
      workspacePaths: [tmpDir],
      toolCall: { name: 'run_command', args: { CommandLine: 'npm test' } }
    });
    assert.strictEqual(allowRes.decision, 'allow', 'PreToolUse allow contract preserved');

    const stopRes = hookMod.handleStop(
      { workspacePaths: [tmpDir], terminationReason: 'NO_TOOL_CALL', executionNum: 1 },
      { rootDir: tmpDir, mockDriftResult: { ok: true, driftingFiles: [] } }
    );
    assert.strictEqual(stopRes.decision, 'allow', 'Stop contract preserved');

    const logFile = path.join(tmpDir, '.agents', 'memory', 'activity_log.jsonl');
    assert.ok(fs.existsSync(logFile), 'Expected activity_log.jsonl to be created');

    const entries = fs.readFileSync(logFile, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line));

    assert.strictEqual(entries.length, 3, 'Expected 3 logged hook entries');
    assert.strictEqual(entries[0].event, 'session');
    assert.strictEqual(entries[1].event, 'command');
    assert.strictEqual(entries[1].decision, 'allow');
    assert.strictEqual(entries[2].event, 'stop');
    for (const entry of entries) {
      assert.ok(entry.timestamp, 'Expected timestamp on entry');
      assert.ok(typeof entry.summary === 'string' && entry.summary.length > 0, 'Expected non-empty summary');
    }
  } finally {
    cleanupTempWorkspace(tmpDir);
  }
});

test('AC-2: PreToolUse logs blocked Tier 1 prohibited commands with event="blocked"', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  const tmpDir = makeTempWorkspace();
  try {
    const res = hookMod.handlePreToolUse({
      workspacePaths: [tmpDir],
      toolCall: { name: 'run_command', args: { CommandLine: 'git push --force origin main' } }
    });
    assert.strictEqual(res.decision, 'deny');

    const logFile = path.join(tmpDir, '.agents', 'memory', 'activity_log.jsonl');
    const entries = fs.readFileSync(logFile, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line));

    assert.strictEqual(entries.length, 1);
    assert.strictEqual(entries[0].event, 'blocked');
    assert.strictEqual(entries[0].decision, 'deny');
    assert.ok(entries[0].summary.includes('git push --force'));
  } finally {
    cleanupTempWorkspace(tmpDir);
  }
});

test('AC-8: appendActivityLog rotates log to retain at most 500 recent entries', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  const tmpDir = makeTempWorkspace();
  try {
    const logFile = path.join(tmpDir, '.agents', 'memory', 'activity_log.jsonl');
    const seedLines = [];
    for (let i = 1; i <= 505; i++) {
      seedLines.push(JSON.stringify({
        timestamp: new Date(1700000000000 + i * 1000).toISOString(),
        event: 'info',
        decision: 'allow',
        summary: `seed-${i}`
      }));
    }
    fs.writeFileSync(logFile, seedLines.join('\n') + '\n', 'utf8');

    const ok = hookMod.appendActivityLog(
      { event: 'prompt', decision: 'dispatched', summary: 'newest-entry' },
      tmpDir
    );
    assert.strictEqual(ok, true);

    const lines = fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean);
    assert.strictEqual(lines.length, 500, 'Expected log to be capped at 500 entries');
    const last = JSON.parse(lines[lines.length - 1]);
    assert.strictEqual(last.summary, 'newest-entry');
    const first = JSON.parse(lines[0]);
    assert.strictEqual(first.summary, 'seed-7');
  } finally {
    cleanupTempWorkspace(tmpDir);
  }
});

// ==============================================================================
// Suite 2: serve-dashboard.js Activity & Sensor Endpoints (AC-3, AC-4, AC-6, AC-7)
// ==============================================================================

test('AC-3, AC-6, AC-7: /api/activity GET, POST validation, and corrupt-line resilience', async () => {
  const dashMod = loadModule('.agents/scripts/serve-dashboard.js');
  assert.strictEqual(typeof dashMod.readActivityLog, 'function', 'Expected readActivityLog export');
  assert.strictEqual(typeof dashMod.appendActivityEntry, 'function', 'Expected appendActivityEntry export');

  const tmpDir = makeTempWorkspace();
  const logFile = path.join(tmpDir, '.agents', 'memory', 'activity_log.jsonl');

  // AC-7: missing file returns empty array
  const emptyEvents = dashMod.readActivityLog(50, tmpDir);
  assert.deepStrictEqual(emptyEvents, []);

  // AC-7: corrupt lines skipped
  fs.writeFileSync(logFile, [
    '{"timestamp":"2026-01-01T00:00:01Z","event":"info","summary":"first"}',
    '{not valid json',
    '{"timestamp":"2026-01-01T00:00:02Z","event":"command","summary":"second"}'
  ].join('\n') + '\n', 'utf8');

  const parsed = dashMod.readActivityLog(50, tmpDir);
  assert.strictEqual(parsed.length, 2);
  assert.strictEqual(parsed[0].summary, 'second', 'Expected newest-first ordering');
  assert.strictEqual(parsed[1].summary, 'first');

  const prevLogOverride = process.env.SDD_ACTIVITY_LOG_FILE;
  process.env.SDD_ACTIVITY_LOG_FILE = logFile;

  const server = await dashMod.startServer(0);
  const port = server.address().port;
  try {
    // GET /api/activity?limit=1
    const getRes = await httpRequest(port, 'GET', '/api/activity?limit=1');
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.json.events.length, 1);
    assert.strictEqual(getRes.json.count, 1);
    assert.strictEqual(getRes.json.events[0].summary, 'second');

    // POST valid entry
    const postOk = await httpRequest(port, 'POST', '/api/activity', {
      event: 'prompt',
      summary: 'Run check-drift from UI',
      decision: 'dispatched'
    });
    assert.strictEqual(postOk.status, 201);
    assert.strictEqual(postOk.json.ok, true);
    assert.strictEqual(postOk.json.entry.event, 'prompt');

    // AC-6: invalid JSON
    const badJson = await httpRequest(port, 'POST', '/api/activity', '{broken');
    assert.strictEqual(badJson.status, 400);

    // AC-6: invalid event type
    const badEvent = await httpRequest(port, 'POST', '/api/activity', {
      event: 'unknown_type',
      summary: 'hello'
    });
    assert.strictEqual(badEvent.status, 400);

    // AC-6: empty summary
    const badSummary = await httpRequest(port, 'POST', '/api/activity', {
      event: 'prompt',
      summary: '   '
    });
    assert.strictEqual(badSummary.status, 400);

    // AC-6: summary > 500 chars
    const tooLong = await httpRequest(port, 'POST', '/api/activity', {
      event: 'prompt',
      summary: 'x'.repeat(501)
    });
    assert.strictEqual(tooLong.status, 400);
  } finally {
    if (prevLogOverride === undefined) delete process.env.SDD_ACTIVITY_LOG_FILE;
    else process.env.SDD_ACTIVITY_LOG_FILE = prevLogOverride;
    await new Promise(resolve => server.close(resolve));
    cleanupTempWorkspace(tmpDir);
  }
});

test('AC-4: GET /api/sensors/status returns structured integrity and drift status', async () => {
  const dashMod = loadModule('.agents/scripts/serve-dashboard.js');
  const server = await dashMod.startServer(0);
  const port = server.address().port;
  try {
    const res = await httpRequest(port, 'GET', '/api/sensors/status');
    assert.strictEqual(res.status, 200);
    assert.ok(res.json.timestamp, 'Expected ISO timestamp');
    assert.ok(res.json.integrity && typeof res.json.integrity.ok === 'boolean', 'Expected integrity.ok boolean');
    assert.ok(typeof res.json.integrity.summary === 'string', 'Expected integrity.summary string');
    assert.ok(res.json.drift && typeof res.json.drift.ok === 'boolean', 'Expected drift.ok boolean');
    assert.ok(Array.isArray(res.json.drift.driftingFiles), 'Expected drift.driftingFiles array');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('Antigravity bridge: status and CreateConversation validation & missing-env handling', async () => {
  const dashMod = loadModule('.agents/scripts/serve-dashboard.js');
  const prevAddr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const prevTok = process.env.ANTIGRAVITY_CSRF_TOKEN;
  delete process.env.ANTIGRAVITY_LS_ADDRESS;
  delete process.env.ANTIGRAVITY_CSRF_TOKEN;

  const server = await dashMod.startServer(0);
  const port = server.address().port;
  try {
    const statusRes = await httpRequest(port, 'GET', '/api/antigravity/status');
    assert.strictEqual(statusRes.status, 200);
    assert.strictEqual(statusRes.json.available, false);

    const badPrompt = await httpRequest(port, 'POST', '/api/antigravity/conversations', { prompt: '   ' });
    assert.strictEqual(badPrompt.status, 400);

    const noEnv = await httpRequest(port, 'POST', '/api/antigravity/conversations', { prompt: 'Review this repo' });
    assert.strictEqual(noEnv.status, 503);
    assert.ok(noEnv.json.error.includes('ANTIGRAVITY_LS_ADDRESS'));
  } finally {
    if (prevAddr !== undefined) process.env.ANTIGRAVITY_LS_ADDRESS = prevAddr;
    if (prevTok !== undefined) process.env.ANTIGRAVITY_CSRF_TOKEN = prevTok;
    await new Promise(resolve => server.close(resolve));
  }
});

test('run-sdd-review.js parseSpecMatrix extracts real BR-* and AC-* rows from spec.md', () => {
  const reviewMod = loadModule('.agents/scripts/run-sdd-review.js');
  assert.strictEqual(typeof reviewMod.parseSpecMatrix, 'function');

  const specPath = path.join(REPO_ROOT, '.specs', 'features', 'live-command-center', 'spec.md');
  const specContent = fs.readFileSync(specPath, 'utf8');
  const matrix = reviewMod.parseSpecMatrix(specContent);

  assert.strictEqual(matrix.businessRules.length, 5, 'Expected 5 real BR entries');
  assert.strictEqual(matrix.businessRules[0].id, 'BR-1');
  assert.strictEqual(matrix.acceptanceCriteria.length, 8, 'Expected 8 real AC entries');
  assert.strictEqual(matrix.acceptanceCriteria[0].id, 'AC-1');
  assert.strictEqual(matrix.acceptanceCriteria[0].category, 'Happy Path');
  assert.strictEqual(matrix.acceptanceCriteria[5].id, 'AC-6');
  assert.strictEqual(matrix.acceptanceCriteria[5].category, 'Input & Validation Scenarios');

  const report = reviewMod.generateReport({
    featureId: 'live-command-center',
    businessRules: matrix.businessRules,
    acceptanceCriteria: matrix.acceptanceCriteria,
    verdict: 'APPROVED'
  });
  assert.ok(report.includes('| BR-5 |'), 'Expected BR-5 in generated report');
  assert.ok(report.includes('| AC-8 |'), 'Expected AC-8 in generated report');
  assert.ok(!report.includes('Primary Feature Capabilities'), 'Should not emit generic placeholder AC');
});
