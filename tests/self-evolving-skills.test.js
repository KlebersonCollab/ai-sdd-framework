/**
 * Test Suite: Self-Evolving Skills & Governed Retrospection
 * AI-SDD Framework | ADR 0010 Verification
 * Uses native node:test and node:assert (zero external dependencies)
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');

function loadModule(relPath) {
  const fullPath = path.join(REPO_ROOT, relPath);
  delete require.cache[require.resolve(fullPath)];
  return require(fullPath);
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function cleanupDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

// ==============================================================================
// AC-1: Canonical sdd-evolve Skill & AGENTS.md Routing
// ==============================================================================

test('AC-1: sdd-evolve/SKILL.md and AGENTS.md define governed 3-tier evolution & routing', () => {
  const skillPath = path.join(REPO_ROOT, '.agents', 'skills', 'sdd-evolve', 'SKILL.md');
  assert.ok(fs.existsSync(skillPath), 'Expected .agents/skills/sdd-evolve/SKILL.md to exist');

  const skillContent = fs.readFileSync(skillPath, 'utf8');
  assert.match(skillContent, /^---\r?\n[\s\S]*?name:\s*sdd-evolve\b[\s\S]*?description:/m);
  assert.match(skillContent, /write-a-skill/i, 'Expected sdd-evolve to reference write-a-skill');
  assert.match(skillContent, /Tier 1|Tier 2|Tier 3/i, 'Expected 3-tier autonomy model');
  assert.match(skillContent, /approval|aprova/i, 'Expected explicit approval gate (BR-1)');

  const agentsContent = fs.readFileSync(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8');
  assert.match(agentsContent, /sdd-evolve/, 'Expected AGENTS.md to route to sdd-evolve');
  assert.match(agentsContent, /Rule 5|Continuous Evolution/i, 'Expected Rule 5 in AGENTS.md');
});

// ==============================================================================
// AC-2 & AC-4: Deterministic Skill Integrity Sensor (checkSkills)
// ==============================================================================

test('AC-2: checkSkills passes when all skill directories have valid frontmatter matching dir name', () => {
  const integrityMod = loadModule('.agents/scripts/verify-sdd-integrity.js');
  assert.strictEqual(typeof integrityMod.checkSkills, 'function', 'Expected checkSkills export');

  const tmpDir = makeTempDir('sdd-skills-valid-');
  try {
    const skillA = path.join(tmpDir, 'alpha-skill');
    fs.mkdirSync(skillA, { recursive: true });
    fs.writeFileSync(
      path.join(skillA, 'SKILL.md'),
      '---\nname: alpha-skill\ndescription: "Valid skill description"\n---\n\n# Alpha\n',
      'utf8'
    );

    const res = integrityMod.checkSkills(tmpDir);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.count, 1);
    assert.deepStrictEqual(res.errors, []);
  } finally {
    cleanupDir(tmpDir);
  }
});

test('AC-4: checkSkills rejects missing SKILL.md, missing frontmatter, empty description, or name mismatch', () => {
  const integrityMod = loadModule('.agents/scripts/verify-sdd-integrity.js');
  assert.strictEqual(typeof integrityMod.checkSkills, 'function');

  const tmpDir = makeTempDir('sdd-skills-invalid-');
  try {
    // Case 1: missing SKILL.md
    fs.mkdirSync(path.join(tmpDir, 'missing-md'), { recursive: true });

    // Case 2: mismatched name
    const mismatchDir = path.join(tmpDir, 'broken-skill');
    fs.mkdirSync(mismatchDir, { recursive: true });
    fs.writeFileSync(
      path.join(mismatchDir, 'SKILL.md'),
      '---\nname: other-name\ndescription: "Some desc"\n---\n',
      'utf8'
    );

    // Case 3: empty description
    const emptyDescDir = path.join(tmpDir, 'empty-desc');
    fs.mkdirSync(emptyDescDir, { recursive: true });
    fs.writeFileSync(
      path.join(emptyDescDir, 'SKILL.md'),
      '---\nname: empty-desc\ndescription: ""\n---\n',
      'utf8'
    );

    const res = integrityMod.checkSkills(tmpDir);
    assert.strictEqual(res.ok, false);
    assert.ok(res.errors.some(e => e.includes('missing-md')), 'Expected error for missing-md');
    assert.ok(res.errors.some(e => e.includes('broken-skill')), 'Expected error for broken-skill');
    assert.ok(res.errors.some(e => e.includes('empty-desc')), 'Expected error for empty-desc');
  } finally {
    cleanupDir(tmpDir);
  }
});

// ==============================================================================
// AC-3, AC-5, AC-6, AC-7: Friction Signal Detection & Stop Hook Precedence
// ==============================================================================

test('AC-3: detectEvolutionSignals triggers shouldEvolve=true when >= 2 active friction/correction observations exist', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  assert.strictEqual(typeof hookMod.detectEvolutionSignals, 'function', 'Expected detectEvolutionSignals export');

  const tmpRoot = makeTempDir('sdd-evo-signals-');
  try {
    const memDir = path.join(tmpRoot, '.agents', 'memory');
    fs.mkdirSync(memDir, { recursive: true });
    const records = [
      JSON.stringify({
        type: 'entity',
        name: 'session-1',
        status: 'active',
        observations: ['friction: repeated test failure on Windows paths', 'decision: use path.join']
      }),
      JSON.stringify({
        type: 'entity',
        name: 'session-2',
        status: 'active',
        observations: ['correction: user reminded not to overwrite full files']
      })
    ];
    fs.writeFileSync(path.join(memDir, 'memory_graph.jsonl'), records.join('\n') + '\n', 'utf8');

    const res = hookMod.detectEvolutionSignals(tmpRoot);
    assert.strictEqual(res.shouldEvolve, true);
    assert.ok(res.signalCount >= 2);
    assert.strictEqual(res.signals.length, 2);

    const stopRes = hookMod.handleStop(
      { terminationReason: 'NO_TOOL_CALL', executionNum: 1 },
      { mockDriftResult: { ok: true, driftingFiles: [] }, rootDir: tmpRoot }
    );
    assert.strictEqual(stopRes.decision, 'allow');
    assert.ok(
      typeof stopRes.evolutionHint === 'string' && stopRes.evolutionHint.includes('sdd-evolve'),
      'Expected advisory evolutionHint recommending sdd-evolve'
    );
  } finally {
    cleanupDir(tmpRoot);
  }
});

test('AC-5: detectEvolutionSignals returns shouldEvolve=false for 0-1 active signals or superseded entities', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  const tmpRoot = makeTempDir('sdd-evo-below-');
  try {
    const memDir = path.join(tmpRoot, '.agents', 'memory');
    fs.mkdirSync(memDir, { recursive: true });
    const records = [
      JSON.stringify({
        type: 'entity',
        name: 'old-session',
        status: 'superseded',
        observations: ['friction: old resolved issue', 'correction: old resolved correction']
      }),
      JSON.stringify({
        type: 'entity',
        name: 'current-session',
        status: 'active',
        observations: ['friction: single isolated occurrence']
      })
    ];
    fs.writeFileSync(path.join(memDir, 'memory_graph.jsonl'), records.join('\n') + '\n', 'utf8');

    const res = hookMod.detectEvolutionSignals(tmpRoot);
    assert.strictEqual(res.shouldEvolve, false);
    assert.strictEqual(res.signalCount, 1);

    const stopRes = hookMod.handleStop(
      { terminationReason: 'NO_TOOL_CALL', executionNum: 1 },
      { mockDriftResult: { ok: true, driftingFiles: [] }, rootDir: tmpRoot }
    );
    assert.strictEqual(stopRes.decision, 'allow');
    assert.strictEqual(stopRes.evolutionHint, undefined);
  } finally {
    cleanupDir(tmpRoot);
  }
});

test('AC-6: detectEvolutionSignals handles missing or malformed memory_graph.jsonl gracefully', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  const tmpRoot = makeTempDir('sdd-evo-malformed-');
  try {
    // Missing file
    const missingRes = hookMod.detectEvolutionSignals(tmpRoot);
    assert.deepStrictEqual(missingRes, { shouldEvolve: false, signalCount: 0, signals: [] });

    // Malformed JSON lines
    const memDir = path.join(tmpRoot, '.agents', 'memory');
    fs.mkdirSync(memDir, { recursive: true });
    fs.writeFileSync(path.join(memDir, 'memory_graph.jsonl'), '{broken json\nnot-json-at-all\n', 'utf8');

    const malformedRes = hookMod.detectEvolutionSignals(tmpRoot);
    assert.deepStrictEqual(malformedRes, { shouldEvolve: false, signalCount: 0, signals: [] });
  } finally {
    cleanupDir(tmpRoot);
  }
});

test('AC-7: handleStop gives strict precedence to Spec Drift over evolutionHint', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');
  const tmpRoot = makeTempDir('sdd-evo-precedence-');
  try {
    const memDir = path.join(tmpRoot, '.agents', 'memory');
    fs.mkdirSync(memDir, { recursive: true });
    fs.writeFileSync(
      path.join(memDir, 'memory_graph.jsonl'),
      [
        JSON.stringify({ type: 'entity', name: 's1', status: 'active', observations: ['friction: f1'] }),
        JSON.stringify({ type: 'entity', name: 's2', status: 'active', observations: ['correction: c1'] })
      ].join('\n') + '\n',
      'utf8'
    );

    const stopRes = hookMod.handleStop(
      { terminationReason: 'NO_TOOL_CALL', executionNum: 1 },
      { mockDriftResult: { ok: false, driftingFiles: ['src/orphaned.js'] }, rootDir: tmpRoot }
    );
    assert.strictEqual(stopRes.decision, 'continue');
    assert.match(stopRes.reason, /Spec Drift/i);
  } finally {
    cleanupDir(tmpRoot);
  }
});
