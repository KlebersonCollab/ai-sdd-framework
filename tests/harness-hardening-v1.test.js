/**
 * Test Suite: Harness Hardening & CI Gate v1
 * AI-SDD Framework | Verifies AC-1 through AC-6
 * Uses native node:test and node:assert (zero external dependencies)
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');

function loadModule(relPath) {
  const fullPath = path.join(REPO_ROOT, relPath);
  delete require.cache[require.resolve(fullPath)];
  return require(fullPath);
}

test('AC-1: formatSpecReviewReport marks NEEDS_REFINEMENT and lists tasksSop issues when invalid', () => {
  const reviewMod = loadModule('.agents/scripts/run-spec-review.js');
  const report = reviewMod.formatSpecReviewReport({
    featureId: 'sample-feature',
    ambiguities: [],
    completeness: {
      hasBddStructure: true,
      criteriaCount: 2,
      hasIncompleteScenarios: false,
      incompleteScenarios: []
    },
    tasksSop: {
      valid: false,
      issues: ['TASK-01 declares 4 target files (max 3 allowed per atomic task — Safety Valve)'],
      taskCount: 1
    }
  });

  assert.ok(report.includes('Review Verdict: NEEDS_REFINEMENT'), 'Verdict must be NEEDS_REFINEMENT when tasksSop is invalid');
  assert.ok(report.includes('TASK-01 declares 4 target files'), 'Report body must include SOP issue details');
});

test('AC-6: formatSpecReviewReport passes when tasksSop is omitted or valid', () => {
  const reviewMod = loadModule('.agents/scripts/run-spec-review.js');
  const base = {
    featureId: 'sample-feature',
    ambiguities: [],
    completeness: {
      hasBddStructure: true,
      criteriaCount: 2,
      hasIncompleteScenarios: false,
      incompleteScenarios: []
    }
  };

  const reportOmitted = reviewMod.formatSpecReviewReport(base);
  assert.ok(reportOmitted.includes('Review Verdict: PASS'), 'Verdict should be PASS when tasksSop is omitted');

  const reportValid = reviewMod.formatSpecReviewReport({
    ...base,
    tasksSop: { valid: true, issues: [], taskCount: 2 }
  });
  assert.ok(reportValid.includes('Review Verdict: PASS'), 'Verdict should be PASS when tasksSop is valid');
});

test('AC-2: package.json test script includes live-command-center and harness-hardening-v1 tests', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.scripts && pkg.scripts.test, 'Expected scripts.test in package.json');
  assert.ok(pkg.scripts.test.includes('tests/live-command-center.test.js'), 'scripts.test must include live-command-center.test.js');
  assert.ok(pkg.scripts.test.includes('tests/harness-hardening-v1.test.js'), 'scripts.test must include harness-hardening-v1.test.js');
});

test('AC-3: PreToolUse blocks remaining Tier 1 destructive git and deletion commands', () => {
  const hookMod = loadModule('.agents/scripts/sdd-hook.js');

  const blockedCommands = [
    'git stash',
    'git stash pop',
    'git rebase main',
    'git checkout -- .',
    'git restore .',
    'git cherry-pick abc123',
    'git revert HEAD',
    'rm -rf src',
    'Remove-Item -Recurse -Force src',
    'del important.txt'
  ];

  for (const cmd of blockedCommands) {
    const res = hookMod.handlePreToolUse({
      toolCall: { name: 'run_command', args: { CommandLine: cmd } }
    });
    assert.strictEqual(res.decision, 'deny', `Expected "${cmd}" to be denied by PreToolUse`);
    assert.ok(typeof res.reason === 'string' && res.reason.length > 0, `Expected deny reason for "${cmd}"`);
  }

  for (const safeCmd of ['git status', 'npm test', 'node .agents/scripts/verify-sdd-integrity.js']) {
    const res = hookMod.handlePreToolUse({
      toolCall: { name: 'run_command', args: { CommandLine: safeCmd } }
    });
    assert.strictEqual(res.decision, 'allow', `Expected safe command "${safeCmd}" to be allowed`);
  }
});

test('AC-4: check-spec-drift.js audits .agents/scripts/ while keeping non-script .agents/ paths exempt', () => {
  const driftMod = loadModule('.agents/scripts/check-spec-drift.js');

  assert.strictEqual(driftMod.isExempt('.agents/scripts/sdd-hook.js'), false, '.agents/scripts/*.js must NOT be exempt');
  assert.strictEqual(driftMod.isExempt('.agents/scripts/check-spec-drift.js'), false, '.agents/scripts/*.js must NOT be exempt');
  assert.strictEqual(driftMod.isExempt('.agents/rules/TIER1_PROHIBITIONS.md'), true, '.agents/rules/ must stay exempt');
  assert.strictEqual(driftMod.isExempt('.agents/memory/memory_graph.jsonl'), true, '.agents/memory/ must stay exempt');
  assert.strictEqual(driftMod.isExempt('.agents/skills/sdd-review/SKILL.md'), true, '.agents/skills/ must stay exempt');
  assert.strictEqual(driftMod.isExempt('.agents/dashboard/dist/index.html'), true, '.agents/dashboard/ must stay exempt');
});

test('AC-5: .github/workflows/ci.yml triggers on push/PR and runs SDD sensors and tests', () => {
  const ciPath = path.join(REPO_ROOT, '.github', 'workflows', 'ci.yml');
  assert.ok(fs.existsSync(ciPath), 'Expected .github/workflows/ci.yml to exist');
  const content = fs.readFileSync(ciPath, 'utf8');

  assert.ok(/\bpush\s*:/.test(content), 'CI workflow must trigger on push');
  assert.ok(/\bpull_request\s*:/.test(content), 'CI workflow must trigger on pull_request');
  assert.ok(content.includes('verify-sdd-integrity.js'), 'CI workflow must run verify-sdd-integrity.js');
  assert.ok(content.includes('npm test'), 'CI workflow must run npm test');
  assert.ok(content.includes('check-spec-drift.js'), 'CI workflow must run check-spec-drift.js');
});
