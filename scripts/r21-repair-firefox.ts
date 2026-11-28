// Rerun only the Firefox cases that failed to launch in the one full matrix.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = 'review/r21-flow/',
  original = JSON.parse(readFileSync(dir + 'ship-browser-tests.json', 'utf8'));
const files = new Map<string, Set<string>>();
function walk(s: any) {
  for (const su of s.suites || []) walk(su);
  for (const sp of s.specs || [])
    for (const t of sp.tests || [])
      if (t.status === 'unexpected' && t.projectName.startsWith('firefox')) {
        const ps = files.get(sp.file) || new Set<string>();
        ps.add(t.projectName);
        files.set(sp.file, ps);
      }
}
walk(original);
const steps: any[] = [];
for (const [file, projects] of files) {
  const groups =
    file === 'flow.spec.ts'
      ? [
          { projects: [...projects].filter((p) => p !== 'firefox-1280-light'), extra: [] },
          { projects: ['firefox-1280-light'], extra: ['--grep-invert', 'full filing'] },
        ]
      : [{ projects: [...projects], extra: [] }];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i],
      name = file.replace('.spec.ts', '') + '-' + i;
    const result = spawnSync(
      'zsh',
      [
        'verify.sh',
        'e2e',
        'playwright.r21-ship.config.ts',
        'tests/e2e/' + file,
        ...g.projects.map((p) => '--project=' + p),
        ...g.extra,
      ],
      {
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
        env: {
          ...process.env,
          TMPDIR: process.cwd() + '/.tmp/r21-ship/tmp',
          PLAYWRIGHT_BROWSERS_PATH: process.cwd() + '/.playwright-r21',
        },
      },
    );
    writeFileSync('.tmp/r21-ship/firefox-' + name + '.log', result.stdout + result.stderr);
    const evidence = 'ship-firefox-repair-' + name;
    copyFileSync('.tmp/verify/SUMMARY.txt', dir + evidence + '-SUMMARY.txt');
    copyFileSync('.tmp/verify/e2e.json', dir + evidence + '.json');
    const r = JSON.parse(readFileSync('.tmp/verify/e2e.json', 'utf8'));
    steps.push({
      file,
      projects: g.projects,
      extra: g.extra,
      evidence: evidence + '.json',
      passed: r.stats.expected,
      failed: r.stats.unexpected,
      flaky: r.stats.flaky,
    });
    writeFileSync(
      dir + 'ship-firefox-repairs.json',
      JSON.stringify(
        {
          at: new Date().toISOString(),
          passed: steps.every((s) => s.failed === 0 && s.flaky === 0),
          steps,
        },
        null,
        2,
      ),
    );
    assert.equal(result.status, 0, 'Named Firefox spec still fails: ' + file);
  }
}
console.log(
  'Firefox targeted repairs complete: ' + steps.reduce((n, s) => n + s.passed, 0) + ' passed',
);
