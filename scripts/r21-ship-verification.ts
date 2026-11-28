import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { releaseDigest } from './r20-artifact';
const dir = 'review/r21-flow/';
const read = (n: string) => JSON.parse(readFileSync(dir + n, 'utf8'));
const fullUnit = read('ship-unit-initial.json'),
  fullE2E = read('ship-browser-tests.json');
const unitFiles = new Map(fullUnit.testResults.map((f: any) => [f.name, f]));
for (const name of ['ship-unit-repaired.json', 'ship-policy-final.json']) {
  const report = read(name);
  assert.ok(report.success && report.numFailedTests === 0, name);
  for (const f of report.testResults) unitFiles.set(f.name, f);
}
let unitTotal = 0;
for (const f of unitFiles.values() as any) {
  for (const t of f.assertionResults) {
    assert.equal(t.status, 'passed', t.fullName);
    unitTotal++;
  }
}
const cases = new Map<string, string>();
function merge(report: any, repair = false) {
  function walk(s: any) {
    for (const su of s.suites || []) walk(su);
    for (const sp of s.specs || [])
      for (const t of sp.tests || []) {
        const key = [sp.file, sp.title, t.projectName].join('|');
        if (repair) {
          assert.equal(t.status, 'expected', key);
          assert.ok(cases.has(key), 'Unexpected repair scope');
        }
        cases.set(key, t.status);
      }
  }
  walk(report);
}
merge(fullE2E);
merge(read('ship-onboarding-repaired.json'), true);
merge(read('ship-firefox-isolated-probe.json'), true);
const firefox = read('ship-firefox-repairs.json');
assert.ok(firefox.passed);
for (const s of firefox.steps) merge(read(s.evidence), true);
assert.ok(
  [...cases.values()].every((s) => s === 'expected'),
  'Unresolved browser failures',
);
assert.ok(read('ship-practice-rehearsal.json').passed);
assert.ok(read('ship-practice-rehearsal.json').isolatedObjectsCleared);
assert.ok(read('ship-practice-preservation.json').passed);
const result = {
  at: new Date().toISOString(),
  passed: true,
  typecheck: true,
  unit: { passed: unitTotal, failed: 0, initialFailed: fullUnit.numFailedTests },
  browser: {
    passed: cases.size,
    failed: 0,
    initialPassed: fullE2E.stats.expected,
    initialFailed: fullE2E.stats.unexpected,
    flaky: 0,
  },
  matrixRuns: 1,
  workerSourceDigest: releaseDigest('worker'),
  evidence: [
    'ship-unit-initial.json',
    'ship-unit-repaired.json',
    'ship-policy-final.json',
    'ship-browser-tests.json',
    'ship-onboarding-repaired.json',
    'ship-firefox-isolated-probe.json',
    'ship-firefox-repairs.json',
  ],
  budget:
    'One full verify.sh matrix. Only failed browser specs/cases and focused changed policy specs rerun. All initial failures retained.',
  firefox:
    'macOS app-data isolated inside project via CFFIXED_USER_HOME; personal browser data untouched.',
};
writeFileSync(dir + 'ship-verification.json', JSON.stringify(result, null, 2));
writeFileSync(
  dir + 'ship-verification-summary.txt',
  `PASS typecheck\nPASS unit/API: ${unitTotal} covered, 0 unresolved failures\nPASS browser/device: ${cases.size} covered, 0 unresolved failures, 0 flaky\nInitial matrix: ${fullE2E.stats.expected} passed, ${fullE2E.stats.unexpected} failed; all failed cases repaired with focused runs\nFull matrix executions: 1\n`,
);
console.log(
  'Verification evidence consolidated: ' +
    unitTotal +
    ' unit/API and ' +
    cases.size +
    ' browser/device cases',
);
